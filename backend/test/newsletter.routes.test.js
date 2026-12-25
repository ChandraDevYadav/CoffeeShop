import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import express from "express";
import jwt from "jsonwebtoken";
import Subscriber from "../models/subscriber.model.js";
import User from "../models/user.model.js";
import newsletterRoutes from "../routes/newsletter.routes.js";
import manageRoutes from "../routes/manage.routes.js";

test("newsletter validates and normalizes signups; subscriber records are admin-only", async (t) => {
  process.env.JWT_SECRET = "newsletter-test-secret";
  const app = express();
  app.use(express.json());
  app.use("/api/newsletter", newsletterRoutes);
  app.use("/api/manage", manageRoutes);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve, reject) => server.close((err) => err ? reject(err) : resolve())));
  const base = `http://127.0.0.1:${server.address().port}`;
  const writes = [];
  t.mock.method(Subscriber, "findOneAndUpdate", async (...args) => { writes.push(args); });
  const subscribe = (email) => fetch(base + "/api/newsletter/subscribe", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }),
  });
  assert.equal((await subscribe("invalid")).status, 400);
  assert.equal(writes.length, 0);
  assert.equal((await subscribe("  Guest@Example.com ")).status, 200);
  assert.equal(writes[0][0].email, "guest@example.com");
  assert.equal(writes[0][2].upsert, true);
  t.mock.method(User, "findById", () => ({ select: async () => ({ role: "partner" }) }));
  const token = jwt.sign({ id: "partner" }, process.env.JWT_SECRET);
  assert.equal((await fetch(base + "/api/manage/subscribers", {
    headers: { authorization: `Bearer ${token}` },
  })).status, 403);
});
