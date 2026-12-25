import mongoose from "mongoose";
import { notificationSchema } from "../utils/notifications.js";

const itemSchema = new mongoose.Schema({
  coffeeId: { type: mongoose.Schema.Types.ObjectId, required: true },
  name: { type: String, required: true },
  unitPrice: { type: Number, required: true },
  quantity: { type: Number, required: true },
}, { _id: false });

const orderSchema = new mongoose.Schema({
  notification: { type: notificationSchema, select: false },
  payment: {
    status: { type: String, enum: ["unpaid", "paid"], default: "unpaid" },
    method: { type: String, enum: ["stripe", "paypal", "esewa", "khalti", "cash_on_delivery", "cash_on_pickup"], default: "cash_on_pickup" },
    currency: String,
    providerCurrency: String,
    providerAmount: Number,
    gatewayId: { type: String, select: false },
    gatewayUrl: { type: String, select: false },
    startLockUntil: { type: Date, select: false },
    sessionId: { type: String, select: false },
    paidAt: Date,
  },
  fulfillment: { type: String, enum: ["pickup", "delivery"], default: "pickup" },
  stockReservations: [{ _id: false, coffeeId: mongoose.Schema.Types.ObjectId, quantity: Number }],
  deliveryAddress: {
    line1: String, city: String, postalCode: String, country: String, phone: String,
  },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  requestId: { type: String, required: true, unique: true },
  customerName: { type: String, required: true },
  email: { type: String, required: true },
  items: { type: [itemSchema], required: true },
  total: { type: Number, required: true },
  notes: { type: String, default: "" },
  status: { type: String, enum: ["pending", "confirmed", "ready", "out_for_delivery", "completed", "cancelled"], default: "pending" },
}, { timestamps: true });

orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1, status: 1 });
export default mongoose.model("Order", orderSchema);
