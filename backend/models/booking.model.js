import mongoose from "mongoose";
import { notificationSchema } from "../utils/notifications.js";

const bookingSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
    guests: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
      max: 100,
    },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    slotKey: { type: String, default: null },
    notification: { type: notificationSchema, select: false },
    status: { type: String, enum: ["pending", "confirmed", "completed", "cancelled"], default: "pending" },
  },
  { timestamps: true }
);

bookingSchema.index({ userId: 1, date: -1 });
bookingSchema.index({ date: 1, status: 1 });
const Booking = mongoose.model("Booking", bookingSchema);
export default Booking;
