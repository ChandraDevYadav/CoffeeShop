import express from "express";
import {
  createCoffee,
  getCoffees,
  getCoffeeById,
  updateCoffee,
  deleteCoffee,
} from "../controllers/coffee.controller.js";
import upload, { verifyImages } from "../middleware/upload.middleware.js";
import { protect, authorizeRoles } from "../middleware/auth.middleware.js";

const router = express.Router();

// routes/coffee.routes.js
const staff = [protect, authorizeRoles("admin", "partner")];
router.post("/", ...staff, upload.array("images", 5), verifyImages, createCoffee);
router.get("/", getCoffees); // GET /api/coffees
router.get("/:id", getCoffeeById); // GET /api/coffees/:id
router.put("/:id", ...staff, upload.array("images", 5), verifyImages, updateCoffee);
router.delete("/:id", ...staff, deleteCoffee);

export default router;
