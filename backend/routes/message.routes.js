import express from "express";
import { sendMessage, getMessages } from "../controllers/message.controller.js";
import { authorizeRoles, protect } from "../middleware/auth.middleware.js";
import { rateLimit } from "express-rate-limit";

const router = express.Router();

router.post("/send", rateLimit({ windowMs: 15 * 60 * 1000, limit: 20,
  standardHeaders: "draft-7", legacyHeaders: false, message: { error: "Too many messages. Please try again later." } }), sendMessage);
router.get("/", protect, authorizeRoles("admin", "partner"), getMessages);

export default router;
