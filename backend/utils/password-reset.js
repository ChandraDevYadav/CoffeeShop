import { createHash, randomBytes } from "node:crypto";

export const hashResetToken = (token) =>
  createHash("sha256").update(token).digest("hex");

export const createResetToken = () => {
  const token = randomBytes(32).toString("hex");
  return { token, hash: hashResetToken(token) };
};

export const validNewPassword = (password) =>
  typeof password === "string" && password.length >= 12 &&
  Buffer.byteLength(password, "utf8") <= 72;
