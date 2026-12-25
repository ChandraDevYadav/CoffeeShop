import { createHmac, timingSafeEqual } from "node:crypto";

const currencies = ["inr", "npr", "usd", "eur", "gbp", "cad", "aud", "sgd"];
export const paymentsEnabled = () => process.env.PAYMENTS_ENABLED === "true";
export const catalogCurrency = () => process.env.CATALOG_CURRENCY || process.env.PAYMENT_CURRENCY || "inr";
export const validatePaymentConfig = () => {
  if (!currencies.includes(catalogCurrency())) throw new Error("Invalid catalog currency");
  if (!paymentsEnabled()) return;
  if (!/^sk_(test|live)_/.test(process.env.STRIPE_SECRET_KEY || "") ||
      !process.env.STRIPE_WEBHOOK_SECRET || process.env.PAYMENT_CURRENCY !== catalogCurrency() ||
      !resetEmailConfiguredUrl()) throw new Error("Incomplete payment configuration");
  const host = new URL(process.env.APP_PUBLIC_URL).hostname;
  if (["localhost", "127.0.0.1"].includes(host) && !process.env.STRIPE_SECRET_KEY.startsWith("sk_test_")) {
    throw new Error("Local checkout requires a Stripe test key");
  }
};
const resetEmailConfiguredUrl = () => {
  try {
    const url = new URL(process.env.APP_PUBLIC_URL);
    return url.protocol === "https:" || (url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname));
  } catch { return false; }
};

export const stripeRequest = async (path, options = {}) => {
  const response = await fetch("https://api.stripe.com/v1/" + path, {
    ...options, headers: { Authorization: "Bearer " + process.env.STRIPE_SECRET_KEY, ...options.headers },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("Payment provider unavailable");
  return response.json();
};

export const verifyStripeSignature = (raw, header, secret, now = Date.now()) => {
  if (!Buffer.isBuffer(raw) || typeof header !== "string" || !secret) return false;
  const parts = header.split(",").map(part => part.split("="));
  const timestamp = parts.find(([key]) => key === "t")?.[1];
  if (!/^\d+$/.test(timestamp || "") || Math.abs(now / 1000 - Number(timestamp)) > 300) return false;
  const expected = createHmac("sha256", secret).update(timestamp + ".").update(raw).digest();
  return parts.filter(([key, value]) => key === "v1" && /^[a-f\d]{64}$/i.test(value || ""))
    .some(([, value]) => timingSafeEqual(expected, Buffer.from(value, "hex")));
};

export const checkoutParams = (order, currency, publicUrl) => {
  const base = new URL("/checkout/result", publicUrl);
  base.searchParams.set("order", String(order._id));
  const cancel = new URL(base); cancel.searchParams.set("cancelled", "1");
  const params = new URLSearchParams({ mode: "payment", success_url: base.href, cancel_url: cancel.href,
    customer_email: order.email, "metadata[orderId]": String(order._id) });
  order.items.forEach((item, index) => {
    const prefix = `line_items[${index}]`;
    params.set(prefix + "[quantity]", String(item.quantity));
    params.set(prefix + "[price_data][currency]", currency);
    params.set(prefix + "[price_data][unit_amount]", String(Math.round(item.unitPrice * 100)));
    params.set(prefix + "[price_data][product_data][name]", item.name);
  });
  return params;
};
