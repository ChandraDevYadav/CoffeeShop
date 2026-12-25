import assert from "node:assert/strict";
import test from "node:test";
import Blog from "../models/blog.model.js";
import Booking from "../models/booking.model.js";
import Order from "../models/order.model.js";
import { getAllBlogs, getBlogById, addCommentToBlog } from "../controllers/blog.controller.js";
import { getMyBookings, updateBookingStatus } from "../controllers/booking.controller.js";
import { getMyOrders } from "../controllers/order.controller.js";
import { canChangeBookingStatus } from "../utils/booking-status.js";
import { createUnsubscribeToken, readUnsubscribeToken } from "../utils/newsletter-email.js";
import jwt from "jsonwebtoken";

const response = () => ({
  code: 200,
  body: null,
  status(code) { this.code = code; return this; },
  json(body) { this.body = body; return this; },
});
const id = "0123456789abcdef01234567";

test("public journal excludes drafts and unapproved comments", async (t) => {
  let filter;
  t.mock.method(Blog, "find", (query) => {
    filter = query;
    return { sort: () => ({ lean: async () => [{ title: "Coffee", comments: [
      { comment: "Legacy" }, { comment: "Approved", approved: true }, { comment: "Private", approved: false },
    ] }] }) };
  });
  const res = response();
  await getAllBlogs({}, res);
  assert.deepEqual(filter, { status: { $ne: "draft" } });
  assert.deepEqual(res.body[0].comments.map(c => c.comment), ["Legacy", "Approved"]);
  const missing = response();
  await getBlogById({ params: { id: "invalid" } }, missing);
  assert.equal(missing.code, 404);
});

test("new comments await moderation", async (t) => {
  const blog = { comments: [], save: async () => {} };
  t.mock.method(Blog, "findOne", async () => blog);
  const res = response();
  await addCommentToBlog({ params: { id }, body: { comment: "Nice coffee" } }, res);
  assert.equal(res.code, 201);
  assert.equal(blog.comments[0].approved, false);
  assert.equal(res.body.comments, undefined);
});

test("booking status changes enforce allowed transitions", async (t) => {
  let filter;
  t.mock.method(Booking, "findOneAndUpdate", async (query) => { filter = query; return { status: "confirmed" }; });
  const res = response();
  await updateBookingStatus({ params: { id }, body: { status: "confirmed" } }, res);
  assert.deepEqual(filter.status.$in, ["pending", null]);
  assert.equal(res.body.status, "confirmed");
  const invalid = response();
  await updateBookingStatus({ params: { id }, body: { status: "unknown" } }, invalid);
  assert.equal(invalid.code, 400);
});

test("customer activity is scoped to the authenticated user ID", async (t) => {
  let bookingFilter, orderFilter;
  t.mock.method(Booking, "find", (query) => {
    bookingFilter = query;
    return { sort: () => ({ limit: () => ({ lean: async () => [] }) }) };
  });
  t.mock.method(Order, "find", (query) => {
    orderFilter = query;
    return { sort: () => ({ limit: () => ({ select: () => ({ lean: async () => [] }) }) }) };
  });
  await getMyBookings({ user: { _id: id } }, response());
  await getMyOrders({ user: { _id: id } }, response());
  assert.deepEqual(bookingFilter, { userId: id });
  assert.deepEqual(orderFilter, { userId: id });
});

test("booking transitions cannot reopen completed reservations", () => {
  assert.equal(canChangeBookingStatus(undefined, "confirmed"), true);
  assert.equal(canChangeBookingStatus("confirmed", "completed"), true);
  assert.equal(canChangeBookingStatus("completed", "pending"), false);
});

test("unsubscribe tokens require the correct purpose and cannot serve as login tokens", () => {
  process.env.JWT_SECRET = "test-only-newsletter-secret";
  const token = createUnsubscribeToken(id);
  assert.equal(readUnsubscribeToken(token), id);
  assert.equal(jwt.verify(token, process.env.JWT_SECRET).id, undefined);
  assert.throws(() => readUnsubscribeToken(jwt.sign({ id }, process.env.JWT_SECRET)));
});
