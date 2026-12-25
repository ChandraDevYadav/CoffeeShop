import "dotenv/config";
import mongoose from "mongoose";
import { createHash, randomBytes } from "node:crypto";
import { copyFile, mkdir } from "node:fs/promises";
import { constants } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Coffee } from "../models/coffee.model.js";
import Blog from "../models/blog.model.js";
import Review from "../models/review.model.js";
import User from "../models/user.model.js";
import Booking from "../models/booking.model.js";
import Message from "../models/message.model.js";
import Order from "../models/order.model.js";
import { catalogCurrency } from "../utils/stripe-payments.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const digest = key => createHash("sha256").update(`sip-coffee-demo-v1:${key}`).digest("hex");
const id = key => new mongoose.Types.ObjectId(digest(key).slice(0, 24));
const uuid = key => {
  const h = digest(key);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const apply = process.argv.includes("--apply");
const coffeesOnly = process.argv.includes("--coffees-only");
if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required");

const coffees = [
  ["Espresso", "co4.jpg", 120, ["Espresso", "Hot"], "A rich, concentrated shot with a smooth chocolate finish."],
  ["Cappuccino", "co2.jpg", 180, ["Cappuccino", "Hot"], "Espresso balanced with silky steamed milk and a thick foam cap."],
  ["Caffè Latte", "co3.jpg", 200, ["Latte", "Hot"], "A mellow espresso with velvety milk and delicate latte art."],
  ["Mocha", "co6.jpg", 240, ["Mocha", "Hot"], "Espresso, dark chocolate and steamed milk in a comforting cup."],
  ["Americano", "co1.jpg", 150, ["Americano", "Hot"], "Espresso lengthened with hot water for a clean, bold cup."],
  ["House Signature", "co5.jpg", 260, ["Signature"], "Our house espresso blend with a fragrant, lightly sweet finish."],
  ["Classic Flat White", "co7.jpg", 210, ["Flat White", "Hot"], "Double espresso with fine microfoam for a velvety texture."],
  ["Vanilla Latte", "crousel2.jpg", 230, ["Latte", "Hot"], "A creamy espresso latte with fragrant vanilla and steamed milk."],
  ["Caramel Latte", "crousel3.jpg", 250, ["Latte", "Hot"], "Smooth espresso and milk finished with a rich caramel drizzle."],
  ["Double Espresso", "inner_b3.jpg", 170, ["Espresso", "Hot"], "Two concentrated shots of espresso with a bold, lingering finish."],
  ["Morning Coffee Duo", "crousel1.jpg", 320, ["Signature", "Hot"], "Two house coffees served together, perfect for sharing."],
  ["House Blend Beans", "img1.jpg", 680, ["Whole beans", "Medium roast"], "A balanced whole-bean blend with notes of cocoa and toasted almond."],
  ["Breakfast Roast Beans", "img2.jpg", 720, ["Whole beans", "Light roast"], "A bright, gentle roast with citrus and caramel tasting notes."],
  ["Morning Filter Beans", "img3.jpg", 760, ["Whole beans", "Filter"], "A clean, aromatic filter blend with a delicate fruit finish."],
  ["Espresso Roast Beans", "img4.jpg", 820, ["Whole beans", "Dark roast"], "A full-bodied espresso roast with a deep chocolate aroma."],
  ["Mountain Reserve Beans", "img5.jpg", 890, ["Whole beans", "Single origin"], "A rich single-origin roast with rounded sweetness and a nutty finish."],
  ["Dark Café Beans", "img6.jpg", 780, ["Whole beans", "Dark roast"], "A bold dark roast with toasted notes, suitable for French press."],
  ["Daily Brew Beans", "img7.jpg", 640, ["Whole beans", "Medium roast"], "An approachable everyday blend with mellow chocolate notes."],
  ["Reserve Filter Beans", "img8.jpg", 920, ["Whole beans", "Filter"], "A fragrant reserve roast with a smooth, tea-like finish."],
];
// Filter fixtures cover every style, temperature and roast combination.
// Each variant has a stable name so rerunning the seed preserves existing records.
const styles = [
  ["Americano", "co1.jpg", 150, "Espresso and water with a clean, bold finish"],
  ["Cappuccino", "co2.jpg", 180, "Espresso with a generous layer of milk foam"],
  ["Espresso", "co4.jpg", 120, "A concentrated double shot of espresso"],
  ["Flat White", "co7.jpg", 210, "Double espresso and silky milk"],
  ["Latte", "co3.jpg", 200, "Espresso blended with smooth milk"],
  ["Mocha", "co6.jpg", 240, "Espresso with dark chocolate and milk"],
  ["Signature", "co5.jpg", 260, "Our house coffee recipe"],
];
const roasts = [
  ["Light roast", "bright citrus and floral notes", 0],
  ["Medium roast", "balanced caramel and nutty notes", 15],
  ["Dark roast", "deep cocoa and toasted notes", 25],
];
for (const [style, file, price, description] of styles) {
  for (const [roast, tasting, extra] of roasts) for (const temperature of ["Hot", "Iced"]) {
    coffees.push([`${roast} ${temperature} ${style}`, file, price + extra + (temperature === "Iced" ? 20 : 0),
      [style, temperature, roast, ...(style.length % 2 === 0 ? ["Single origin"] : [])],
      `${description}, served ${temperature === "Hot" ? "hot" : "over ice"} with ${tasting}.`]);
  }
}
for (const [name, file, price, tags, description] of [
  ["Light Roast Pour Over", "inner_b1.jpg", 190, ["Signature", "Hot", "Light roast", "Filter", "Single origin"], "A delicate hand-poured filter coffee with bright fruit notes."],
  ["Iced Filter House Brew", "crousel3.jpg", 220, ["Signature", "Iced", "Medium roast", "Filter"], "A chilled filter brew with a mellow caramel finish."],
  ["Dark Roast Batch Brew", "co1.jpg", 200, ["Signature", "Hot", "Dark roast", "Filter"], "A full-bodied batch brew with a toasted finish."],
  ["Single Origin Filter Beans", "img8.jpg", 850, ["Whole beans", "Light roast", "Single origin", "Filter"], "Whole beans with a light floral aroma for filter brewing."],
  ["Dark Roast Filter Beans", "img6.jpg", 800, ["Whole beans", "Dark roast", "Filter"], "A rich whole-bean roast for a bold filter cup."],
]) coffees.push([name, file, price, tags, description]);
const stories = [
  { title: "The art of a perfect espresso", files: ["inner_b3.jpg", "co4.jpg", "co2.jpg"], author: "Maya Bennett", category: "Brewing", tags: ["espresso", "brewing"], description: "A great espresso starts with fresh beans, a consistent grind and a balanced extraction. Explore how our baristas dial in each morning and look for a sweet, rounded finish in every cup." },
  { title: "A guide to slow coffee mornings", files: ["inner_b1.jpg", "crousel2.jpg", "co3.jpg"], author: "Eli Brooks", category: "Coffee culture", tags: ["morning", "ritual"], description: "Take a moment to enjoy the ritual of brewing. From warming your cup to pouring slowly, small steps make a relaxed morning coffee feel special." },
  { title: "Inside the café: stories from our table", files: ["inner_b2.jpg", "crousel1.jpg", "crousel3.jpg"], author: "Nora Lane", category: "Café news", tags: ["community", "café"], description: "Our café is a place for catching up, working quietly or trying a new favorite. Meet the people and daily rituals that make the space feel like home." },
];
const assets = new Set(coffees.map(row => row[1]));
const blogAssets = new Set([...stories.flatMap(story => story.files), "team02.jpg", "team01.jpg", "team04.jpg"]);
const assetName = file => `seed-${file}`;
if (!apply) {
  console.log(`Dry run: ${coffees.length} coffees, ${stories.length} blogs, sample reviews, customer, booking, message and orders. Run with --apply to insert.`);
} else {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  const counts = {};
  const insert = async (Model, key, data) => {
    const result = await Model.updateOne({ _id: id(key) }, { $setOnInsert: data },
      { upsert: true, runValidators: true, timestamps: false, setDefaultsOnInsert: true });
    counts[Model.modelName] = (counts[Model.modelName] || 0) + result.upsertedCount;
  };
  try {
    for (const [folder, files] of (coffeesOnly ? [["", assets]] : [["", assets], ["blog", blogAssets]])) {
      const dest = path.join(root, "backend/uploads", folder);
      await mkdir(dest, { recursive: true });
      for (const file of files) {
        await copyFile(path.join(root, "coffee-app/public", file), path.join(dest, assetName(file)), constants.COPYFILE_EXCL)
          .catch(error => { if (error.code !== "EEXIST") throw error; });
      }
    }
    for (const [name, file, price, types, description] of coffees) {
      await insert(Coffee, `coffee:${name}`, { name, images: [assetName(file)], description,
        oldPrice: price + 30, newPrice: price, types, available: true });
    }
    if (!coffeesOnly) for (const [index, story] of stories.entries()) {
      const { files, ...data } = story;
      await insert(Blog, `blog:${index}`, { ...data, image: files.map(assetName),
        userImage: assetName(["team02.jpg", "team01.jpg", "team04.jpg"][index]), status: "published",
        date: new Date(Date.now() - (index + 1) * 86400000),
        comments: [{ user: "Sam Taylor", comment: "A lovely read and a helpful guide.", rating: 5, approved: true }] });
    }
    for (const [name] of coffees) {
      const rating = 3 + parseInt(digest(name).slice(0, 2), 16) % 3;
      for (const [index, review] of [["Sam Taylor", "Smooth and well balanced.", rating], ["Alex Morgan", "A great café favorite.", Math.min(5, rating + 1)]].entries()) {
        await insert(Review, `review:${name}:${index}`, { coffeeId: id(`coffee:${name}`),
          name: review[0], comment: review[1], rating: review[2] });
      }
    }
    if (!coffeesOnly) {
    const email = "demo.customer@sipcoffee.example";
    let customer = await User.findOne({ email });
    if (!customer) {
      const password = randomBytes(18).toString("base64url");
      customer = await User.create({ _id: id("customer"), name: "Demo Customer", email, password, role: "user" });
      counts.User = 1;
      console.log(`Demo customer created: ${email} | password: ${password}`);
    }
    await insert(Booking, "booking", { name: "Demo Customer", email, phone: "9800000000",
      date: new Date(Date.now() - 7 * 86400000), guests: 2, status: "completed", userId: customer._id });
    await insert(Message, "message", { name: "Demo Customer", email, phone: "9800000000",
      subject: "Café opening hours", message: "Could you share your weekday opening hours?" });
    for (const [index, status] of ["pending", "completed"].entries()) {
      const [name, , price] = coffees[index];
      await insert(Order, `order:${index}`, { requestId: uuid(`order:${index}`), userId: customer._id,
        customerName: "Demo Customer", email, items: [{ coffeeId: id(`coffee:${name}`), name, unitPrice: price, quantity: 1 }],
        total: price, fulfillment: "delivery", deliveryAddress: { line1: "Sample Street 1", city: "Kathmandu", country: "NP", phone: "9800000000" },
        payment: { method: "cash_on_delivery", status: status === "completed" ? "paid" : "unpaid", currency: catalogCurrency() }, status });
    }
    }
    console.log("Inserted records:", JSON.stringify(counts));
  } finally { await mongoose.disconnect(); }
}
