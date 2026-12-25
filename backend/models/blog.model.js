import mongoose from "mongoose";

const commentSchema = new mongoose.Schema({
  user: String,
  comment: String,
  date: { type: Date, default: Date.now },
  approved: { type: Boolean, default: true },
  rating: { type: Number, min: 1, max: 5, validate: Number.isInteger },
});

const blogSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    image: [{ type: String, required: true }], // Now an array
    imageCaptions: [{ _id: false, image: { type: String, required: true }, caption: { type: String, maxlength: 300 } }],
    userImage: { type: String, required: true },
    status: { type: String, enum: ["draft", "published"], default: "published" },
    date: { type: Date, default: Date.now },
    rating: { type: Number, default: 0 },
    author: { type: String, required: true },
    category: { type: String },
    tags: [String],
    comments: [commentSchema],
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("Blog", blogSchema);
