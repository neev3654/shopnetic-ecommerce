import type { DailyRevenuePoint } from "@/lib/services/stats.service";
import { formatDate, formatPrice } from "@/lib/utils";

export interface RevenueChartSvgProps {
  points: DailyRevenuePoint[];
  timeZone: string;
}

const CHART_WIDTH = 640;
const CHART_HEIGHT = 220;
const PADDING_TOP = 20;
const PADDING_BOTTOM = 36;
const PADDING_LEFT = 16;
const PADDING_RIGHT = 16;

function formatShortDay(dateKey: string, timeZone: string): string {
  const safeInstant = new Date(`${dateKey}T12:00:00Z`);
  if (Number.isNaN(safeInstant.getTime())) {
    return dateKey;
  }
  return formatDate(
    safeInstant,
    { day: "numeric", month: "short" },
    timeZone
  );
}

export function RevenueChartSvg({ points, timeZone }: RevenueChartSvgProps) {
  if (points.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-[var(--ink-subtle)]">
        No daily revenue data available yet.
      </p>
    );
  }

  const maxPositive = Math.max(0, ...points.map((p) => p.revenue));
  const minNegative = Math.min(0, ...points.map((p) => p.revenue));
  const span = Math.max(1, maxPositive - minNegative);

  const plotWidth = CHART_WIDTH - PADDING_LEFT - PADDING_RIGHT;
  const plotHeight = CHART_HEIGHT - PADDING_TOP - PADDING_BOTTOM;
  const zeroY = PADDING_TOP + (maxPositive / span) * plotHeight;

  const slotWidth = plotWidth / points.length;
  const barWidth = Math.min(44, Math.max(18, slotWidth * 0.56));
  const hasAnyActivity = points.some(
    (p) => p.revenue !== 0 || p.sales !== 0 || p.refunds !== 0
  );

  const gridRatios = [0, 0.25, 0.5, 0.75, 1];
  const total7DaySales = points.reduce((sum, p) => sum + p.sales, 0);
  const total7DayRefunds = points.reduce((sum, p) => sum + p.refunds, 0);

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          role="img"
          aria-label="Net revenue over the last 7 days"
          className="h-56 w-full min-w-[460px] select-none"
        >
          <title>7-Day Net Revenue Trend ({timeZone})</title>
          <desc>
            Daily net revenue (deliveries minus refunds) for the past 7 days.
          </desc>

          {gridRatios.map((ratio) => {
            const y = PADDING_TOP + ratio * plotHeight;
            return (
              <line
                key={ratio}
                x1={PADDING_LEFT}
                x2={CHART_WIDTH - PADDING_RIGHT}
                y1={y}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
            );
          })}

          <line
            x1={PADDING_LEFT}
            x2={CHART_WIDTH - PADDING_RIGHT}
            y1={zeroY}
            y2={zeroY}
            stroke="#94a3b8"
            strokeWidth="1.25"
          />

          {points.map((point, idx) => {
            const centerX = PADDING_LEFT + slotWidth * idx + slotWidth / 2;
            const barX = centerX - barWidth / 2;
            const rawHeight = Math.abs(point.revenue / span) * plotHeight;
            const barHeight = point.revenue === 0 ? 2 : Math.max(4, rawHeight);
            const barY =
              point.revenue >= 0
                ? point.revenue === 0
                  ? zeroY - 2
                  : zeroY - barHeight
                : zeroY;
            const fill =
              point.revenue > 0
                ? "#0891b2"
                : point.revenue < 0
                  ? "#e11d48"
                  : "#cbd5e1";

            return (
              <g key={point.date}>
                <rect
                  x={barX}
                  y={barY}
                  width={barWidth}
                  height={barHeight}
                  rx={4}
                  fill={fill}
                  className="transition-opacity hover:opacity-85"
                >
                  <title>
                    {`${point.date} — Net: ${formatPrice(point.revenue)} (Sales: ${formatPrice(point.sales)}, Refunds: ${formatPrice(point.refunds)})`}
                  </title>
                </rect>
                {point.revenue !== 0 ? (
                  <text
                    x={centerX}
                    y={
                      point.revenue >= 0
                        ? Math.max(12, barY - 5)
                        : Math.min(CHART_HEIGHT - 22, barY + barHeight + 12)
                    }
                    textAnchor="middle"
                    fill="#334155"
                    fontSize="10"
                    fontWeight="600"
                  >
                    {formatPrice(point.revenue)}
                  </text>
                ) : null}
                <text
                  x={centerX}
                  y={CHART_HEIGHT - 12}
                  textAnchor="middle"
                  fill="#64748b"
                  fontSize="11"
                >
                  {formatShortDay(point.date, timeZone)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3 text-xs text-[var(--ink-subtle)]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-cyan-600" aria-hidden="true" />
            Delivered Sales: <strong className="text-[var(--ink)]">{formatPrice(total7DaySales)}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-rose-600" aria-hidden="true" />
            Refunds: <strong className="text-[var(--ink)]">{formatPrice(total7DayRefunds)}</strong>
          </span>
        </div>
        {!hasAnyActivity ? (
          <span>No delivered or returned ledger activity in the last 7 days.</span>
        ) : (
          <span>Hover any bar for daily breakdown</span>
        )}
      </div>
    </div>
  );
}
