import assert from "node:assert/strict";
import test from "node:test";
import { collections, makeForm, formPayload } from "../src/pages/Management/fields.js";

test("new stories start as drafts and existing stories retain publication status", () => {
  const fields = collections.blogs.fields;
  assert.equal(makeForm(fields).status, "draft");
  assert.equal(makeForm(fields, { _id: "legacy" }).status, "published");
  assert.equal(makeForm(fields, { _id: "story", status: "draft" }).status, "draft");
});

test("booking forms preserve status and convert guest counts", () => {
  const fields = collections.bookings.fields;
  const form = makeForm(fields, { name: "Guest", email: "guest@example.com", phone: "123",
    date: "2099-06-15T10:00:00.000Z", guests: 3, status: "confirmed" });
  const payload = formPayload(fields, form, true);
  assert.equal(payload.status, "confirmed");
  assert.equal(payload.guests, 3);
});

test("editing a user never sends an empty password", () => {
  const fields = collections.users.fields;
  const payload = formPayload(fields, makeForm(fields, { name: "Test", email: "test@example.com", role: "user" }), true);
  assert.equal(Object.hasOwn(payload, "password"), false);
});

test("captions are retained only for images still attached to the story", () => {
  const fields = collections.blogs.fields;
  const form = makeForm(fields, { image: ["first.jpg"], imageCaptions: [
    { image: "first.jpg", caption: "Coffee" }, { image: "removed.jpg", caption: "Old" },
  ] });
  assert.deepEqual(formPayload(fields, form, true).imageCaptions, [{ image: "first.jpg", caption: "Coffee" }]);
});
