import express from "express";
import { rateLimit } from "express-rate-limit";
import upload, { verifyImages } from "../middleware/upload.middleware.js";
import {
  login,
  register,
  resetPassword,
  forgotPassword,
  getProfile,
  updateProfile,
} from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: "draft-7", legacyHeaders: false,
});
const recoveryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: "draft-7", legacyHeaders: false,
});

router.post("/register", authLimiter, upload.single("image"), verifyImages, register);
router.post("/login", authLimiter, login);
router.post("/forgot-password", recoveryLimiter, forgotPassword);
router.post("/reset-password", recoveryLimiter, resetPassword);
router.get("/me", protect, getProfile);
router.patch("/me", protect, upload.single("image"), verifyImages, updateProfile);

export default router;
