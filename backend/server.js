import express from "express";
import morgan from "morgan";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import multer from "multer";
import dotenv from "dotenv";
import path from "path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import connectDB from "./config/db.js"; // DB connection setup
import authRoutes from "./routes/auth.routes.js"; // Authentication routes
import coffeeRoutes from "./routes/coffee.routes.js"; // Coffee routes
import bookingRoutes from "./routes/booking.routes.js";
import blogRoutes from "./routes/blog.routes.js";
import messageRoutes from "./routes/message.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import manageRoutes from "./routes/manage.routes.js";
import newsletterRoutes from "./routes/newsletter.routes.js";
import orderRoutes from "./routes/order.routes.js";
import paymentRoutes, { stripeWebhook } from "./routes/payment.routes.js";
import { bookingRules } from "./utils/booking-rules.js";
import { validateNotificationConfig, startNotificationWorker } from "./utils/notifications.js";
import Booking from "./models/booking.model.js";
import Order from "./models/order.model.js";
import { cloudStorageEnabled, validateStorageConfig, validImageKey, s3Request } from "./utils/s3-images.js";
import { validatePaymentConfig } from "./utils/stripe-payments.js";
import { validateGatewayConfig } from "./utils/local-gateways.js";
import { validateMarketingConfig, startMarketingSync } from "./utils/marketing.js";
import Subscriber from "./models/subscriber.model.js";
import reviewRoutes from "./routes/review.routes.js";
import customerRoutes from "./routes/customer.routes.js";

dotenv.config(); // Load environment variables

const app = express();
if (process.env.TRUST_PROXY_HOPS) {
  const hops = Number(process.env.TRUST_PROXY_HOPS);
  if (!Number.isInteger(hops) || hops < 1) throw new Error("Invalid TRUST_PROXY_HOPS");
  app.set("trust proxy", hops);
}
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "http://localhost:5173")
  .split(",").map((origin) => origin.trim()).filter(Boolean);

// Middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin)) }));
app.post("/api/payments/webhook", express.raw({ type: "application/json", limit: "1mb" }), stripeWebhook);
app.use(express.json({ limit: "100kb" }));
app.use("/api", rateLimit({
  windowMs: 60 * 1000, limit: 300, standardHeaders: "draft-7", legacyHeaders: false,
}));
app.use(morgan("dev")); // HTTP request logging middleware

// Static file serving for uploads (e.g., images)
const uploadsDirectory = path.join(path.dirname(fileURLToPath(import.meta.url)), "uploads");
app.use("/uploads", express.static(uploadsDirectory, { dotfiles: "deny" }));
app.use("/uploads", async (req, res, next) => {
  let key;
  try { key = decodeURIComponent(req.path.slice(1)); } catch { return next(); }
  if (!cloudStorageEnabled() || !["GET", "HEAD"].includes(req.method) ||
      !validImageKey(key)) return next();
  try {
    const object = await s3Request("GET", key);
    res.setHeader("Content-Type", key.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    if (req.method === "HEAD") { await object.body?.cancel(); return res.end(); }
    await pipeline(Readable.fromWeb(object.body), res);
  } catch {
    if (!res.headersSent) res.sendStatus(404);
    else res.destroy();
  }
});

// Routes
app.use("/api/auth", authRoutes); // Authentication routes
app.use("/api/coffees", coffeeRoutes); // Coffee CRUD routes
app.use("/api", bookingRoutes);
app.use("/api/blogs", blogRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/manage", manageRoutes);
app.use("/api/newsletter", newsletterRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/customer", customerRoutes);

app.get("/health", (_req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ status: ready ? "ok" : "unavailable" });
});
app.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError || error.message === "Only JPEG and PNG images are allowed") {
    return res.status(400).json({ message: "Invalid or oversized upload" });
  }
  if (error.type === "entity.too.large") return res.status(413).json({ message: "Request too large" });
  if (error instanceof SyntaxError) return res.status(400).json({ message: "Invalid JSON" });
  console.error("Unhandled request error:", error.name);
  return res.status(500).json({ message: "Internal server error" });
});

// Server listening
const PORT = process.env.PORT || 5000;
try {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    throw new Error("MONGO_URI and JWT_SECRET are required");
  }
  bookingRules();
  validateNotificationConfig();
  validateStorageConfig();
  validatePaymentConfig();
  validateGatewayConfig();
  validateMarketingConfig();
  await connectDB();
  startNotificationWorker([["booking", Booking], ["order", Order]]);
  startMarketingSync(Subscriber);
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
} catch {
  console.error("Startup failed. Check database, authentication and enabled integration settings.");
  process.exitCode = 1;
}
