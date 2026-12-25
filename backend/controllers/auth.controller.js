import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import { createResetToken, hashResetToken, validNewPassword } from "../utils/password-reset.js";
import { resetEmailConfigured, sendResetEmail } from "../utils/reset-email.js";

const generateToken = (user) =>
  jwt.sign({ id: user._id, ver: user.tokenVersion ?? 0 }, process.env.JWT_SECRET,
    { expiresIn: "1h", algorithm: "HS256" });

const normalizeEmail = (email) => typeof email === "string" ? email.trim().toLowerCase() : "";
const validEmail = (email) => email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const profile = (user) => ({ _id: user._id, name: user.name, email: user.email, role: user.role, image: user.image });
export const getProfile = (req, res) => res.json(profile(req.user));
export const updateProfile = async (req, res) => {
  const { name } = req.body || {};
  if (typeof name !== "string" || !name.trim() || name.length > 120) {
    if (req.file) await import("node:fs/promises").then(({ unlink }) => unlink(req.file.path)).catch(() => {});
    return res.status(400).json({ message: "Enter a valid name." });
  }
  try {
    const user = await User.findByIdAndUpdate(req.user._id,
      { name: name.trim(), ...(req.file ? { image: req.file.filename } : {}) }, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ message: "Account not found." });
    return res.json(profile(user));
  } catch { return res.status(500).json({ message: "Unable to update profile." }); }
};

export const register = async (req, res) => {
  const { name, password } = req.body || {};
  const email = normalizeEmail(req.body?.email);
  if (typeof name !== "string" || !name.trim() || name.length > 120 ||
      !validEmail(email) || !validNewPassword(password)) {
    return res.status(400).json({ message: "Provide a name, valid email, and a password of at least 12 characters and at most 72 bytes" });
  }
  try {
    if (await User.findOne({ email })) return res.status(409).json({ message: "Email already exists" });
    const user = await User.create({ name: name.trim(), email, password, image: req.file?.filename, role: "user" });
    return res.status(201).json({
      _id: user._id, name: user.name, email: user.email, role: user.role,
      image: user.image, token: generateToken(user),
    });
  } catch (error) {
    return res.status(error.code === 11000 ? 409 : 500).json({ message: "Unable to register account" });
  }
};

export const login = async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = req.body?.password;
  if (!validEmail(email) || typeof password !== "string" || !password || Buffer.byteLength(password) > 72) {
    return res.status(401).json({ message: "Invalid credentials" });
  }
  try {
    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    return res.json({
      _id: user._id, name: user.name, email: user.email, role: user.role,
      image: user.image, token: generateToken(user),
    });
  } catch {
    return res.status(500).json({ message: "Unable to log in" });
  }
};

export const forgotPassword = async (req, res) => {
  if (!resetEmailConfigured()) {
    return res.status(503).json({ message: "Password recovery is temporarily unavailable" });
  }
  const email = normalizeEmail(req.body?.email);
  if (!validEmail(email)) return res.status(400).json({ message: "Enter a valid email" });
  const message = "If an account exists, a reset link will be sent.";
  try {
    const { token, hash } = createResetToken();
    const user = await User.findOneAndUpdate(
      { email },
      { resetTokenHash: hash, resetTokenExpires: new Date(Date.now() + 30 * 60 * 1000) }
    );
    if (user) await sendResetEmail(email, token);
  } catch {
    console.error("Password recovery request could not be completed");
  }
  return res.json({ message });
};

export const resetPassword = async (req, res) => {
  const { token, newPassword } = req.body || {};
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token) || !validNewPassword(newPassword)) {
    return res.status(400).json({ message: "Invalid reset link or password. Use at least 12 characters and at most 72 bytes." });
  }
  try {
    const password = await bcrypt.hash(newPassword, 12);
    const user = await User.findOneAndUpdate(
      { resetTokenHash: hashResetToken(token), resetTokenExpires: { $gt: new Date() } },
      { $set: { password }, $unset: { resetTokenHash: 1, resetTokenExpires: 1 }, $inc: { tokenVersion: 1 } }
    );
    if (!user) return res.status(400).json({ message: "Reset link is invalid or expired" });
    return res.json({ message: "Password reset successfully" });
  } catch {
    return res.status(500).json({ message: "Unable to reset password" });
  }
};
