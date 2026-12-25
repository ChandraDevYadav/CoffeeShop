import jwt from "jsonwebtoken";
import { resetEmailConfigured } from "./reset-email.js";

export const createUnsubscribeToken = (subscriberId) => jwt.sign(
  { sub: String(subscriberId), purpose: "newsletter-unsubscribe" }, process.env.JWT_SECRET,
  { algorithm: "HS256", expiresIn: "1h" }
);

export const readUnsubscribeToken = (token) => {
  const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  if (payload.purpose !== "newsletter-unsubscribe" || !/^[a-f\d]{24}$/i.test(payload.sub || "")) {
    throw new Error("Invalid unsubscribe token");
  }
  return payload.sub;
};

export const sendUnsubscribeEmail = async (subscriber) => {
  if (!resetEmailConfigured()) throw new Error("Email unavailable");
  const url = new URL("/newsletter/unsubscribe", process.env.APP_PUBLIC_URL);
  url.hash = new URLSearchParams({ token: createUnsubscribeToken(subscriber._id) }).toString();
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [subscriber.email],
      subject: "Unsubscribe from Sip Coffee", text: `Confirm your unsubscribe request: ${url.href}\nIf you did not request this, ignore this email.` }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Email delivery failed");
};
