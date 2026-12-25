import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import express from "express";
import jwt from "jsonwebtoken";
import Order from "../models/order.model.js";
import { Coffee } from "../models/coffee.model.js";
import User from "../models/user.model.js";
import orderRoutes from "../routes/order.routes.js";
import authRoutes from "../routes/auth.routes.js";

test("pickup requests use server prices and protect staff actions", async (t) => {
  process.env.JWT_SECRET = "customer-flow-test-secret";
  const app = express();
  app.use(express.json());
  app.use("/api/orders", orderRoutes);
  app.use("/api/auth", authRoutes);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve, reject) => server.close((err) => err ? reject(err) : resolve())));
  const base = `http://127.0.0.1:${server.address().port}`;
  const coffeeId = "0123456789abcdef01234567";
  t.mock.method(Order, "findOne", async () => null);
  t.mock.method(Coffee, "find", async () => [{ _id: coffeeId, name: "Latte", newPrice: 125.5 }]);
  let saved;
  t.mock.method(Order, "create", async (fields) => { saved = fields; return { _id: coffeeId, status: "pending", ...fields }; });
  const post = (unitPrice) => fetch(base + "/api/orders", { method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ requestId: "12345678-1234-4234-8234-123456789abc", customerName: "Guest",
      email: "GUEST@example.com", items: [{ coffeeId, quantity: 2, unitPrice }] }) });
  assert.equal((await post(1)).status, 409);
  const response = await post(125.5);
  assert.equal(response.status, 201);
  assert.equal((await response.json()).total, 251);
  assert.equal(saved.email, "guest@example.com");
  assert.equal((await fetch(base + "/api/orders")).status, 401);
  t.mock.method(User, "findById", () => ({ select: async () => ({ _id: coffeeId, role: "user" }) }));
  const headers = { authorization: `Bearer ${jwt.sign({ id: coffeeId }, process.env.JWT_SECRET)}` };
  assert.equal((await fetch(base + "/api/orders", { headers })).status, 403);
  const profile = await fetch(base + "/api/auth/me", { headers });
  assert.equal(profile.status, 200);
  assert.equal((await profile.json()).password, undefined);
});
