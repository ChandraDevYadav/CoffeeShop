import { Coffee } from "../models/coffee.model.js";

export const listInventory = async (_req, res) => {
  try { return res.json(await Coffee.find().select("name stock available images").sort({ name: 1 }).lean()); }
  catch { return res.status(500).json({ message: "Unable to load inventory." }); }
};

export const setInventory = async (req, res) => {
  const { stock } = req.body || {};
  if (!/^[a-f\d]{24}$/i.test(req.params.id) || !(stock === null || Number.isSafeInteger(stock) && stock >= 0 && stock <= 1000000)) {
    return res.status(400).json({ message: "Stock must be a whole number from 0 to 1,000,000 or null for unlimited." });
  }
  try {
    const coffee = await Coffee.findByIdAndUpdate(req.params.id, { stock }, { new: true, runValidators: true });
    if (!coffee) return res.status(404).json({ message: "Coffee not found." });
    return res.json(coffee);
  } catch { return res.status(500).json({ message: "Unable to update stock." }); }
};

export const releaseInventory = async reservations => {
  for (const { coffeeId, quantity } of reservations || []) {
    await Coffee.updateOne({ _id: coffeeId, stock: { $type: "number" } }, { $inc: { stock: quantity } });
  }
};
