import express from "express";
import { getDashboardSummary, getDashboardInsights } from "../controllers/dashboard.controller.js";
import { authorizeRoles, protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.get("/summary", protect, authorizeRoles("admin", "partner"), getDashboardSummary);
router.get("/insights", protect, authorizeRoles("admin", "partner"), getDashboardInsights);

export default router;
