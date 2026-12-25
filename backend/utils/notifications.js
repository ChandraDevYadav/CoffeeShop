import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { resetEmailConfigured } from "./reset-email.js";

export const notificationSchema = new mongoose.Schema({
  status: String, state: String, attempts: Number, nextAttempt: Date, leaseUntil: Date, leaseId: String,
}, { _id: false });

export const notificationFor = (status) => process.env.EMAIL_NOTIFICATIONS_ENABLED === "true"
  ? { status, state: "pending", attempts: 0, nextAttempt: new Date() } : undefined;

export const validateNotificationConfig = () => {
  if (process.env.EMAIL_NOTIFICATIONS_ENABLED === "true" && !resetEmailConfigured()) {
    throw new Error("Email notifications require a configured email provider");
  }
};

const send = async (email, kind, id, status) => {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json",
      "Idempotency-Key": `coffee-${kind}-${id}-${status}` },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [email],
      subject: `Sip Coffee ${kind} update`, text: `Your ${kind} ${id} is now ${status}. Contact the café if you need help.` }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Delivery failed");
};

export const startNotificationWorker = (models) => {
  if (process.env.EMAIL_NOTIFICATIONS_ENABLED !== "true") return;
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      for (const [kind, model] of models) {
        for (let i = 0; i < 10; i++) {
          const now = new Date(), leaseId = randomUUID();
          const record = await model.findOneAndUpdate({
            "notification.attempts": { $lt: 5 },
            $or: [
              { "notification.state": { $in: ["pending", "retry"] }, "notification.nextAttempt": { $lte: now } },
              { "notification.state": "sending", "notification.leaseUntil": { $lte: now } },
            ],
          }, { $set: { "notification.state": "sending", "notification.leaseId": leaseId,
            "notification.leaseUntil": new Date(+now + 60000) }, $inc: { "notification.attempts": 1 } },
          { new: true }).select("+notification");
          if (!record) break;
          const guard = { _id: record._id, "notification.leaseId": leaseId };
          try {
            await send(record.email, kind, record._id, record.notification.status);
            await model.updateOne(guard, { $set: { "notification.state": "sent" },
              $unset: { "notification.leaseId": 1, "notification.leaseUntil": 1 } });
          } catch {
            const attempts = record.notification.attempts;
            await model.updateOne(guard, { $set: { "notification.state": attempts >= 5 ? "failed" : "retry",
              "notification.nextAttempt": new Date(Date.now() + Math.min(3600000, 30000 * 2 ** attempts)) },
              $unset: { "notification.leaseId": 1, "notification.leaseUntil": 1 } });
          }
        }
      }
    } catch { console.error("Notification worker could not process the queue"); }
    finally { running = false; }
  };
  void tick();
  setInterval(tick, 15000).unref();
};
