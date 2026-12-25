import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import jwt from "jsonwebtoken";
import test from "node:test";
import Booking from "../models/booking.model.js";
import User from "../models/user.model.js";
import bookingRoutes from "../routes/booking.routes.js";

const jwtSecret = "booking-route-tests-secret";
process.env.JWT_SECRET = jwtSecret;

const startTestServer = async (t) => {
  const app = express();
  app.use(express.json());
  app.use("/api", bookingRoutes);

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(
    () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      })
  );

  return `http://127.0.0.1:${server.address().port}/api`;
};

const tokenFor = (id) => jwt.sign({ id }, jwtSecret);

const bookingInput = {
  name: "Sam",
  email: "sam@example.com",
  phone: "555-0100",
  date: "2099-06-15T10:00:00.000Z",
  guests: 2,
};

test("booking list rejects unauthenticated and non-staff requests", async (t) => {
  const baseUrl = await startTestServer(t);
  const roles = { customer: "user" };
  t.mock.method(User, "findById", (id) => ({
    select: async () => ({ role: roles[id] }),
  }));

  const unauthenticated = await fetch(`${baseUrl}/bookings`, {
    headers: { connection: "close" },
  });
  assert.equal(unauthenticated.status, 401);

  const forbidden = await fetch(`${baseUrl}/bookings`, {
    headers: {
      authorization: `Bearer ${tokenFor("customer")}`,
      connection: "close",
    },
  });
  assert.equal(forbidden.status, 403);
});

test("admin can list, update, and delete bookings", async (t) => {
  const baseUrl = await startTestServer(t);
  t.mock.method(User, "findById", () => ({
    select: async () => ({ role: "admin" }),
  }));
  t.mock.method(Booking, "find", () => ({
    sort: async () => [{ _id: "booking-1", ...bookingInput }],
  }));
  t.mock.method(Booking, "findByIdAndUpdate", async (_id, update) => ({
    _id: "booking-1",
    ...update,
  }));
  t.mock.method(Booking, "findByIdAndDelete", async () => ({
    _id: "booking-1",
  }));

  const headers = {
    authorization: `Bearer ${tokenFor("owner")}`,
    connection: "close",
  };
  const listResponse = await fetch(`${baseUrl}/bookings`, { headers });
  assert.equal(listResponse.status, 200);
  assert.equal((await listResponse.json()).length, 1);

  const updateResponse = await fetch(`${baseUrl}/bookings/booking-1`, {
    method: "PUT",
    headers: { ...headers, "content-type": "application/json" },
    body: JSON.stringify(bookingInput),
  });
  assert.equal(updateResponse.status, 200);

  const deleteResponse = await fetch(`${baseUrl}/bookings/booking-1`, {
    method: "DELETE",
    headers,
  });
  assert.equal(deleteResponse.status, 200);
});

test("staff booking pages validate and apply status and offsets", async (t) => {
  const baseUrl = await startTestServer(t);
  t.mock.method(User, "findById", () => ({ select: async () => ({ role: "admin" }) }));
  let filter, offset, size;
  t.mock.method(Booking, "find", value => {
    filter = value;
    return { sort: () => ({ skip: value => {
      offset = value;
      return { limit: value => { size = value; return { lean: async () => [{ _id: "sample" }] }; } };
    } }) };
  });
  t.mock.method(Booking, "countDocuments", async () => 26);
  const headers = { authorization: `Bearer ${tokenFor("owner")}`, connection: "close" };
  const response = await fetch(`${baseUrl}/bookings?page=2&status=confirmed`, { headers });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { bookings: [{ _id: "sample" }], total: 26 });
  assert.deepEqual(filter, { status: "confirmed" });
  assert.equal(offset, 25);
  assert.equal(size, 25);
  assert.equal((await fetch(`${baseUrl}/bookings?page=0`, { headers })).status, 400);
  assert.equal((await fetch(`${baseUrl}/bookings?page=1&status=unknown`, { headers })).status, 400);
});

test("public booking creation accepts valid input and rejects invalid input", async (t) => {
  const baseUrl = await startTestServer(t);
  t.mock.method(Booking.prototype, "save", async function saveBooking() {
    return this;
  });

  const validResponse = await fetch(`${baseUrl}/bookings`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      connection: "close",
    },
    body: JSON.stringify({ ...bookingInput, role: "admin" }),
  });
  assert.equal(validResponse.status, 201);
  const createdBooking = await validResponse.json();
  assert.equal(createdBooking.email, "sam@example.com");
  assert.equal(createdBooking.role, undefined);

  const invalidResponse = await fetch(`${baseUrl}/bookings`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      connection: "close",
    },
    body: JSON.stringify({ ...bookingInput, guests: 0 }),
  });
  assert.equal(invalidResponse.status, 400);
});
