import express from "express";
import { rateLimit } from "express-rate-limit";
import Review from "../models/review.model.js";
import { Coffee } from "../models/coffee.model.js";
import { optionalAuth, protect, authorizeRoles } from "../middleware/auth.middleware.js";
import { reviewSummaries, emptySummary } from "../utils/review-summary.js";

const router = express.Router();
const idValid = id => typeof id === "string" && /^[a-f\d]{24}$/i.test(id);
const limit = rateLimit({ windowMs: 15 * 60000, limit: 20, standardHeaders: "draft-7", legacyHeaders: false });
router.get("/coffee/:id", async (req, res) => {
  if (!idValid(req.params.id)) return res.status(400).json({ message: "Invalid coffee." });
  try {
    const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
    const id = new (await import("mongoose")).default.Types.ObjectId(req.params.id);
    const [reviews, summaries, total] = await Promise.all([
      Review.find({ coffeeId: id }).sort({ createdAt: -1 }).skip((page - 1) * 20).limit(20).select("-userId").lean(),
      reviewSummaries([id]), Review.countDocuments({ coffeeId: id }),
    ]);
    return res.json({ reviews, summary: summaries.get(String(id)) || emptySummary(), total, page });
  } catch { return res.status(500).json({ message: "Unable to load reviews." }); }
});
router.post("/coffee/:id", limit, optionalAuth, async (req, res) => {
  const { rating, comment, name } = req.body || {};
  if (!idValid(req.params.id) || !Number.isInteger(rating) || rating < 1 || rating > 5 ||
      typeof comment !== "string" || !comment.trim() || comment.length > 2000 ||
      (!req.user && (typeof name !== "string" || !name.trim() || name.length > 120))) {
    return res.status(400).json({ message: "Enter a name, a 1–5 star rating and a comment." });
  }
  try {
    if (!await Coffee.exists({ _id: req.params.id })) return res.status(404).json({ message: "Coffee not found." });
    const fields = { name: req.user?.name || name.trim(), rating, comment: comment.trim() };
    let review;
    if (req.user) {
      review = await Review.findOneAndUpdate({ coffeeId: req.params.id, userId: req.user._id },
        { $set: fields }, { upsert: true, new: true, runValidators: true });
    } else review = await Review.create({ coffeeId: req.params.id, ...fields });
    return res.status(201).json({ message: "Review saved.", id: review._id });
  } catch { return res.status(500).json({ message: "Unable to save review." }); }
});
router.get("/", protect, authorizeRoles("admin", "partner"), async (req, res) => {
  try {
    const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
    const [reviews, total] = await Promise.all([
      Review.find().sort({ createdAt: -1 }).skip((page - 1) * 25).limit(25).select("-userId")
        .populate("coffeeId", "name").lean(),
      Review.countDocuments(),
    ]);
    return res.json({ reviews, total, page });
  } catch { return res.status(500).json({ message: "Unable to load reviews." }); }
});
router.delete("/:id", protect, authorizeRoles("admin", "partner"), async (req, res) => {
  if (!idValid(req.params.id)) return res.status(400).json({ message: "Invalid review." });
  try {
    const review = await Review.findByIdAndDelete(req.params.id);
    return review ? res.json({ message: "Review deleted." }) : res.status(404).json({ message: "Review not found." });
  } catch { return res.status(500).json({ message: "Unable to delete review." }); }
});
export default router;
