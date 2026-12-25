import express from "express";
import { rateLimit } from "express-rate-limit";
import Subscriber from "../models/subscriber.model.js";
import { normalizeEmail, validEmail } from "../utils/email.js";
import { readUnsubscribeToken, sendUnsubscribeEmail } from "../utils/newsletter-email.js";
import { resetEmailConfigured } from "../utils/reset-email.js";
import { marketingEnabled, sendConsentEmail, resendRequest } from "../utils/marketing.js";
import { createResetToken, hashResetToken } from "../utils/password-reset.js";
import { protect, authorizeRoles } from "../middleware/auth.middleware.js";

const router = express.Router();
const subscribeLimit = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: "draft-7", legacyHeaders: false,
  message: { message: "Too many signup attempts. Please try again later." },
});

router.post("/subscribe", subscribeLimit, async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  if (!validEmail(email)) return res.status(400).json({ message: "Enter a valid email address." });
  if (marketingEnabled()) {
    try {
      const existing = await Subscriber.findOne({ email });
      if (existing?.active && existing.consentAt) return res.json({ message: "If needed, a confirmation email will be sent." });
      const { token, hash } = createResetToken();
      await Subscriber.updateOne({ email }, { $set: { confirmationHash: hash,
        confirmationExpires: new Date(Date.now() + 86400000) }, $setOnInsert: { active: false } }, { upsert: true });
      await sendConsentEmail(email, token);
    } catch { console.error("Newsletter confirmation could not be delivered"); }
    return res.json({ message: "If needed, a confirmation email will be sent." });
  }
  try {
    await Subscriber.findOneAndUpdate({ email }, { $set: { active: true } },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true });
  } catch (error) {
    // Concurrent requests may both attempt the same unique insert.
    if (error.code !== 11000) return res.status(500).json({ message: "Unable to subscribe right now." });
  }
  return res.status(200).json({ message: "Subscription request received." });
});

router.post("/confirm", subscribeLimit, async (req, res) => {
  if (!marketingEnabled()) return res.status(503).json({ message: "Newsletter confirmation is unavailable." });
  const token = req.body?.token;
  if (typeof token !== "string" || !/^[a-f\d]{64}$/.test(token)) return res.status(400).json({ message: "Invalid link." });
  try {
    const subscriber = await Subscriber.findOneAndUpdate({ confirmationHash: hashResetToken(token),
      confirmationExpires: { $gt: new Date() } }, { $set: { active: true, consentAt: new Date(), syncPending: true },
      $unset: { confirmationHash: 1, confirmationExpires: 1 } }, { new: true });
    if (!subscriber) return res.status(400).json({ message: "This confirmation link is invalid or expired." });
    return res.json({ message: "Your subscription is confirmed." });
  } catch { return res.status(500).json({ message: "Unable to confirm subscription." }); }
});

router.post("/unsubscribe/request", subscribeLimit, async (req, res) => {
  if (!resetEmailConfigured()) return res.status(503).json({ message: "Unsubscribe email is temporarily unavailable." });
  const email = normalizeEmail(req.body?.email);
  if (!validEmail(email)) return res.status(400).json({ message: "Enter a valid email address." });
  try {
    const subscriber = await Subscriber.findOne({ email, active: true });
    if (subscriber) await sendUnsubscribeEmail(subscriber);
  } catch { console.error("Newsletter unsubscribe email could not be delivered"); }
  return res.json({ message: "If subscribed, you will receive a confirmation link." });
});

router.post("/unsubscribe/confirm", subscribeLimit, async (req, res) => {
  let id;
  try {
    if (typeof req.body?.token !== "string" || req.body.token.length > 2048) throw new Error("Invalid token");
    id = readUnsubscribeToken(req.body.token);
  } catch { return res.status(400).json({ message: "This unsubscribe link is invalid or expired." }); }
  try {
    await Subscriber.updateOne({ _id: id }, { $set: { active: false, ...(marketingEnabled() ? { syncPending: true } : {}) },
      $unset: { confirmationHash: 1, confirmationExpires: 1 } });
    return res.json({ message: "You have been unsubscribed." });
  } catch { return res.status(500).json({ message: "Unable to unsubscribe right now." }); }
});

router.post("/campaigns/draft", protect, authorizeRoles("admin"), async (req, res) => {
  if (!marketingEnabled()) return res.status(503).json({ message: "Marketing integration is disabled." });
  const { subject, message } = req.body || {};
  if (typeof subject !== "string" || !subject.trim() || subject.length > 150 ||
      typeof message !== "string" || !message.trim() || message.length > 20000) {
    return res.status(400).json({ message: "Enter a subject and campaign message." });
  }
  try {
    if (await Subscriber.countDocuments({ syncPending: true })) {
      return res.status(409).json({ message: "Wait for subscriber synchronization to finish." });
    }
    if (!await Subscriber.countDocuments({ active: true, consentAt: { $ne: null } })) {
      return res.status(409).json({ message: "No confirmed subscribers are available." });
    }
    const escaped = message.trim().replace(/[&<>"'{}]/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "{": "&#123;", "}": "&#125;",
    })[char]);
    const draft = await resendRequest("broadcasts", "POST", {
      segment_id: process.env.RESEND_SEGMENT_ID, from: process.env.MAIL_FROM, subject: subject.trim(),
      html: "<p>" + escaped.replace(/\n/g, "<br>") + "</p><p><a href=\"{{{RESEND_UNSUBSCRIBE_URL}}}\">Unsubscribe</a></p>",
      send: false,
    });
    return res.status(201).json({ id: draft.id });
  } catch { return res.status(502).json({ message: "Unable to create the provider draft." }); }
});

export default router;
