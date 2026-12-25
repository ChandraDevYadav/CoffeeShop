import express from "express";
import {
  createBooking,
  getBookings,
  updateBooking,
  deleteBooking,
  updateBookingStatus,
  getMyBookings,
  getBookingAvailability,
} from "../controllers/booking.controller.js";
import { authorizeRoles, protect, optionalAuth } from "../middleware/auth.middleware.js";
import { rateLimit } from "express-rate-limit";

const router = express.Router();

router.get("/bookings/availability", getBookingAvailability);
router.post("/bookings", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30,
  standardHeaders: "draft-7", legacyHeaders: false }), optionalAuth, createBooking);
router.get("/bookings/mine", protect, getMyBookings);
router.get("/bookings", protect, authorizeRoles("admin", "partner"), getBookings);
router.patch("/bookings/:id/status", protect, authorizeRoles("admin", "partner"), updateBookingStatus);
router.put(
  "/bookings/:id",
  protect,
  authorizeRoles("admin", "partner"),
  updateBooking
);
router.delete(
  "/bookings/:id",
  protect,
  authorizeRoles("admin", "partner"),
  deleteBooking
);

export default router;
