import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import jwt from "jsonwebtoken";
import test from "node:test";
import Blog from "../models/blog.model.js";
import Booking from "../models/booking.model.js";
import { Coffee } from "../models/coffee.model.js";
import Message from "../models/message.model.js";
import User from "../models/user.model.js";
import dashboardRoutes from "../routes/dashboard.routes.js";

const jwtSecret = "dashboard-route-tests-secret";
process.env.JWT_SECRET = jwtSecret;

const startTestServer = async (t) => {
  const app = express();
  app.use("/api/dashboard", dashboardRoutes);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(
    () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      })
  );
  return `http://127.0.0.1:${server.address().port}/api/dashboard`;
};

test("dashboard summary requires an owner or partner token", async (t) => {
  const baseUrl = await startTestServer(t);
  const roles = { customer: "user" };
  t.mock.method(User, "findById", (id) => ({
    select: async () => ({ role: roles[id] }),
  }));

  const unauthorized = await fetch(`${baseUrl}/summary`, {
    headers: { connection: "close" },
  });
  assert.equal(unauthorized.status, 401);

  const forbidden = await fetch(`${baseUrl}/summary`, {
    headers: {
      authorization: `Bearer ${jwt.sign({ id: "customer" }, jwtSecret)}`,
      connection: "close",
    },
  });
  assert.equal(forbidden.status, 403);
});

test("dashboard summary returns database metrics and upcoming bookings", async (t) => {
  const baseUrl = await startTestServer(t);
  t.mock.method(User, "findById", () => ({
    select: async () => ({ role: "admin" }),
  }));
  t.mock.method(Booking, "countDocuments", async (filter) =>
    filter ? 3 : 10
  );

  const nextBookings = [
    { _id: "booking-1", name: "Demo Guest", date: new Date("2099-01-15"), guests: 2 },
  ];
  const query = {
    sort() {
      return this;
    },
    limit() {
      return this;
    },
    select() {
      return this;
    },
    lean: async () => nextBookings,
  };
  t.mock.method(Booking, "find", () => query);
  t.mock.method(Coffee, "countDocuments", async () => 7);
  t.mock.method(Blog, "countDocuments", async () => 4);
  t.mock.method(Message, "countDocuments", async () => 2);

  const response = await fetch(`${baseUrl}/summary`, {
    headers: {
      authorization: `Bearer ${jwt.sign({ id: "owner" }, jwtSecret)}`,
      connection: "close",
    },
  });

  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body, {
    stats: {
      totalBookings: 10,
      upcomingBookings: 3,
      availableMenuItems: 7,
      publishedPosts: 4,
      customerMessages: 2,
    },
    nextBookings: [
      {
        ...nextBookings[0],
        date: nextBookings[0].date.toISOString(),
      },
    ],
  });
});
