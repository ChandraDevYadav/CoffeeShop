import Order from "../models/order.model.js";
import { Coffee } from "../models/coffee.model.js";
import { normalizeEmail, validEmail } from "../utils/email.js";
import { notificationFor } from "../utils/notifications.js";
import { catalogCurrency, paymentsEnabled } from "../utils/stripe-payments.js";
import { gatewayQuote } from "../utils/local-gateways.js";
import { releaseInventory } from "./inventory.controller.js";

const idPattern = /^[a-f\d]{24}$/i;
const requestPattern = /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i;
const transitions = { pending: ["confirmed", "cancelled"], confirmed: ["ready", "cancelled"],
  ready: ["out_for_delivery", "completed", "cancelled"], out_for_delivery: ["completed", "cancelled"],
  completed: [], cancelled: [] };
const receipt = (order) => ({ id: order._id, total: order.total, status: order.status,
  fulfillment: order.fulfillment || "pickup", paymentMethod: order.payment?.method || "cash_on_pickup" });

export const createOrder = async (req, res) => {
  const { requestId, customerName, items, notes = "", fulfillment = "pickup", paymentMethod = "cash_on_pickup" } = req.body || {};
  const address = req.body?.deliveryAddress;
  if (!["pickup", "delivery"].includes(fulfillment) || !["stripe", "paypal", "esewa", "khalti", "cash_on_delivery", "cash_on_pickup"].includes(paymentMethod) ||
      (paymentMethod === "cash_on_delivery" && fulfillment !== "delivery") ||
      (paymentMethod === "cash_on_pickup" && fulfillment !== "pickup")) {
    return res.status(400).json({ message: "Choose a payment method matching your delivery or pickup option." });
  }
  if (fulfillment === "delivery") {
    const fields = {};
    for (const [key, label, max] of [["line1", "Street address", 200], ["city", "City", 100], ["phone", "Contact phone", 30]]) {
      if (typeof address?.[key] !== "string" || !address[key].trim() || address[key].trim().length > max) {
        fields[key] = `${label} is required and must be at most ${max} characters.`;
      }
    }
    if (address?.postalCode != null && (typeof address.postalCode !== "string" || address.postalCode.trim().length > 20)) {
      fields.postalCode = "Postal code must be at most 20 characters.";
    }
    if (typeof address?.country !== "string" || !/^[A-Z]{2}$/i.test(address.country.trim())) {
      fields.country = "Select a country or enter its two-letter country code.";
    }
    if (Object.keys(fields).length) return res.status(400).json({ message: "Check the highlighted delivery details.", fields });
  }
  if (paymentMethod === "stripe" && !paymentsEnabled()) {
    return res.status(503).json({ message: "Stripe is unavailable. Choose a cash payment option." });
  }
  if (["paypal", "esewa", "khalti"].includes(paymentMethod) && !gatewayQuote(paymentMethod, 1)) {
    return res.status(503).json({ message: "This payment gateway is unavailable. Choose another method." });
  }
  const email = normalizeEmail(req.body?.email);
  if (!requestPattern.test(typeof requestId === "string" ? requestId : "") ||
      typeof customerName !== "string" || !customerName.trim() || customerName.length > 120 ||
      !validEmail(email) || typeof notes !== "string" || notes.length > 1000 ||
      !Array.isArray(items) || items.length < 1 || items.length > 30 ||
      items.some((item) => !item || typeof item.coffeeId !== "string" || !idPattern.test(item.coffeeId) ||
        !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20 ||
        typeof item.unitPrice !== "number" || !Number.isFinite(item.unitPrice) || item.unitPrice < 0) ||
      new Set(items.map((item) => item.coffeeId)).size !== items.length) {
    return res.status(400).json({ message: "Check your contact details and order items." });
  }
  const reservations = [];
  try {
    const previous = await Order.findOne({ requestId });
    if (previous) return res.json(receipt(previous));
    const coffees = await Coffee.find({ _id: { $in: items.map((item) => item.coffeeId) }, available: { $ne: false } });
    const lookup = new Map(coffees.map((coffee) => [String(coffee._id), coffee]));
    const lines = [];
    for (const item of items) {
      const coffee = lookup.get(item.coffeeId.toLowerCase());
      if (!coffee) return res.status(409).json({ message: "An item is no longer available. Review your cart." });
      if (Math.round(coffee.newPrice * 100) !== Math.round(item.unitPrice * 100)) {
        return res.status(409).json({ message: "A price changed. Review your cart before ordering." });
      }
      lines.push({ coffeeId: coffee._id, name: coffee.name, unitPrice: coffee.newPrice, quantity: item.quantity });
    }
    const total = lines.reduce((sum, line) => sum + Math.round(line.unitPrice * 100) * line.quantity, 0) / 100;
    const quote = ["paypal", "esewa", "khalti"].includes(paymentMethod) ? gatewayQuote(paymentMethod, total) : null;
    if (quote && quote.amount <= 0) return res.status(400).json({ message: "Invalid payment amount." });
    for (const line of lines) {
      const coffee = lookup.get(String(line.coffeeId).toLowerCase());
      if (coffee.stock == null) continue;
      const reserved = await Coffee.findOneAndUpdate({ _id: line.coffeeId, available: { $ne: false }, stock: { $gte: line.quantity } },
        { $inc: { stock: -line.quantity } }, { new: true });
      if (!reserved) {
        await releaseInventory(reservations).catch(() => console.error("Unable to release order stock"));
        reservations.length = 0;
        return res.status(409).json({ message: `${line.name} has insufficient stock. Review your cart.` });
      }
      reservations.push({ coffeeId: line.coffeeId, quantity: line.quantity });
    }
    const order = await Order.create({ requestId, userId: req.user?._id || null, customerName: customerName.trim(), email, items: lines, total, notes: notes.trim(), stockReservations: reservations,
      fulfillment, ...(fulfillment === "delivery" ? { deliveryAddress: {
        line1: address.line1.trim(), city: address.city.trim(), postalCode: (address.postalCode || "").trim(),
        country: address.country.trim().toUpperCase(), phone: address.phone.trim(),
      } } : {}),
      payment: { status: "unpaid", method: paymentMethod, currency: catalogCurrency(),
        ...(quote ? { providerCurrency: quote.currency, providerAmount: quote.amount } : {}) }, notification: notificationFor("pending") });
    return res.status(201).json(receipt(order));
  } catch (error) {
    if (reservations.length) await releaseInventory(reservations).catch(() => {});
    if (error.code === 11000) {
      const previous = await Order.findOne({ requestId });
      if (previous) return res.json(receipt(previous));
    }
    return res.status(500).json({ message: "Unable to submit your order request." });
  }
};

export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(100)
      .select("-requestId -userId").lean();
    return res.json(orders);
  } catch { return res.status(500).json({ message: "Unable to load orders." }); }
};

export const listOrders = async (req, res) => {
  try {
    const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
    const [orders, total] = await Promise.all([
      Order.find().sort({ createdAt: -1 }).skip((page - 1) * 25).limit(25),
      Order.countDocuments(),
    ]);
    res.json({ orders, total, page });
  } catch { res.status(500).json({ message: "Unable to load orders." }); }
};

export const updateOrderStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  if (!idPattern.test(id) || !Object.values(transitions).flat().includes(status)) {
    return res.status(400).json({ message: "Invalid order or status." });
  }
  try {
    const allowed = Object.keys(transitions).filter((current) => transitions[current].includes(status));
    const notification = notificationFor(status);
    const filter = { _id: id, status: { $in: allowed } };
    if (status === "out_for_delivery") filter.fulfillment = "delivery";
    if (status === "completed") {
      filter.$and = [
        { $or: [{ fulfillment: { $ne: "delivery" }, status: "ready" }, { fulfillment: "delivery", status: "out_for_delivery" }] },
        { $or: [{ "payment.status": "paid" }, { "payment.method": { $exists: false } }] },
      ];
    }
    if (status === "out_for_delivery") filter.status = "ready";
    const order = await Order.findOneAndUpdate(filter,
      { status, ...(notification ? { notification } : {}) }, { new: true });
    if (!order) return res.status(409).json({ message: "Order missing or status transition unavailable." });
    if (status === "cancelled" && order.stockReservations?.length) {
      await releaseInventory(order.stockReservations).catch(() => console.error("Unable to restore cancelled order stock", id));
    }
    res.json(order);
  } catch { res.status(500).json({ message: "Unable to update order." }); }
};

export const collectCash = async (req, res) => {
  if (!idPattern.test(req.params.id)) return res.status(400).json({ message: "Invalid order." });
  try {
    const order = await Order.findOneAndUpdate({ _id: req.params.id, status: { $nin: ["cancelled", "completed"] },
      "payment.method": { $in: ["cash_on_delivery", "cash_on_pickup"] }, "payment.status": "unpaid" },
    { $set: { "payment.status": "paid", "payment.paidAt": new Date() } }, { new: true });
    if (!order) return res.status(409).json({ message: "Cash cannot be collected for this order." });
    return res.json(order);
  } catch { return res.status(500).json({ message: "Unable to record cash collection." }); }
};
