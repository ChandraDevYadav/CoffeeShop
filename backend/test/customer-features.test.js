import test from "node:test";
import assert from "node:assert/strict";
import { changeFavorite, loyaltyLevel, pointsForOrder } from "../controllers/customer.controller.js";
import { setInventory } from "../controllers/inventory.controller.js";
import { createOrder } from "../controllers/order.controller.js";
import { Coffee } from "../models/coffee.model.js";
import Order from "../models/order.model.js";

const id = "0123456789abcdef01234567";
const response = () => ({ code: 200, body: null, status(code) { this.code = code; return this; },
  json(body) { this.body = body; return this; } });

test("loyalty points and tiers use completed order totals", () => {
  assert.equal(pointsForOrder(249), 2);
  assert.equal(loyaltyLevel(99), "Bronze");
  assert.equal(loyaltyLevel(100), "Silver");
  assert.equal(loyaltyLevel(250), "Gold");
});

test("inventory rejects invalid quantities and accepts unlimited stock", async t => {
  let update;
  t.mock.method(Coffee, "findByIdAndUpdate", async (_id, fields) => { update = fields; return { _id, ...fields }; });
  const invalid = response(); await setInventory({ params: { id }, body: { stock: -1 } }, invalid);
  assert.equal(invalid.code, 400);
  const valid = response(); await setInventory({ params: { id }, body: { stock: null } }, valid);
  assert.equal(valid.code, 200); assert.equal(update.stock, null);
});

test("favorites reject invalid IDs before accessing the database", async () => {
  const res = response(); await changeFavorite({ params: { id: "invalid" }, method: "PUT" }, res);
  assert.equal(res.code, 400);
});

test("stock-limited checkout rejects insufficient stock", async t => {
  t.mock.method(Order, "findOne", async () => null);
  t.mock.method(Coffee, "find", async () => [{ _id: id, name: "Latte", newPrice: 100, stock: 0 }]);
  t.mock.method(Coffee, "findOneAndUpdate", async () => null);
  const res = response(); await createOrder({ body: { requestId: "12345678-1234-4234-8234-123456789abc",
    customerName: "Guest", email: "guest@example.com", fulfillment: "pickup", paymentMethod: "cash_on_pickup",
    items: [{ coffeeId: id, quantity: 1, unitPrice: 100 }] } }, res);
  assert.equal(res.code, 409); assert.match(res.body.message, /stock/);
});
