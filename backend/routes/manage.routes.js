import express from "express";
import { authorizeRoles, protect } from "../middleware/auth.middleware.js";
import upload, { createImageUpload, verifyImages } from "../middleware/upload.middleware.js";
import { listRecords, getRecord, createRecord, updateRecord, deleteRecord } from "../controllers/manage.controller.js";

const router = express.Router();
const blogUpload = createImageUpload("uploads/blog");

router.use(protect, authorizeRoles("admin", "partner"));
router.post("/:collection/image", (req, res, next) => {
  const { collection } = req.params;
  if (!["blogs", "coffees", "users"].includes(collection)) {
    return res.status(404).json({ message: "Unknown image collection" });
  }
  if (collection === "users" && req.user.role !== "admin") {
    return res.status(403).json({ message: "Only administrators can manage users" });
  }
  return (collection === "blogs" ? blogUpload : upload).single("image")(req, res, next);
}, verifyImages, (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Select an image" });
  return res.status(201).json({ filename: req.file.filename });
});

router.get("/:collection", listRecords);
router.post("/:collection", createRecord);
router.get("/:collection/:id", getRecord);
router.put("/:collection/:id", updateRecord);
router.delete("/:collection/:id", deleteRecord);

export default router;
