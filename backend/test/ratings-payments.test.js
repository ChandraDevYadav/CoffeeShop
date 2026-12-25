import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import express from "express";
import Review from "../models/review.model.js";
import Blog from "../models/blog.model.js";
import { Coffee } from "../models/coffee.model.js";
import reviewRoutes from "../routes/review.routes.js";
import { blogRatingSummary, reviewSummaries } from "../utils/review-summary.js";
import { addCommentToBlog } from "../controllers/blog.controller.js";
import { createOrder, updateOrderStatus, collectCash } from "../controllers/order.controller.js";
import Order from "../models/order.model.js";

const id = "0123456789abcdef01234567";
const response = () => ({ code: 200, body: null, status(code) { this.code = code; return this; },
  json(body) { this.body = body; return this; } });

test("coffee reviews validate stars and comments and save a rating", async t => {
  const app = express(); app.use(express.json()); app.use("/reviews", reviewRoutes);
  const server = app.listen(0, "127.0.0.1"); await once(server, "listening");
  t.after(() => new Promise(resolve => server.close(resolve)));
  t.mock.method(Coffee, "exists", async () => ({ _id: id }));
  let saved;
  t.mock.method(Review, "create", async fields => { saved = fields; return { _id: id }; });
  const post = body => fetch("http://127.0.0.1:" + server.address().port + "/reviews/coffee/" + id, {
    method: "POST", headers: { "content-type": "application/json", connection: "close" }, body: JSON.stringify(body),
  });
  assert.equal((await post({ name: "Guest", rating: 6, comment: "Nice" })).status, 400);
  assert.equal((await post({ name: "Guest", rating: 5, comment: " " })).status, 400);
  assert.equal((await post({ name: "Guest", rating: 5, comment: " Nice " })).status, 201);
  assert.equal(saved.rating, 5); assert.equal(saved.comment, "Nice");
});

test("rating summaries calculate averages and exclude unapproved blog comments", async t => {
  t.mock.method(Review, "aggregate", async () => [
    { _id: { coffee: id, rating: 5 }, count: 2 }, { _id: { coffee: id, rating: 2 }, count: 1 },
  ]);
  const summary = (await reviewSummaries([id])).get(id);
  assert.equal(summary.average, 4); assert.equal(summary.count, 3);
  assert.deepEqual(summary.distribution, [0, 1, 0, 0, 2]);
  assert.deepEqual(blogRatingSummary([{ rating: 5, approved: true }, { rating: 1, approved: false }, {}]),
    { average: 5, count: 1, distribution: [0, 0, 0, 0, 1] });
});

test("rated blog comments await moderation", async t => {
  const blog = { comments: [], save: async () => {} };
  t.mock.method(Blog, "findOne", async () => blog);
  const res = response();
  await addCommentToBlog({ params: { id }, body: { comment: "Great", rating: 4 } }, res);
  assert.equal(res.code, 201); assert.equal(blog.comments[0].rating, 4);
  assert.equal(blog.comments[0].approved, false);
});

test("cash on delivery requires address and records cash method", async t => {
  t.mock.method(Order, "findOne", async () => null);
  t.mock.method(Coffee, "find", async () => [{ _id: id, name: "Latte", newPrice: 100 }]);
  let saved;
  t.mock.method(Order, "create", async fields => { saved = fields; return { _id: id, ...fields }; });
  const body = { requestId: "12345678-1234-4234-8234-123456789abc", customerName: "Guest",
    email: "guest@example.com", fulfillment: "delivery", paymentMethod: "cash_on_delivery",
    items: [{ coffeeId: id, quantity: 1, unitPrice: 100 }] };
  const invalid = response(); await createOrder({ body }, invalid); assert.equal(invalid.code, 400);
  body.deliveryAddress = { line1: "Street 1", city: "Kathmandu", postalCode: "44600", country: "np", phone: "9800000000" };
  const valid = response(); await createOrder({ body }, valid);
  assert.equal(valid.code, 201); assert.equal(saved.payment.method, "cash_on_delivery");
  assert.equal(saved.deliveryAddress.country, "NP");
});

test("cash collection cannot mark gateway payments paid", async t => {
  let filter;
  t.mock.method(Order, "findOneAndUpdate", async query => { filter = query; return null; });
  const res = response(); await collectCash({ params: { id } }, res);
  assert.equal(res.code, 409);
  assert.deepEqual(filter["payment.method"].$in, ["cash_on_delivery", "cash_on_pickup"]);
  const completed = response(); await updateOrderStatus({ params: { id }, body: { status: "completed" } }, completed);
  assert.equal(completed.code, 409); assert.ok(filter.$and);
});

test("delivery returns field errors and accepts cash orders without a postal code", async t => {
  t.mock.method(Order, "findOne", async () => null);
  t.mock.method(Coffee, "find", async () => [{ _id: id, name: "Latte", newPrice: 100 }]);
  let saved;
  t.mock.method(Order, "create", async fields => { saved = fields; return { _id: id, ...fields }; });
  const body = { requestId: "12345678-1234-4234-8234-123456789abc", customerName: "Guest",
    email: "guest@example.com", fulfillment: "delivery", paymentMethod: "cash_on_delivery",
    items: [{ coffeeId: id, quantity: 1, unitPrice: 100 }],
    deliveryAddress: { line1: "  Street 1 ", city: "Kathmandu", country: "Nepal", phone: "9800000000" } };
  const invalid = response(); await createOrder({ body }, invalid);
  assert.equal(invalid.code, 400); assert.ok(invalid.body.fields.country);
  body.deliveryAddress.country = "np";
  const valid = response(); await createOrder({ body }, valid);
  assert.equal(valid.code, 201); assert.equal(saved.payment.status, "unpaid");
  assert.equal(saved.deliveryAddress.line1, "Street 1"); assert.equal(saved.deliveryAddress.postalCode, "");
  body.fulfillment = "pickup";
  const mismatch = response(); await createOrder({ body }, mismatch);
  assert.equal(mismatch.code, 400); assert.match(mismatch.body.message, /matching/);
});

test("staff can record cash and complete a delivered order", async t => {
  const calls = [];
  t.mock.method(Order, "findOneAndUpdate", async (filter, update) => {
    calls.push({ filter, update }); return { _id: id };
  });
  const cash = response(); await collectCash({ params: { id } }, cash);
  assert.equal(cash.code, 200); assert.equal(calls[0].update.$set["payment.status"], "paid");
  const completed = response(); await updateOrderStatus({ params: { id }, body: { status: "completed" } }, completed);
  assert.equal(completed.code, 200); assert.equal(calls[1].filter.$and[1].$or[0]["payment.status"], "paid");
});
