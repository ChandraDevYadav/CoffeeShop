import express from "express";
import { rateLimit } from "express-rate-limit";
import { protect, authorizeRoles, optionalAuth } from "../middleware/auth.middleware.js";
import { createOrder, listOrders, updateOrderStatus, getMyOrders, collectCash } from "../controllers/order.controller.js";
import { verifyStaffGateway } from "../controllers/gateway.controller.js";

const router = express.Router();
router.post("/", rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: "draft-7",
  legacyHeaders: false, message: { message: "Too many order requests. Please try later." } }), optionalAuth, createOrder);
router.get("/mine", protect, getMyOrders);
router.use(protect, authorizeRoles("admin", "partner"));
router.get("/", listOrders);
router.patch("/:id/status", updateOrderStatus);
router.patch("/:id/collect-cash", collectCash);
router.post("/:id/verify-payment", verifyStaffGateway);
export default router;
