import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import jwt from "jsonwebtoken";
import test from "node:test";
import Message from "../models/message.model.js";
import User from "../models/user.model.js";
import messageRoutes from "../routes/message.routes.js";

const jwtSecret = "message-route-tests-secret";
process.env.JWT_SECRET = jwtSecret;

const startTestServer = async (t) => {
  const app = express();
  app.use(express.json());
  app.use("/api/messages", messageRoutes);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(
    () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      })
  );
  return `http://127.0.0.1:${server.address().port}/api/messages`;
};

test("message listing requires staff authorization", async (t) => {
  const baseUrl = await startTestServer(t);
  t.mock.method(User, "findById", () => ({
    select: async () => ({ role: "user" }),
  }));

  const response = await fetch(baseUrl, {
    headers: {
      authorization: `Bearer ${jwt.sign({ id: "customer" }, jwtSecret)}`,
      connection: "close",
    },
  });

  assert.equal(response.status, 403);
});

test("public contact messages can still be submitted", async (t) => {
  const baseUrl = await startTestServer(t);
  t.mock.method(Message.prototype, "save", async function saveMessage() {
    return this;
  });

  const response = await fetch(`${baseUrl}/send`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      connection: "close",
    },
    body: JSON.stringify({
      name: "Demo Customer",
      email: "customer@example.com",
      phone: "555-0101",
      subject: "Test message",
      message: "Testing the public contact form.",
    }),
  });

  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), {
    message: "Message sent successfully!",
  });
});
