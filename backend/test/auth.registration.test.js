import assert from "node:assert/strict";
import test from "node:test";
import { register } from "../controllers/auth.controller.js";
import User from "../models/user.model.js";

process.env.JWT_SECRET = "registration-tests-secret";

test("public registration always assigns the customer role", async (t) => {
  let createdUser;
  t.mock.method(User, "findOne", async () => null);
  t.mock.method(User, "create", async (user) => {
    createdUser = user;
    return { _id: "new-user", ...user };
  });

  const response = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  await register(
    {
      body: {
        name: "Test User",
        email: "test@example.com",
        password: "not-a-real-password",
        role: "admin",
      },
    },
    response
  );

  assert.equal(response.statusCode, 201);
  assert.equal(createdUser.role, "user");
  assert.equal(response.body.role, "user");
});
