import User from "../models/user.model.js";
import Order from "../models/order.model.js";
import Booking from "../models/booking.model.js";
import { Coffee } from "../models/coffee.model.js";
import { catalogCurrency } from "../utils/stripe-payments.js";

const validId = id => typeof id === "string" && /^[a-f\d]{24}$/i.test(id);
export const loyaltyLevel = points => points >= 250 ? "Gold" : points >= 100 ? "Silver" : "Bronze";
export const pointsForOrder = total => Math.max(0, Math.floor(total / 100));

export const customerOverview = async (req, res) => {
  try {
    const userId = req.user._id;
    const [orders, bookings, paid] = await Promise.all([
      Order.find({ userId }).sort({ updatedAt: -1 }).limit(20).select("status updatedAt createdAt items payment total").lean(),
      Booking.find({ userId }).sort({ updatedAt: -1 }).limit(20).select("status updatedAt createdAt date").lean(),
      Order.find({ userId, status: "completed", "payment.status": "paid", "payment.currency": catalogCurrency() }).select("total").lean(),
    ]);
    const seen = req.user.notificationsSeenAt ? +new Date(req.user.notificationsSeenAt) : 0;
    const notifications = [
      ...orders.map(order => ({ id: `order:${order._id}`, title: "Order update", detail: `Order ${order.status.replaceAll("_", " ")}`,
        date: order.updatedAt || order.createdAt, path: "/activity" })),
      ...bookings.map(booking => ({ id: `booking:${booking._id}`, title: "Reservation update", detail: `Reservation ${booking.status}`,
        date: booking.updatedAt || booking.createdAt, path: "/activity" })),
    ].filter(item => item.date).sort((a, b) => +new Date(b.date) - +new Date(a.date)).slice(0, 20)
      .map(item => ({ ...item, unread: +new Date(item.date) > seen }));
    const points = paid.reduce((sum, order) => sum + pointsForOrder(order.total), 0);
    return res.json({ favorites: (req.user.favoriteCoffees || []).map(String), notifications,
      loyalty: { points, level: loyaltyLevel(points), currency: catalogCurrency() },
      recentCoffeeIds: [...new Set(orders.flatMap(order => (order.items || []).map(item => String(item.coffeeId))))] });
  } catch { return res.status(500).json({ message: "Unable to load account overview." }); }
};

export const changeFavorite = async (req, res) => {
  const { id } = req.params;
  if (!validId(id)) return res.status(400).json({ message: "Invalid coffee." });
  try {
    if (req.method === "PUT" && !await Coffee.exists({ _id: id })) return res.status(404).json({ message: "Coffee not found." });
    const update = req.method === "PUT" ? { $addToSet: { favoriteCoffees: id } } : { $pull: { favoriteCoffees: id } };
    const user = await User.findByIdAndUpdate(req.user._id, update, { new: true }).select("favoriteCoffees");
    return res.json({ favorites: user.favoriteCoffees.map(String) });
  } catch { return res.status(500).json({ message: "Unable to update favorites." }); }
};

export const readNotifications = async (req, res) => {
  try {
    await User.updateOne({ _id: req.user._id }, { $set: { notificationsSeenAt: new Date() } });
    return res.json({ message: "Notifications marked as read." });
  } catch { return res.status(500).json({ message: "Unable to mark notifications read." }); }
};
