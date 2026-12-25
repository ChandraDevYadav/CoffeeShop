import { resetEmailConfigured } from "./reset-email.js";
import { randomUUID } from "node:crypto";

export const marketingEnabled = () => process.env.MARKETING_ENABLED === "true";
export const validateMarketingConfig = () => {
  if (marketingEnabled() && (!resetEmailConfigured() || !/^[a-f\d-]{36}$/i.test(process.env.RESEND_SEGMENT_ID || ""))) {
    throw new Error("Marketing requires email and a dedicated Resend segment");
  }
};
export const resendRequest = async (path, method, body) => {
  const response = await fetch("https://api.resend.com/" + path, {
    method, headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    const error = new Error("Email provider request failed");
    error.status = response.status;
    throw error;
  }
  const text = await response.text();
  return text ? JSON.parse(text) : {};
};

export const startMarketingSync = (Subscriber) => {
  if (!marketingEnabled()) return;
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      for (let i = 0; i < 10; i++) {
        const lease = randomUUID(), now = new Date();
        const subscriber = await Subscriber.findOneAndUpdate({ syncPending: true,
          $or: [{ syncLeaseUntil: null }, { syncLeaseUntil: { $lte: now } }] },
        { $set: { syncLease: lease, syncLeaseUntil: new Date(+now + 60000) } }, { new: true });
        if (!subscriber) break;
        try {
          await syncContact(subscriber);
          await Subscriber.updateOne({ _id: subscriber._id, syncLease: lease, active: subscriber.active,
            consentAt: subscriber.consentAt || null }, { $set: { syncPending: false },
            $unset: { syncLease: 1, syncLeaseUntil: 1 } });
        } catch {
          console.error("Newsletter contact synchronization failed");
        }
      }
    } catch { console.error("Newsletter synchronization unavailable"); }
    finally { running = false; }
  };
  void tick();
  setInterval(tick, 30000).unref();
};
export const sendConsentEmail = async (email, token) => {
  const url = new URL("/newsletter/confirm", process.env.APP_PUBLIC_URL);
  url.hash = new URLSearchParams({ token }).toString();
  await resendRequest("emails", "POST", { from: process.env.MAIL_FROM, to: [email],
    subject: "Confirm your Sip Coffee newsletter subscription", text: "Confirm your subscription within 24 hours: " + url.href });
};

export const syncContact = async (subscriber) => {
  const email = encodeURIComponent(subscriber.email);
  if (!subscriber.active) {
    try { await resendRequest("contacts/" + email, "PATCH", { unsubscribed: true }); }
    catch (error) { if (error.status !== 404) throw error; }
    return;
  }
  if (!subscriber.consentAt) throw new Error("Confirmed consent required");
  let contact;
  try { contact = await resendRequest("contacts/" + email, "GET"); }
  catch (error) {
    if (error.status !== 404) throw error;
    contact = await resendRequest("contacts", "POST", { email: subscriber.email, unsubscribed: false,
      segments: [{ id: process.env.RESEND_SEGMENT_ID }] });
    return contact;
  }
  await resendRequest("contacts/" + email, "PATCH", { unsubscribed: false });
  try { await resendRequest("contacts/" + contact.id + "/segments/" + process.env.RESEND_SEGMENT_ID, "POST"); }
  catch (error) { if (error.status !== 409) throw error; }
};
