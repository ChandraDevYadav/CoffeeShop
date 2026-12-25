import express from "express";
import { protect, authorizeRoles } from "../middleware/auth.middleware.js";
import { customerOverview, changeFavorite, readNotifications } from "../controllers/customer.controller.js";
import { listInventory, setInventory } from "../controllers/inventory.controller.js";

const router = express.Router();
router.use(protect);
router.get("/overview", customerOverview);
router.put("/favorites/:id", changeFavorite);
router.delete("/favorites/:id", changeFavorite);
router.patch("/notifications/read", readNotifications);
router.get("/inventory", authorizeRoles("admin", "partner"), listInventory);
router.patch("/inventory/:id", authorizeRoles("admin", "partner"), setInventory);
export default router;
