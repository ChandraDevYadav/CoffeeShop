import assert from "node:assert/strict";
import test from "node:test";
import { gatewayQuote, startGateway, verifyGateway, esewaSignature } from "../utils/local-gateways.js";

const id = "0123456789abcdef01234567";
const order = { _id: id, status: "pending", payment: { providerAmount: 125, providerCurrency: "npr", gatewayId: "pidx-test" } };

test("Nepal wallet quotes and eSewa signed form use NPR", async () => {
  process.env.CATALOG_CURRENCY = "npr";
  process.env.ESEWA_ENABLED = "true";
  process.env.ESEWA_PRODUCT_CODE = "EPAYTEST";
  process.env.ESEWA_SECRET_KEY = "test-only-key";
  process.env.APP_PUBLIC_URL = "http://localhost:5173";
  assert.deepEqual(gatewayQuote("esewa", 125), { currency: "npr", amount: 125, rate: 1 });
  const result = await startGateway(order, "esewa");
  assert.equal(result.id, id);
  assert.equal(result.form.fields.signature, esewaSignature("total_amount=125.00,transaction_uuid=" + id + ",product_code=EPAYTEST"));
});

test("Khalti lookup verifies stored transaction and amount", async t => {
  process.env.KHALTI_SECRET_KEY = "test-only-key";
  t.mock.method(globalThis, "fetch", async () => Response.json({
    pidx: "pidx-test", status: "Completed", total_amount: 12500, refunded: false,
  }));
  assert.equal(await verifyGateway(order, "khalti"), true);
  order.payment.providerAmount = 126;
  assert.equal(await verifyGateway(order, "khalti"), false);
  order.payment.providerAmount = 125;
});

test("PayPal converts only with an explicit rate", () => {
  process.env.CATALOG_CURRENCY = "npr";
  process.env.PAYPAL_ENABLED = "true";
  process.env.PAYPAL_CURRENCY = "usd";
  delete process.env.PAYPAL_EXCHANGE_RATE;
  assert.equal(gatewayQuote("paypal", 100), null);
  process.env.PAYPAL_EXCHANGE_RATE = "0.0075";
  assert.deepEqual(gatewayQuote("paypal", 100), { currency: "usd", amount: 0.75, rate: 0.0075 });
});
