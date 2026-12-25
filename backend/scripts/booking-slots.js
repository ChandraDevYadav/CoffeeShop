import "dotenv/config";
import mongoose from "mongoose";
import Booking from "../models/booking.model.js";
import BookingSlot from "../models/booking-slot.model.js";
import { bookingRules, slotKeyFor, claimSlot, releaseSlot } from "../utils/booking-rules.js";

const apply = process.argv.includes("--apply");
const reconcile = process.argv.includes("--reconcile");
if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required");
const rules = bookingRules();
if (!reconcile && !rules) throw new Error("BOOKING_RULES is required for migration");
await mongoose.connect(process.env.MONGO_URI);
try {
  let examined = 0, changed = 0, blocked = 0;
  if (reconcile) {
    for await (const slot of BookingSlot.find().cursor()) {
      for (const claim of slot.claims) {
        if (!mongoose.isValidObjectId(claim.bookingId)) { blocked++; continue; }
        const id = new mongoose.Types.ObjectId(claim.bookingId);
        if (Date.now() - id.getTimestamp().getTime() < 10 * 60000) continue;
        examined++;
        const booking = await Booking.findById(id).select("slotKey status").lean();
        if (!booking || booking.status === "cancelled" || booking.slotKey !== slot._id) {
          if (apply) await releaseSlot(slot._id, id, claim.guests);
          changed++;
        }
      }
    }
  } else {
    const pending = [];
    const totals = new Map();
    for await (const booking of Booking.find({ date: { $gte: new Date() }, status: { $nin: ["cancelled", "completed"] },
      slotKey: null }).select("date guests slotKey").cursor()) {
      examined++;
      const slot = slotKeyFor(booking.date, booking.guests, rules);
      if (slot.error) { blocked++; continue; }
      pending.push({ booking, key: slot.key });
      totals.set(slot.key, (totals.get(slot.key) || 0) + booking.guests);
    }
    for (const [key, count] of totals) {
      const existing = await BookingSlot.findById(key).lean();
      if ((existing?.used || 0) + count > rules.capacity) blocked++;
    }
    if (!blocked && apply) {
      for (const { booking, key } of pending) {
        if (!await claimSlot(key, booking._id, booking.guests, rules.capacity)) { blocked++; continue; }
        try {
          const result = await Booking.updateOne({ _id: booking._id, slotKey: null }, { $set: { slotKey: key } });
          if (!result.modifiedCount) { await releaseSlot(key, booking._id, booking.guests); blocked++; }
          else changed++;
        } catch (error) { await releaseSlot(key, booking._id, booking.guests); throw error; }
      }
    } else if (!blocked) changed = pending.length;
  }
  console.log(JSON.stringify({ mode: apply ? "apply" : "dry-run", examined, changed, blocked }));
  if (blocked) process.exitCode = 1;
} finally { await mongoose.disconnect(); }
