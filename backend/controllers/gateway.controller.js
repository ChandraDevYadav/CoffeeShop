import { randomUUID } from "node:crypto";
import Order from "../models/order.model.js";
import { gatewayEnabled, startGateway, verifyGateway } from "../utils/local-gateways.js";

const providers = ["paypal", "esewa", "khalti"];
const validId = id => typeof id === "string" && /^[a-f\d]{24}$/i.test(id);
const validRequest = body => validId(body?.orderId) &&
  typeof body.requestId === "string" && /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i.test(body.requestId);
const selectGateway = "+payment.gatewayId +payment.gatewayUrl +payment.startLockUntil";

export const beginGateway = async (req, res) => {
  const { provider } = req.params;
  if (!providers.includes(provider) || !gatewayEnabled(provider)) return res.status(503).json({ message: "Gateway unavailable." });
  if (!validRequest(req.body)) return res.status(400).json({ message: "Invalid order reference." });
  let locked;
  try {
    const until = new Date(Date.now() + 30000);
    locked = await Order.findOneAndUpdate({ _id: req.body.orderId, requestId: req.body.requestId,
      "payment.method": provider, "payment.status": "unpaid", status: "pending",
      $or: [{ "payment.startLockUntil": null }, { "payment.startLockUntil": { $lte: new Date() } }] },
    { $set: { "payment.startLockUntil": until } }, { new: true }).select(selectGateway);
    if (!locked) return res.status(409).json({ message: "Order unavailable or checkout already starting." });
    let result;
    if (locked.payment.gatewayId && locked.payment.gatewayUrl) {
      result = { id: locked.payment.gatewayId, url: locked.payment.gatewayUrl };
    } else result = await startGateway(locked, provider);
    if (!result.id || (!result.url && !result.form)) throw new Error("Invalid gateway response");
    const saved = await Order.updateOne({ _id: locked._id, "payment.startLockUntil": until,
      "payment.status": "unpaid", status: "pending" }, { $set: {
        "payment.gatewayId": result.id, ...(result.url ? { "payment.gatewayUrl": result.url } : {}),
      }, $unset: { "payment.startLockUntil": 1 } });
    if (!saved.modifiedCount) throw new Error("Order changed");
    return res.json(result.form ? { form: result.form } : { url: result.url });
  } catch {
    if (locked) await Order.updateOne({ _id: locked._id, "payment.startLockUntil": locked.payment.startLockUntil },
      { $unset: { "payment.startLockUntil": 1 } }).catch(() => {});
    return res.status(502).json({ message: "Unable to start gateway checkout." });
  }
};

export const checkGateway = async (id, provider, requestId) => {
  const order = await Order.findOne({ _id: id, ...(requestId ? { requestId } : {}) }).select(selectGateway);
  if (!order || order.payment?.method !== provider) return null;
  if (order.payment.status === "paid") return { payment: "paid", status: order.status };
  if (!order.payment.gatewayId) return { payment: "unpaid", status: order.status };
  const verified = await verifyGateway(order, provider);
  if (verified) {
    await Order.updateOne({ _id: order._id, "payment.gatewayId": order.payment.gatewayId },
      { $set: { "payment.status": "paid", "payment.paidAt": new Date() } });
  }
  return { payment: verified ? "paid" : "unpaid", status: order.status };
};

export const verifyPublicGateway = async (req, res) => {
  const { provider } = req.params;
  if (!providers.includes(provider) || !gatewayEnabled(provider)) return res.status(503).json({ message: "Gateway unavailable." });
  if (!validRequest(req.body)) return res.status(400).json({ message: "Invalid order reference." });
  try {
    const result = await checkGateway(req.body.orderId, provider, req.body.requestId);
    return result ? res.json(result) : res.status(404).json({ message: "Order not found." });
  } catch { return res.status(502).json({ message: "Unable to verify payment. Try again." }); }
};

export const verifyStaffGateway = async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid order." });
  try {
    const order = await Order.findById(req.params.id).select("payment.method");
    const provider = order?.payment?.method;
    if (!providers.includes(provider) || !gatewayEnabled(provider)) return res.status(400).json({ message: "Gateway unavailable." });
    const result = await checkGateway(req.params.id, provider);
    return res.json(result);
  } catch { return res.status(502).json({ message: "Unable to verify payment." }); }
};
