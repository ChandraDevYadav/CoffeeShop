import mongoose from "mongoose";

const schema = new mongoose.Schema({
  _id: String,
  used: { type: Number, default: 0 },
  claims: [{ _id: false, bookingId: String, guests: Number }],
});
export default mongoose.model("BookingSlot", schema);
