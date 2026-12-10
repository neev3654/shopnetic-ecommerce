export const DEFAULT_APP_TIMEZONE = "Asia/Kolkata";

export const DATE_RANGE_PRESETS = [
  "today",
  "yesterday",
  "thisWeek",
  "lastWeek",
  "thisMonth",
  "last7Days",
] as const;

export type DateRangePreset = (typeof DATE_RANGE_PRESETS)[number];

export interface DateRange {
  start: Date;
  end: Date;
  timeZone: string;
}

interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function getDateTimeFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatterCache.get(timeZone);
  if (!formatter) {
    // Throws RangeError if timeZone is invalid
    formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    formatterCache.set(timeZone, formatter);
  }
  return formatter;
}

export function getAppTimeZone(): string {
  const configured = process.env.APP_TIMEZONE?.trim();
  return configured && configured.length > 0
    ? configured
    : DEFAULT_APP_TIMEZONE;
}

export function getZonedParts(
  date: Date,
  timeZone = getAppTimeZone()
): CalendarDate & { hour: number; minute: number; second: number } {
  const parts = getDateTimeFormatter(timeZone).formatToParts(date);
  const lookup: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      lookup[part.type] = part.value;
    }
  }

  return {
    year: Number(lookup.year),
    month: Number(lookup.month),
    day: Number(lookup.day),
    hour: Number(lookup.hour),
    minute: Number(lookup.minute),
    second: Number(lookup.second),
  };
}

function getTimeZoneOffsetMs(date: Date, timeZone: string): number {
  const parts = getZonedParts(date, timeZone);
  const zonedAsUtcMs = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
    0
  );
  const wholeSecondsUtcMs = Math.floor(date.getTime() / 1000) * 1000;
  return zonedAsUtcMs - wholeSecondsUtcMs;
}

function zonedWallTimeToUtc(
  calendarDate: CalendarDate,
  hour: number,
  minute: number,
  second: number,
  millisecond: number,
  timeZone: string
): Date {
  const targetWallUtcMs = Date.UTC(
    calendarDate.year,
    calendarDate.month - 1,
    calendarDate.day,
    hour,
    minute,
    second,
    millisecond
  );

  const initialOffset = getTimeZoneOffsetMs(
    new Date(targetWallUtcMs),
    timeZone
  );
  const firstEstimateMs = targetWallUtcMs - initialOffset;
  const refinedOffset = getTimeZoneOffsetMs(
    new Date(firstEstimateMs),
    timeZone
  );

  return new Date(targetWallUtcMs - refinedOffset);
}

function addCalendarDays(
  calendarDate: CalendarDate,
  deltaDays: number
): CalendarDate {
  const shifted = new Date(
    Date.UTC(calendarDate.year, calendarDate.month - 1, calendarDate.day + deltaDays)
  );
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

function startOfZonedDay(date: CalendarDate, timeZone: string): Date {
  return zonedWallTimeToUtc(date, 0, 0, 0, 0, timeZone);
}

function endOfZonedDay(date: CalendarDate, timeZone: string): Date {
  return zonedWallTimeToUtc(date, 23, 59, 59, 999, timeZone);
}

export function getTodayRange(
  now = new Date(),
  timeZone = getAppTimeZone()
): DateRange {
  const today = getZonedParts(now, timeZone);
  return {
    start: startOfZonedDay(today, timeZone),
    end: new Date(now.getTime()),
    timeZone,
  };
}

export function getYesterdayRange(
  now = new Date(),
  timeZone = getAppTimeZone()
): DateRange {
  const today = getZonedParts(now, timeZone);
  const yesterday = addCalendarDays(today, -1);
  return {
    start: startOfZonedDay(yesterday, timeZone),
    end: endOfZonedDay(yesterday, timeZone),
    timeZone,
  };
}

/**
 * Current week starting Monday 00:00:00.000 in APP_TIMEZONE through `now`.
 */
export function getThisWeekRange(
  now = new Date(),
  timeZone = getAppTimeZone()
): DateRange {
  const today = getZonedParts(now, timeZone);
  const utcDay = new Date(
    Date.UTC(today.year, today.month - 1, today.day)
  ).getUTCDay();
  const daysSinceMonday = (utcDay + 6) % 7;
  const monday = addCalendarDays(today, -daysSinceMonday);

  return {
    start: startOfZonedDay(monday, timeZone),
    end: new Date(now.getTime()),
    timeZone,
  };
}

/**
 * Full previous week from Monday 00:00:00.000 through Sunday 23:59:59.999 in APP_TIMEZONE.
 */
export function getLastWeekRange(
  now = new Date(),
  timeZone = getAppTimeZone()
): DateRange {
  const today = getZonedParts(now, timeZone);
  const utcDay = new Date(
    Date.UTC(today.year, today.month - 1, today.day)
  ).getUTCDay();
  const daysSinceMonday = (utcDay + 6) % 7;
  const thisMonday = addCalendarDays(today, -daysSinceMonday);
  const prevMonday = addCalendarDays(thisMonday, -7);
  const prevSunday = addCalendarDays(thisMonday, -1);

  return {
    start: startOfZonedDay(prevMonday, timeZone),
    end: endOfZonedDay(prevSunday, timeZone),
    timeZone,
  };
}

export function getThisMonthRange(
  now = new Date(),
  timeZone = getAppTimeZone()
): DateRange {
  const today = getZonedParts(now, timeZone);
  const firstOfMonth: CalendarDate = {
    year: today.year,
    month: today.month,
    day: 1,
  };

  return {
    start: startOfZonedDay(firstOfMonth, timeZone),
    end: new Date(now.getTime()),
    timeZone,
  };
}

/**
 * Rolling 7 calendar days including today: (today - 6 days) 00:00:00.000 through `now`.
 */
export function getLast7DaysRange(
  now = new Date(),
  timeZone = getAppTimeZone()
): DateRange {
  const today = getZonedParts(now, timeZone);
  const sevenDaysStart = addCalendarDays(today, -6);

  return {
    start: startOfZonedDay(sevenDaysStart, timeZone),
    end: new Date(now.getTime()),
    timeZone,
  };
}

export function getDateRange(
  preset: DateRangePreset,
  now = new Date(),
  timeZone = getAppTimeZone()
): DateRange {
  switch (preset) {
    case "today":
      return getTodayRange(now, timeZone);
    case "yesterday":
      return getYesterdayRange(now, timeZone);
    case "thisWeek":
      return getThisWeekRange(now, timeZone);
    case "lastWeek":
      return getLastWeekRange(now, timeZone);
    case "thisMonth":
      return getThisMonthRange(now, timeZone);
    case "last7Days":
      return getLast7DaysRange(now, timeZone);
  }
}
