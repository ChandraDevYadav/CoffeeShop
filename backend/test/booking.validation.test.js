import assert from "node:assert/strict";
import test from "node:test";
import { validateBookingInput } from "../utils/booking.validation.js";

test("valid booking input is normalized and only booking fields are returned", () => {
  const result = validateBookingInput({
    name: "  Sam  ",
    email: " SAM@EXAMPLE.COM ",
    phone: " 555-0100 ",
    date: "2099-06-15T10:00:00.000Z",
    guests: "2",
    role: "admin",
  });

  assert.equal(result.error, undefined);
  assert.deepEqual(result.value, {
    name: "Sam",
    email: "sam@example.com",
    phone: "555-0100",
    date: new Date("2099-06-15T10:00:00.000Z"),
    guests: 2,
  });
});

test("booking input rejects invalid email, past dates, and non-whole guest counts", () => {
  const baseBooking = {
    name: "Sam",
    email: "sam@example.com",
    phone: "555-0100",
    date: "2099-06-15T10:00:00.000Z",
    guests: 2,
  };

  assert.match(
    validateBookingInput({ ...baseBooking, email: "not-an-email" }).error,
    /valid email/
  );
  assert.match(
    validateBookingInput({ ...baseBooking, date: "2000-01-01T10:00:00.000Z" })
      .error,
    /future/
  );
  assert.match(
    validateBookingInput({ ...baseBooking, guests: 1.5 }).error,
    /whole number/
  );
});
