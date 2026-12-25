import { createHmac, timingSafeEqual } from "node:crypto";
import { catalogCurrency } from "./stripe-payments.js";

const paypalCurrencies = ["usd", "eur", "gbp", "cad", "aud", "sgd"];
export const gatewayEnabled = method => {
  if (method === "stripe") return process.env.PAYMENTS_ENABLED === "true";
  if (method === "paypal") return process.env.PAYPAL_ENABLED === "true";
  if (method === "esewa") return process.env.ESEWA_ENABLED === "true";
  if (method === "khalti") return process.env.KHALTI_ENABLED === "true";
  return false;
};
const publicUrlValid = () => {
  try {
    const url = new URL(process.env.APP_PUBLIC_URL);
    return url.protocol === "https:" || (url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname));
  } catch { return false; }
};
export const validateGatewayConfig = () => {
  if (["paypal", "esewa", "khalti"].some(gatewayEnabled) && !publicUrlValid()) throw new Error("Public URL required");
  if (gatewayEnabled("paypal")) {
    if (!process.env.PAYPAL_CLIENT_ID || !process.env.PAYPAL_CLIENT_SECRET ||
        !paypalCurrencies.includes(process.env.PAYPAL_CURRENCY) ||
        !Number.isFinite(paypalRate()) || paypalRate() <= 0) throw new Error("Invalid PayPal sandbox configuration");
  }
  if (gatewayEnabled("esewa") && (catalogCurrency() !== "npr" || !process.env.ESEWA_PRODUCT_CODE || !process.env.ESEWA_SECRET_KEY)) {
    throw new Error("eSewa requires NPR and sandbox merchant credentials");
  }
  if (gatewayEnabled("khalti") && (catalogCurrency() !== "npr" || !process.env.KHALTI_SECRET_KEY)) {
    throw new Error("Khalti requires NPR and a sandbox secret key");
  }
};
const paypalRate = () => process.env.PAYPAL_CURRENCY === catalogCurrency() ? 1 : Number(process.env.PAYPAL_EXCHANGE_RATE);
export const gatewayQuote = (method, total) => {
  if (!gatewayEnabled(method)) return null;
  const currency = method === "paypal" ? process.env.PAYPAL_CURRENCY : catalogCurrency();
  const rate = method === "paypal" ? paypalRate() : 1;
  if (!Number.isFinite(rate) || rate <= 0) return null;
  return { currency, amount: Math.round(Math.round(total * 100) * rate) / 100, rate };
};
export const gatewayConfig = () => Object.fromEntries(["paypal", "esewa", "khalti"].map(method =>
  [method, { enabled: gatewayEnabled(method), ...(gatewayEnabled(method) ? gatewayQuote(method, 1) : {}) }]));

const jsonRequest = async (url, options) => {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Gateway request failed");
  return response.json();
};
const paypalBase = "https://api-m.sandbox.paypal.com";
const khaltiBase = "https://dev.khalti.com/api/v2/epayment/";
const paypalToken = async () => {
  const credentials = Buffer.from(process.env.PAYPAL_CLIENT_ID + ":" + process.env.PAYPAL_CLIENT_SECRET).toString("base64");
  const data = await jsonRequest(paypalBase + "/v1/oauth2/token", { method: "POST",
    headers: { Authorization: "Basic " + credentials, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials" });
  return data.access_token;
};
const returnUrl = (order, provider, cancelled = false) => {
  const url = new URL(`/checkout/gateway/${provider}/${order._id}`, process.env.APP_PUBLIC_URL);
  if (cancelled) url.searchParams.set("cancelled", "1");
  return url.href;
};
const paypalRequest = async (path, method = "GET", body, requestId) => jsonRequest(paypalBase + path, {
  method, headers: { Authorization: "Bearer " + await paypalToken(), "Content-Type": "application/json",
    Prefer: "return=representation", ...(requestId ? { "PayPal-Request-Id": requestId } : {}) },
  ...(body ? { body: JSON.stringify(body) } : method === "POST" ? { body: "{}" } : {}),
});
export const esewaSignature = (text) => createHmac("sha256", process.env.ESEWA_SECRET_KEY).update(text).digest("base64");

export const startGateway = async (order, provider) => {
  const amount = order.payment.providerAmount.toFixed(2);
  if (provider === "paypal") {
    const result = await paypalRequest("/v2/checkout/orders", "POST", { intent: "CAPTURE",
      purchase_units: [{ reference_id: String(order._id), custom_id: String(order._id),
        amount: { currency_code: order.payment.providerCurrency.toUpperCase(), value: amount } }],
      payment_source: { paypal: { experience_context: { return_url: returnUrl(order, provider),
        cancel_url: returnUrl(order, provider, true), user_action: "PAY_NOW" } } } }, "ppc_" + order._id);
    const url = result.links?.find(link => ["approve", "payer-action"].includes(link.rel))?.href;
    if (!url) throw new Error("Missing PayPal approval URL");
    return { id: result.id, url };
  }
  if (provider === "khalti") {
    const data = await jsonRequest(khaltiBase + "initiate/", { method: "POST",
      headers: { Authorization: "Key " + process.env.KHALTI_SECRET_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ return_url: returnUrl(order, provider), website_url: process.env.APP_PUBLIC_URL,
        amount: Math.round(order.payment.providerAmount * 100), purchase_order_id: String(order._id),
        purchase_order_name: "Sip Coffee order" }) });
    return { id: data.pidx, url: data.payment_url };
  }
  if (provider === "esewa") {
    const transaction = String(order._id), code = process.env.ESEWA_PRODUCT_CODE;
    const fields = { amount, tax_amount: "0", total_amount: amount, transaction_uuid: transaction, product_code: code,
      product_service_charge: "0", product_delivery_charge: "0", success_url: returnUrl(order, provider),
      failure_url: returnUrl(order, provider, true), signed_field_names: "total_amount,transaction_uuid,product_code" };
    fields.signature = esewaSignature(`total_amount=${amount},transaction_uuid=${transaction},product_code=${code}`);
    return { id: transaction, form: { action: "https://rc-epay.esewa.com.np/api/epay/main/v2/form", fields } };
  }
  throw new Error("Unknown gateway");
};

export const verifyGateway = async (order, provider) => {
  const id = order.payment.gatewayId;
  const expected = Math.round(order.payment.providerAmount * 100);
  if (provider === "paypal") {
    let result = await paypalRequest("/v2/checkout/orders/" + encodeURIComponent(id));
    if (result.status === "APPROVED" && !["cancelled", "completed"].includes(order.status)) result = await paypalRequest("/v2/checkout/orders/" + encodeURIComponent(id) + "/capture",
      "POST", null, "ppx_" + order._id);
    const unit = result.purchase_units?.find(item => item.reference_id === String(order._id));
    const capture = unit?.payments?.captures?.find(item => item.status === "COMPLETED");
    return result.id === id && result.status === "COMPLETED" && unit?.custom_id === String(order._id) &&
      capture?.amount?.currency_code === order.payment.providerCurrency.toUpperCase() &&
      Math.round(Number(capture.amount.value) * 100) === expected;
  }
  if (provider === "khalti") {
    const result = await jsonRequest(khaltiBase + "lookup/", { method: "POST",
      headers: { Authorization: "Key " + process.env.KHALTI_SECRET_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ pidx: id }) });
    return result.status === "Completed" && !result.refunded && result.pidx === id &&
      result.total_amount === expected;
  }
  if (provider === "esewa") {
    const params = new URLSearchParams({ product_code: process.env.ESEWA_PRODUCT_CODE,
      total_amount: order.payment.providerAmount.toFixed(2), transaction_uuid: id });
    const result = await jsonRequest("https://rc.esewa.com.np/api/epay/transaction/status/?" + params, { method: "GET" });
    return result.status === "COMPLETE" && result.transaction_uuid === id &&
      Math.round(Number(result.total_amount) * 100) === expected;
  }
  return false;
};
