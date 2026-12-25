import mongoose from "mongoose";

const schema = new mongoose.Schema({
  coffeeId: { type: mongoose.Schema.Types.ObjectId, ref: "Coffee", required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
  comment: { type: String, required: true, trim: true, maxlength: 2000 },
}, { timestamps: true });
schema.index({ coffeeId: 1, userId: 1 }, { unique: true, partialFilterExpression: { userId: { $type: "objectId" } } });
export default mongoose.model("Review", schema);
