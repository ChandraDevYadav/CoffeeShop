import express from "express";
import { createImageUpload, verifyImages } from "../middleware/upload.middleware.js";
import { protect, authorizeRoles } from "../middleware/auth.middleware.js";
import { rateLimit } from "express-rate-limit";
import {
  createBlog,
  getAllBlogs,
  getBlogById,
  deleteBlog,
  addCommentToBlog,
} from "../controllers/blog.controller.js";

const router = express.Router();

const upload = createImageUpload("uploads/blog");
const staff = [protect, authorizeRoles("admin", "partner")];

// Create blog with images
router.post(
  "/",
  ...staff,
  upload.fields([
    { name: "image", maxCount: 5 }, // Allow multiple images
    { name: "userImage", maxCount: 1 },
  ]),
  verifyImages,
  createBlog
);

router.get("/", getAllBlogs);
router.get("/:id", getBlogById);
router.delete("/:id", ...staff, deleteBlog);
router.post("/:id/comments", rateLimit({ windowMs: 15 * 60 * 1000, limit: 20,
  standardHeaders: "draft-7", legacyHeaders: false, message: { message: "Too many comments. Try again later." } }), addCommentToBlog);

export default router;
