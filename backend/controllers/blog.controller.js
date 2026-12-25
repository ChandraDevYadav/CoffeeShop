import Blog from "../models/blog.model.js";
import { blogRatingSummary } from "../utils/review-summary.js";

const publicBlog = (blog) => {
  const value = typeof blog.toObject === "function" ? blog.toObject() : blog;
  const comments = (value.comments || []).filter((comment) => comment.approved !== false);
  return { ...value, comments, ratingSummary: blogRatingSummary(comments) };
};

// Create Blog
export const createBlog = async (req, res) => {
  try {
    const { title, description, rating, author, category, tags, status } = req.body;

    const newBlog = new Blog({
      title,
      description,
      image: (req.files?.image || []).map((file) => file.filename),
      userImage: req.files?.userImage?.[0]?.filename,
      rating,
      author,
      category,
      status: status === "draft" ? "draft" : "published",
      tags: tags ? tags.split(",") : [],
    });

    const savedBlog = await newBlog.save();
    res.status(201).json(savedBlog);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get All Blogs
export const getAllBlogs = async (req, res) => {
  try {
    const blogs = await Blog.find({ status: { $ne: "draft" } }).sort({ createdAt: -1 }).lean();
    res.json(blogs.map(publicBlog));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get Single Blog
export const getBlogById = async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(404).json({ message: "Blog not found" });
    const blog = await Blog.findOne({ _id: req.params.id, status: { $ne: "draft" } }).lean();
    if (!blog) return res.status(404).json({ message: "Blog not found" });
    res.json(publicBlog(blog));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Delete Blog
export const deleteBlog = async (req, res) => {
  try {
    await Blog.findByIdAndDelete(req.params.id);
    res.json({ message: "Blog deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const addCommentToBlog = async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(404).json({ message: "Blog not found" });
    const blog = await Blog.findOne({ _id: req.params.id, status: { $ne: "draft" } });
    if (!blog) return res.status(404).json({ message: "Blog not found" });

    const { user, comment, rating } = req.body || {};
    if (typeof comment !== "string" || !comment.trim() || comment.length > 5000 ||
        (user !== undefined && (typeof user !== "string" || user.length > 120)) ||
        (rating !== undefined && (!Number.isInteger(rating) || rating < 1 || rating > 5))) {
      return res.status(400).json({ message: "Invalid comment." });
    }
    blog.comments.push({ user: user?.trim() || "Anonymous", comment: comment.trim(), rating, approved: false });
    await blog.save();

    res.status(201).json({ message: "Comment submitted for moderation." });
  } catch (err) {
    console.error("Error adding comment:", err);
    res.status(500).json({ message: "Server error" });
  }
};
