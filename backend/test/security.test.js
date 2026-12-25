import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, rm, readdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import bcrypt from "bcryptjs";
import express from "express";
import jwt from "jsonwebtoken";
import { resetPassword } from "../controllers/auth.controller.js";
import { createImageUpload, verifyImages } from "../middleware/upload.middleware.js";
import User from "../models/user.model.js";
import blogRoutes from "../routes/blog.routes.js";
import coffeeRoutes from "../routes/coffee.routes.js";
import { createResetToken, hashResetToken } from "../utils/password-reset.js";

const serve = async (t, app) => {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve, reject) => server.close((err) => err ? reject(err) : resolve())));
  return `http://127.0.0.1:${server.address().port}`;
};

test("catalog and blog writes require staff authorization", async (t) => {
  process.env.JWT_SECRET = "test-security-secret";
  const app = express();
  app.use("/coffees", coffeeRoutes);
  app.use("/blogs", blogRoutes);
  const base = await serve(t, app);
  t.mock.method(User, "findById", () => ({ select: async () => ({ role: "user", tokenVersion: 0 }) }));
  const token = jwt.sign({ id: "customer" }, process.env.JWT_SECRET);
  for (const route of ["/coffees", "/blogs"]) {
    assert.equal((await fetch(base + route, { method: "POST" })).status, 401);
    assert.equal((await fetch(base + route + "/id", {
      method: "DELETE", headers: { authorization: `Bearer ${token}` },
    })).status, 403);
  }
});

test("reset consumes a hashed, unexpired token and revokes sessions", async (t) => {
  const { token, hash } = createResetToken();
  assert.equal(hashResetToken(token), hash);
  let filter, update;
  t.mock.method(User, "findOneAndUpdate", async (f, u) => {
    filter = f;
    update = u;
    return { _id: "user" };
  });
  const res = { status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } };
  await resetPassword({ body: { token, newPassword: "a-long-new-password" } }, res);
  assert.equal(filter.resetTokenHash, hash);
  assert.ok(filter.resetTokenExpires.$gt instanceof Date);
  assert.equal(update.$inc.tokenVersion, 1);
  assert.equal(update.$unset.resetTokenHash, 1);
  assert.ok(await bcrypt.compare("a-long-new-password", update.$set.password));
  assert.match(res.body.message, /success/);
});

test("uploads reject forged image content and remove the rejected file", async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "coffee-upload-test-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const app = express();
  app.post("/", createImageUpload(directory).single("image"), verifyImages, (_req, res) => res.sendStatus(201));
  const base = await serve(t, app);
  const form = new FormData();
  form.append("image", new Blob(["not an image"], { type: "image/png" }), "image.png");
  assert.equal((await fetch(base, { method: "POST", body: form })).status, 400);
  assert.deepEqual(await readdir(directory), []);
});
