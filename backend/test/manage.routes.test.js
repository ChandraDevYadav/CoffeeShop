import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import express from "express";
import jwt from "jsonwebtoken";
import { Coffee } from "../models/coffee.model.js";
import User from "../models/user.model.js";
import manageRoutes from "../routes/manage.routes.js";

const secret = "management-test-secret";
process.env.JWT_SECRET = secret;
const id = "0123456789abcdef01234567";
const auth = (role) => ({ authorization: `Bearer ${jwt.sign({ id: role }, secret)}` });
const serve = async (t) => {
  const app = express();
  app.use(express.json());
  app.use("/api/manage", manageRoutes);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve, reject) => server.close((err) => err ? reject(err) : resolve())));
  return `http://127.0.0.1:${server.address().port}/api/manage`;
};
const json = (role, body) => ({ ...auth(role), "content-type": "application/json" , connection: "close" });

test("management requires staff and restricts users to administrators", async (t) => {
  const base = await serve(t);
  t.mock.method(User, "findById", (role) => ({ select: async () => ({ role, tokenVersion: 0 }) }));
  assert.equal((await fetch(base + "/blogs")).status, 401);
  assert.equal((await fetch(base + "/blogs", { headers: auth("user") })).status, 403);
  assert.equal((await fetch(base + "/users", { headers: auth("partner") })).status, 403);
  assert.equal((await fetch(base + "/unknown", { headers: auth("admin") })).status, 404);
  assert.equal((await fetch(base + "/coffees/bad-id", { headers: auth("admin") })).status, 400);
});

test("coffee create, read, update and delete use allowed fields", async (t) => {
  const base = await serve(t);
  t.mock.method(User, "findById", () => ({ select: async () => ({ role: "admin" }) }));
  const record = { _id: id, name: "Latte", set(fields) { Object.assign(this, fields); }, async save() {} };
  t.mock.method(Coffee, "create", async (fields) => ({ _id: id, ...fields }));
  t.mock.method(Coffee, "findById", () => Object.assign(Promise.resolve(record), {
    lean: async () => record,
  }));
  t.mock.method(Coffee, "findByIdAndDelete", async () => record);
  const created = await fetch(base + "/coffees", { method: "POST", headers: json("admin"), body: JSON.stringify({ name: "Latte" }) });
  assert.equal(created.status, 201);
  assert.equal((await fetch(base + "/coffees/" + id, { headers: auth("admin") })).status, 200);
  const updated = await fetch(base + "/coffees/" + id, {
    method: "PUT", headers: json("admin"), body: JSON.stringify({ name: "Flat white", available: false }),
  });
  assert.equal(updated.status, 200);
  assert.equal((await updated.json()).available, false);
  const invalid = await fetch(base + "/coffees/" + id, {
    method: "PUT", headers: json("admin"), body: JSON.stringify({ $set: { name: "Injected" } }),
  });
  assert.equal(invalid.status, 400);
  assert.equal((await fetch(base + "/coffees/" + id, { method: "DELETE", headers: auth("admin") })).status, 200);
});

test("user creation never returns password or reset secrets", async (t) => {
  const base = await serve(t);
  t.mock.method(User, "findById", () => ({ select: async () => ({ role: "admin" }) }));
  t.mock.method(User, "create", async (fields) => ({ _id: id, ...fields, resetTokenHash: "secret" }));
  const response = await fetch(base + "/users", {
    method: "POST", headers: json("admin"), body: JSON.stringify({
      name: "Staff", email: "staff@example.com", role: "partner", password: "a-long-test-password",
    }),
  });
  assert.equal(response.status, 201);
  const body = await response.json();
  assert.equal(body.role, "partner");
  assert.equal(body.password, undefined);
  assert.equal(body.resetTokenHash, undefined);
});
