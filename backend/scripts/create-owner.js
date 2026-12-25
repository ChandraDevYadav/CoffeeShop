import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/user.model.js";

dotenv.config();

const createOwner = async () => {
  const name = process.env.OWNER_NAME?.trim();
  const email = process.env.OWNER_EMAIL?.trim().toLowerCase();
  const password = process.env.OWNER_PASSWORD;

  if (!name || !email || !password || password.length < 12) {
    throw new Error(
      "Set OWNER_NAME, OWNER_EMAIL, and an OWNER_PASSWORD of at least 12 characters"
    );
  }

  await connectDB();

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new Error("An account with OWNER_EMAIL already exists");
  }

  await User.create({ name, email, password, role: "admin" });
  console.log(`Owner account created for ${email}`);
};

createOwner()
  .catch((error) => {
    console.error(`Unable to create owner account: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
