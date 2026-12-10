import { Types } from "mongoose";
import {
  getAppTimeZone,
  getLast7DaysRange,
  getLastWeekRange,
  getThisMonthRange,
  getThisWeekRange,
  getTodayRange,
  getYesterdayRange,
  getZonedParts,
} from "@/lib/date-ranges";
import { connectToDatabase } from "@/lib/mongodb";
import type { OrderStatus } from "@/lib/order-status";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
import { RevenueEntry } from "@/models/RevenueEntry";
import { User } from "@/models/User";

export interface OrderStats {
  total: number;
  pending: number;
  inProgress: number;
  delivered: number;
  cancelledOrRejected: number;
  returnRequested: number;
}

export interface DailyRevenuePoint {
  date: string;
  revenue: number;
  sales: number;
  refunds: number;
}

export interface RevenueStats {
  today: number;
  yesterday: number;
  thisWeek: number;
  lastWeek: number;
  thisMonth: number;
  allTime: number;
  dailyLast7Days: DailyRevenuePoint[];
}

export interface RecentOrderSummary {
  _id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  total: number;
  status: OrderStatus;
  itemCount: number;
  createdAt: string;
}

export interface LowStockProduct {
  _id: string;
  name: string;
  stock: number;
  price: number;
  category: string;
  brand: string;
}

export interface DashboardCounts {
  activeProducts: number;
  totalProducts: number;
  totalCustomers: number;
}

export interface TopSellingProduct {
  productId: string;
  name: string;
  image: string;
  unitsSold: number;
  grossRevenue: number;
}

export interface AdminUserSummary {
  _id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
  orderCount: number;
  totalSpent: number;
  createdAt: string;
}

export interface AdminUsersResult {
  items: AdminUserSummary[];
  total: number;
  page: number;
  totalPages: number;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function formatZonedDateKey(date: Date, timeZone: string): string {
  const parts = getZonedParts(date, timeZone);
  return [
    String(parts.year),
    String(parts.month).padStart(2, "0"),
    String(parts.day).padStart(2, "0"),
  ].join("-");
}

export async function getOrderStats(): Promise<OrderStats> {
  await connectToDatabase();

  const grouped = await Order.aggregate<{
    _id: OrderStatus;
    count: number;
  }>([{ $group: { _id: "$status", count: { $sum: 1 } } }]);

  const counts = new Map<OrderStatus, number>(
    grouped.map((row) => [row._id, row.count])
  );

  const pending = counts.get("PENDING") ?? 0;
  const inProgress =
    (counts.get("CONFIRMED") ?? 0) + (counts.get("SHIPPED") ?? 0);
  const delivered = counts.get("DELIVERED") ?? 0;
  const cancelledOrRejected =
    (counts.get("CANCELLED") ?? 0) + (counts.get("REJECTED") ?? 0);
  const returnRequested = counts.get("RETURN_REQUESTED") ?? 0;

  let total = 0;
  for (const count of counts.values()) {
    total += count;
  }

  return {
    total,
    pending,
    inProgress,
    delivered,
    cancelledOrRejected,
    returnRequested,
  };
}

export async function getRevenueStats(
  now = new Date()
): Promise<RevenueStats> {
  await connectToDatabase();

  const timeZone = getAppTimeZone();
  const today = getTodayRange(now, timeZone);
  const yesterday = getYesterdayRange(now, timeZone);
  const thisWeek = getThisWeekRange(now, timeZone);
  const lastWeek = getLastWeekRange(now, timeZone);
  const thisMonth = getThisMonthRange(now, timeZone);
  const last7Days = getLast7DaysRange(now, timeZone);

  const [facetResult] = await RevenueEntry.aggregate<{
    today: Array<{ total: number }>;
    yesterday: Array<{ total: number }>;
    thisWeek: Array<{ total: number }>;
    lastWeek: Array<{ total: number }>;
    thisMonth: Array<{ total: number }>;
    allTime: Array<{ total: number }>;
    daily: Array<{
      _id: string;
      revenue: number;
      sales: number;
      refunds: number;
    }>;
  }>([
    {
      $facet: {
        today: [
          { $match: { createdAt: { $gte: today.start, $lte: today.end } } },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ],
        yesterday: [
          {
            $match: {
              createdAt: { $gte: yesterday.start, $lte: yesterday.end },
            },
          },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ],
        thisWeek: [
          {
            $match: {
              createdAt: { $gte: thisWeek.start, $lte: thisWeek.end },
            },
          },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ],
        lastWeek: [
          {
            $match: {
              createdAt: { $gte: lastWeek.start, $lte: lastWeek.end },
            },
          },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ],
        thisMonth: [
          {
            $match: {
              createdAt: { $gte: thisMonth.start, $lte: thisMonth.end },
            },
          },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ],
        allTime: [{ $group: { _id: null, total: { $sum: "$amount" } } }],
        daily: [
          {
            $match: {
              createdAt: { $gte: last7Days.start, $lte: last7Days.end },
            },
          },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: "%Y-%m-%d",
                  date: "$createdAt",
                  timezone: timeZone,
                },
              },
              revenue: { $sum: "$amount" },
              sales: {
                $sum: { $cond: [{ $eq: ["$type", "SALE"] }, "$amount", 0] },
              },
              refunds: {
                $sum: {
                  $cond: [{ $eq: ["$type", "REFUND"] }, { $abs: "$amount" }, 0],
                },
              },
            },
          },
          { $sort: { _id: 1 } },
        ],
      },
    },
  ]);

  const dailyMap = new Map(
    (facetResult?.daily ?? []).map((entry) => [entry._id, entry])
  );

  const dailyLast7Days: DailyRevenuePoint[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const dayInstant = new Date(now.getTime() - offset * 24 * 60 * 60 * 1000);
    const dateKey = formatZonedDateKey(dayInstant, timeZone);
    const existing = dailyMap.get(dateKey);
    dailyLast7Days.push({
      date: dateKey,
      revenue: existing?.revenue ?? 0,
      sales: existing?.sales ?? 0,
      refunds: existing?.refunds ?? 0,
    });
  }

  return {
    today: facetResult?.today[0]?.total ?? 0,
    yesterday: facetResult?.yesterday[0]?.total ?? 0,
    thisWeek: facetResult?.thisWeek[0]?.total ?? 0,
    lastWeek: facetResult?.lastWeek[0]?.total ?? 0,
    thisMonth: facetResult?.thisMonth[0]?.total ?? 0,
    allTime: facetResult?.allTime[0]?.total ?? 0,
    dailyLast7Days,
  };
}

export async function getRecentOrders(
  limit = 8
): Promise<RecentOrderSummary[]> {
  await connectToDatabase();

  const docs = await Order.find({})
    .populate("user", "name email")
    .sort({ createdAt: -1 })
    .limit(Math.max(1, Math.min(20, limit)))
    .lean();

  return docs.map((doc) => {
    const populatedUser = doc.user as unknown as {
      name?: string;
      email?: string;
    } | null;

    return {
      _id: doc._id.toString(),
      orderNumber: doc.orderNumber,
      customerName: populatedUser?.name ?? doc.shippingAddress.fullName,
      customerEmail: populatedUser?.email ?? "",
      total: doc.total,
      status: doc.status,
      itemCount: doc.items.reduce((sum, item) => sum + item.quantity, 0),
      createdAt:
        doc.createdAt instanceof Date
          ? doc.createdAt.toISOString()
          : String(doc.createdAt),
    };
  });
}

export async function getLowStock(
  threshold = 5,
  limit = 20
): Promise<LowStockProduct[]> {
  await connectToDatabase();

  const docs = await Product.find({
    isActive: true,
    stock: { $lte: threshold },
  })
    .select("name stock price category brand")
    .sort({ stock: 1, name: 1 })
    .limit(Math.max(1, Math.min(50, limit)))
    .lean();

  return docs.map((doc) => ({
    _id: doc._id.toString(),
    name: doc.name,
    stock: doc.stock,
    price: doc.price,
    category: doc.category,
    brand: doc.brand,
  }));
}

export async function getCounts(): Promise<DashboardCounts> {
  await connectToDatabase();

  const [activeProducts, totalProducts, totalCustomers] = await Promise.all([
    Product.countDocuments({ isActive: true }),
    Product.countDocuments({}),
    User.countDocuments({ role: "USER" }),
  ]);

  return {
    activeProducts,
    totalProducts,
    totalCustomers,
  };
}

export async function getTopSellingProducts(
  limit = 5
): Promise<TopSellingProduct[]> {
  await connectToDatabase();

  return Order.aggregate<TopSellingProduct>([
    {
      $match: {
        status: { $in: ["DELIVERED", "RETURN_REJECTED"] },
      },
    },
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.product",
        name: { $first: "$items.name" },
        image: { $first: "$items.image" },
        unitsSold: { $sum: "$items.quantity" },
        grossRevenue: {
          $sum: { $multiply: ["$items.price", "$items.quantity"] },
        },
      },
    },
    { $sort: { unitsSold: -1, grossRevenue: -1 } },
    { $limit: Math.max(1, Math.min(20, limit)) },
    {
      $project: {
        _id: 0,
        productId: { $toString: "$_id" },
        name: 1,
        image: 1,
        unitsSold: 1,
        grossRevenue: 1,
      },
    },
  ]);
}

export async function getAdminUsers(
  options: { page?: number; limit?: number; search?: string } = {}
): Promise<AdminUsersResult> {
  await connectToDatabase();

  const page = Math.max(1, Math.floor(options.page ?? 1));
  const limit = Math.min(50, Math.max(1, Math.floor(options.limit ?? 20)));
  const skip = (page - 1) * limit;

  const matchFilter: Record<string, unknown> = {};
  if (options.search?.trim()) {
    const safeRegex = new RegExp(escapeRegex(options.search.trim()), "i");
    matchFilter.$or = [{ name: safeRegex }, { email: safeRegex }];
  }

  const [rows, total] = await Promise.all([
    User.aggregate<{
      _id: Types.ObjectId;
      name: string;
      email: string;
      role: "USER" | "ADMIN";
      orderCount: number;
      totalSpent: number;
      createdAt: Date;
    }>([
      { $match: matchFilter },
      { $sort: { createdAt: -1 } },
      { $skip: skip },
      { $limit: limit },
      {
        $lookup: {
          from: Order.collection.name,
          localField: "_id",
          foreignField: "user",
          as: "orders",
        },
      },
      {
        $project: {
          name: 1,
          email: 1,
          role: 1,
          createdAt: 1,
          orderCount: { $size: "$orders" },
          totalSpent: {
            $sum: {
              $map: {
                input: {
                  $filter: {
                    input: "$orders",
                    as: "ord",
                    cond: {
                      $in: [
                        "$$ord.status",
                        ["DELIVERED", "RETURN_REJECTED"],
                      ],
                    },
                  },
                },
                as: "validOrder",
                in: "$$validOrder.total",
              },
            },
          },
        },
      },
    ]),
    User.countDocuments(matchFilter),
  ]);

  return {
    items: rows.map((row) => ({
      _id: row._id.toString(),
      name: row.name,
      email: row.email,
      role: row.role,
      orderCount: row.orderCount,
      totalSpent: row.totalSpent,
      createdAt:
        row.createdAt instanceof Date
          ? row.createdAt.toISOString()
          : String(row.createdAt),
    })),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getAllDashboardStats() {
  const [orders, revenue, recentOrders, lowStock, counts, topSellingProducts] =
    await Promise.all([
      getOrderStats(),
      getRevenueStats(),
      getRecentOrders(),
      getLowStock(),
      getCounts(),
      getTopSellingProducts(),
    ]);

  return {
    orders,
    revenue,
    recentOrders,
    lowStock,
    counts,
    topSellingProducts,
  };
}
