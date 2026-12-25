import mongoose from "mongoose";

const subscriberSchema = new mongoose.Schema({
  email: { type: String, required: true, trim: true, lowercase: true, unique: true, maxlength: 254 },
  active: { type: Boolean, default: true },
  consentAt: Date,
  confirmationHash: { type: String, select: false },
  confirmationExpires: { type: Date, select: false },
  syncPending: { type: Boolean, default: false },
  syncLease: { type: String, select: false },
  syncLeaseUntil: { type: Date, select: false },
}, { timestamps: true });

export default mongoose.model("Subscriber", subscriberSchema);
