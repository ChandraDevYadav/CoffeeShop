import express from "express";
import { rateLimit } from "express-rate-limit";
import Order from "../models/order.model.js";
import { paymentsEnabled, catalogCurrency, stripeRequest, verifyStripeSignature, checkoutParams } from "../utils/stripe-payments.js";
import { gatewayConfig } from "../utils/local-gateways.js";
import { beginGateway, verifyPublicGateway } from "../controllers/gateway.controller.js";

const router = express.Router();
const limit = rateLimit({ windowMs: 15 * 60000, limit: 30, standardHeaders: "draft-7", legacyHeaders: false });
const valid = body => /^[a-f\d]{24}$/i.test(typeof body?.orderId === "string" ? body.orderId : "") &&
  /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i.test(typeof body?.requestId === "string" ? body.requestId : "");

router.get("/config", (_req, res) => res.json({ enabled: paymentsEnabled(), currency: catalogCurrency(),
  methods: { stripe: { enabled: paymentsEnabled(), currency: catalogCurrency(), rate: 1 }, ...gatewayConfig() } }));
router.post("/:provider/start", limit, beginGateway);
router.post("/:provider/verify", limit, verifyPublicGateway);

router.post("/status", limit, async (req, res) => {
  if (!valid(req.body)) return res.status(400).json({ message: "Invalid order reference." });
  try {
    const order = await Order.findOne({ _id: req.body.orderId, requestId: req.body.requestId }).select("status payment").lean();
    if (!order) return res.status(404).json({ message: "Order not found." });
    return res.json({ status: order.status, payment: order.payment?.status || "unpaid",
      method: order.payment?.method, currency: order.payment?.currency });
  } catch { return res.status(500).json({ message: "Unable to check payment." }); }
});

router.post("/checkout", limit, async (req, res) => {
  if (!paymentsEnabled()) return res.status(503).json({ message: "Online payment is unavailable." });
  if (!valid(req.body)) return res.status(400).json({ message: "Invalid order reference." });
  try {
    const order = await Order.findOne({ _id: req.body.orderId, requestId: req.body.requestId }).select("+payment.sessionId");
    if (!order) return res.status(404).json({ message: "Order not found." });
    if (order.payment?.method !== "stripe") return res.status(409).json({ message: "This order uses a cash payment method." });
    if (order.status !== "pending" || order.payment?.status === "paid") {
      return res.status(409).json({ message: "This order can no longer be paid online." });
    }
    if (order.payment?.sessionId) {
      const session = await stripeRequest("checkout/sessions/" + encodeURIComponent(order.payment.sessionId));
      if (session.status !== "open" || !session.url) return res.status(409).json({ message: "Checkout has closed. Check your payment status." });
      return res.json({ url: session.url });
    }
    if (order.total <= 0) return res.status(400).json({ message: "This order does not require payment." });
    const currency = order.payment?.currency || catalogCurrency();
    const session = await stripeRequest("checkout/sessions", { method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", "Idempotency-Key": "coffee-checkout-" + order._id },
      body: checkoutParams(order, currency, process.env.APP_PUBLIC_URL).toString() });
    await Order.updateOne({ _id: order._id, "payment.status": { $ne: "paid" } },
      { $set: { "payment.sessionId": session.id, "payment.currency": currency, "payment.status": "unpaid" } });
    if (!session.url) throw new Error("Missing checkout URL");
    return res.json({ url: session.url });
  } catch { return res.status(502).json({ message: "Unable to start checkout. Please try again." }); }
});

export const stripeWebhook = async (req, res) => {
  if (!paymentsEnabled()) return res.sendStatus(503);
  if (!verifyStripeSignature(req.body, req.headers["stripe-signature"], process.env.STRIPE_WEBHOOK_SECRET)) {
    return res.sendStatus(400);
  }
  let event;
  try { event = JSON.parse(req.body.toString("utf8")); } catch { return res.sendStatus(400); }
  if (!["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(event.type)) return res.sendStatus(200);
  const session = event.data?.object;
  const id = session?.metadata?.orderId;
  if (session?.payment_status !== "paid" || !/^[a-f\d]{24}$/i.test(id || "")) return res.sendStatus(200);
  try {
    const order = await Order.findById(id).select("+payment.sessionId");
    if (!order || order.payment?.sessionId !== session.id || order.payment?.currency !== session.currency ||
        Math.round(order.total * 100) !== session.amount_total) return res.sendStatus(409);
    await Order.updateOne({ _id: id, "payment.sessionId": session.id }, {
      $set: { "payment.status": "paid", "payment.paidAt": new Date() }
    });
    return res.sendStatus(200);
  } catch { return res.sendStatus(500); }
};

export default router;
