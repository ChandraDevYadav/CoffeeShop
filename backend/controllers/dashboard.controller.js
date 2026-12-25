import Blog from "../models/blog.model.js";
import Booking from "../models/booking.model.js";
import { Coffee } from "../models/coffee.model.js";
import Message from "../models/message.model.js";
import Order from "../models/order.model.js";

export const getDashboardInsights = async (_req, res) => {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - 6);
  try {
    const [orders, bookings, revenue] = await Promise.all([
      Order.aggregate([
        { $match: { createdAt: { $gte: start } } },
        { $group: { _id: { day: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } }, status: "$status" }, count: { $sum: 1 } } },
      ]),
      Booking.aggregate([
        { $match: { date: { $gte: new Date() } } },
        { $group: { _id: { $ifNull: ["$status", "pending"] }, count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: { "payment.status": "paid", status: { $ne: "cancelled" }, "payment.paidAt": { $gte: new Date(Date.now() - 30 * 86400000) } } },
        { $group: { _id: { currency: "$payment.currency", method: "$payment.method" }, total: { $sum: "$total" }, count: { $sum: 1 } } },
      ]),
    ]);
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(start.getTime() + index * 86400000).toISOString().slice(0, 10);
      return { date, count: orders.filter((order) => order._id.day === date).reduce((sum, order) => sum + order.count, 0) };
    });
    return res.json({ days, revenue: revenue.map(row => ({ currency: row._id.currency, method: row._id.method, total: row.total, count: row.count })), orderStatuses: orders.reduce((counts, order) => {
      counts[order._id.status] = (counts[order._id.status] || 0) + order.count;
      return counts;
    }, {}), bookingStatuses: Object.fromEntries(bookings.map((booking) => [booking._id, booking.count])) });
  } catch { return res.status(500).json({ message: "Unable to load insights." }); }
};

export const getDashboardSummary = async (req, res) => {
  try {
    const now = new Date();
    const [
      totalBookings,
      upcomingBookingCount,
      availableMenuItems,
      publishedPosts,
      customerMessages,
      nextBookings,
    ] = await Promise.all([
      Booking.countDocuments(),
      Booking.countDocuments({ date: { $gte: now } }),
      Coffee.countDocuments({ available: true }),
      Blog.countDocuments({ status: { $ne: "draft" } }),
      Message.countDocuments(),
      Booking.find({ date: { $gte: now } })
        .sort({ date: 1 })
        .limit(5)
        .select("name date guests")
        .lean(),
    ]);

    res.status(200).json({
      stats: {
        totalBookings,
        upcomingBookings: upcomingBookingCount,
        availableMenuItems,
        publishedPosts,
        customerMessages,
      },
      nextBookings,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to load dashboard data",
      error: error.message,
    });
  }
};
