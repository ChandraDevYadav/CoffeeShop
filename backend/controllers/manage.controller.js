import Blog from "../models/blog.model.js";
import Booking from "../models/booking.model.js";
import { Coffee } from "../models/coffee.model.js";
import Message from "../models/message.model.js";
import User from "../models/user.model.js";
import Subscriber from "../models/subscriber.model.js";
import { validNewPassword } from "../utils/password-reset.js";
import { canChangeBookingStatus } from "../utils/booking-status.js";
import { bookingRules, releaseSlot } from "../utils/booking-rules.js";
import { createBooking } from "./booking.controller.js";
import { notificationFor } from "../utils/notifications.js";
import { marketingEnabled } from "../utils/marketing.js";

const definitions = {
  blogs: { model: Blog, fields: { title: "text", description: "text", image: "strings", imageCaptions: "captions", userImage: "file", date: "date", rating: "number", author: "text", category: "text", tags: "strings", status: "blogStatus", comments: "comments" } },
  bookings: { model: Booking, fields: { name: "text", email: "text", phone: "text", date: "date", guests: "number", status: "bookingStatus" } },
  coffees: { model: Coffee, fields: { name: "text", images: "strings", description: "text", oldPrice: "number", newPrice: "number", types: "strings", available: "boolean", rating: "number" } },
  messages: { model: Message, fields: { name: "text", email: "text", phone: "text", subject: "text", message: "text" } },
  subscribers: { model: Subscriber, fields: { email: "text", active: "boolean" } },
  users: { model: User, fields: { name: "text", email: "text", password: "password", role: "role", image: "file" } },
};

const publicUser = (user) => {
  const { _id, name, email, role, image } = user;
  return { _id, name, email, role, image };
};
const serialize = (collection, doc) => collection === "users" ? publicUser(doc) : doc;
const fail = (res, status, message) => res.status(status).json({ message });

const resolveDefinition = (req, res) => {
  const collection = req.params.collection;
  if (!Object.hasOwn(definitions, collection)) {
    fail(res, 404, "Unknown collection");
    return null;
  }
  if (["users", "subscribers"].includes(collection) && req.user.role !== "admin") {
    fail(res, 403, "Only administrators can manage this collection");
    return null;
  }
  if (req.params.id && !/^[a-f\d]{24}$/i.test(req.params.id)) {
    fail(res, 400, "Invalid record ID");
    return null;
  }
  return definitions[collection];
};

const validateFields = (body, fields) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Invalid record");
  const output = {};
  for (const [key, value] of Object.entries(body)) {
    if (!Object.hasOwn(fields, key)) throw new Error(`Field cannot be changed: ${key}`);
    const type = fields[key];
    if (type === "text" || type === "file") {
      if (typeof value !== "string" || value.length > 20000) throw new Error(`Invalid ${key}`);
      if (type === "file" && value && /[\\/\0]/.test(value)) throw new Error(`Invalid filename for ${key}`);
      output[key] = value.trim();
    } else if (type === "number") {
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0) throw new Error(`Invalid ${key}`);
      output[key] = value;
    } else if (type === "boolean") {
      if (typeof value !== "boolean") throw new Error(`Invalid ${key}`);
      output[key] = value;
    } else if (type === "date") {
      if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) throw new Error(`Invalid ${key}`);
      output[key] = new Date(value);
    } else if (type === "strings") {
      if (!Array.isArray(value) || value.length > 100 || value.some((item) =>
        typeof item !== "string" || item.length > 500 ||
        (["image", "images"].includes(key) && /[\\/\0]/.test(item)))) throw new Error(`Invalid ${key}`);
      output[key] = value.map((item) => item.trim()).filter(Boolean);
    } else if (type === "captions") {
      if (!Array.isArray(value) || value.length > 100 || value.some((item) => !item ||
          typeof item.image !== "string" || !item.image || item.image.length > 500 ||
          typeof item.caption !== "string" || item.caption.length > 300)) throw new Error("Invalid image captions");
      output[key] = value.map(({ image, caption }) => ({ image, caption: caption.trim() }));
    } else if (type === "comments") {
      if (!Array.isArray(value) || value.length > 500) throw new Error("Invalid comments");
      output[key] = value.map((comment) => {
        if (!comment || typeof comment.user !== "string" || typeof comment.comment !== "string" ||
            comment.user.length > 120 || comment.comment.length > 5000 ||
            (comment.rating != null && (!Number.isInteger(comment.rating) || comment.rating < 1 || comment.rating > 5)) ||
            (comment.date && !Number.isFinite(Date.parse(comment.date)))) throw new Error("Invalid comment");
        return {
          ...(typeof comment._id === "string" && /^[a-f\d]{24}$/i.test(comment._id) ? { _id: comment._id } : {}),
          user: comment.user, comment: comment.comment,
          approved: comment.approved !== false,
          ...(comment.rating != null ? { rating: comment.rating } : {}),
          ...(comment.date ? { date: new Date(comment.date) } : {}),
        };
      });
    } else if (type === "blogStatus" || type === "bookingStatus") {
      const options = type === "blogStatus" ? ["draft", "published"] : ["pending", "confirmed", "completed", "cancelled"];
      if (!options.includes(value)) throw new Error(`Invalid ${key}`);
      output[key] = value;
    } else if (type === "password") {
      if (!validNewPassword(value)) throw new Error("Password must be at least 12 characters and at most 72 bytes");
      output[key] = value;
    } else if (type === "role") {
      if (!["user", "partner", "admin"].includes(value)) throw new Error("Invalid role");
      output[key] = value;
    }
    if (key === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(output[key])) throw new Error("Invalid email");
  }
  return output;
};

const handleError = (res, error) => {
  if (error.code === 11000) return fail(res, 409, "A record with that value already exists");
  if (error.name === "ValidationError") {
    return fail(res, 400, `Check required or invalid fields: ${Object.keys(error.errors || {}).join(", ")}`);
  }
  if (error.name === "CastError") return fail(res, 400, "Invalid field value");
  if (error.constructor === Error && /^(Invalid |Field cannot be changed: |Password must be )/.test(error.message)) {
    return fail(res, 400, error.message);
  }
  return fail(res, 500, "Unable to save record");
};

export const listRecords = async (req, res) => {
  const definition = resolveDefinition(req, res);
  if (!definition) return;
  const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
  const limit = 25;
  const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 100) : "";
  const searchField = req.params.collection === "blogs" ? "title" : req.params.collection === "subscribers" ? "email" : "name";
  const filter = search ? { [searchField]: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } } : {};
  try {
    let query = definition.model.find(filter).sort({ _id: -1 }).skip((page - 1) * limit).limit(limit);
    if (req.params.collection === "users") query = query.select("-password -resetTokenHash -resetTokenExpires -tokenVersion");
    const [records, total] = await Promise.all([query.lean(), definition.model.countDocuments(filter)]);
    res.json({ records: records.map((record) => serialize(req.params.collection, record)), total, page, limit });
  } catch {
    fail(res, 500, "Unable to load records");
  }
};

export const getRecord = async (req, res) => {
  const definition = resolveDefinition(req, res);
  if (!definition) return;
  try {
    const record = await definition.model.findById(req.params.id).lean();
    if (!record) return fail(res, 404, "Record not found");
    res.json(serialize(req.params.collection, record));
  } catch {
    fail(res, 500, "Unable to load record");
  }
};

export const createRecord = async (req, res) => {
  const definition = resolveDefinition(req, res);
  if (!definition) return;
  try {
    const fields = validateFields(req.body, definition.fields);
    if (req.params.collection === "bookings" && bookingRules()) {
      if (fields.status && fields.status !== "pending") return fail(res, 400, "New reservations start pending");
      return createBooking({ body: fields }, res);
    }
    const record = await definition.model.create(req.params.collection === "bookings"
      ? { ...fields, notification: notificationFor(fields.status || "pending") } : fields);
    res.status(201).json(serialize(req.params.collection, record));
  } catch (error) {
    handleError(res, error);
  }
};

export const updateRecord = async (req, res) => {
  const definition = resolveDefinition(req, res);
  if (!definition) return;
  try {
    const fields = validateFields(req.body, definition.fields);
    const record = await definition.model.findById(req.params.id);
    if (!record) return fail(res, 404, "Record not found");
    if (req.params.collection === "subscribers" && marketingEnabled()) {
      if ((fields.email && fields.email !== record.email) || (fields.active && !record.active)) {
        return fail(res, 409, "Email and consent must be updated by the subscriber.");
      }
      if (fields.active === false && record.active) record.syncPending = true;
    }
    if (req.params.collection === "bookings" && (bookingRules() || record.slotKey)) {
      if ((fields.date && +fields.date !== +record.date) || (fields.guests && fields.guests !== record.guests) ||
          (fields.status && fields.status !== (record.status || "pending"))) {
        return fail(res, 409, "Use Bookings to change status. Cancel and rebook to change time or party size.");
      }
    }
    if (req.params.collection === "bookings" && fields.status &&
        !canChangeBookingStatus(record.status, fields.status)) {
      return fail(res, 409, "Reservation status transition is unavailable");
    }
    if (req.params.collection === "bookings" && fields.status && fields.status !== (record.status || "pending")) {
      const notification = notificationFor(fields.status);
      if (notification) record.notification = notification;
    }
    if (req.params.collection === "users") {
      if ((record.role === "admin" && fields.role && fields.role !== "admin") ||
          (String(record._id) === String(req.user._id) && fields.role && fields.role !== record.role)) {
        return fail(res, 403, "Administrator roles cannot be changed here");
      }
      if (fields.password || (fields.role && fields.role !== record.role)) record.tokenVersion = (record.tokenVersion || 0) + 1;
    }
    record.set(fields);
    await record.save();
    res.json(serialize(req.params.collection, record));
  } catch (error) {
    handleError(res, error);
  }
};

export const deleteRecord = async (req, res) => {
  const definition = resolveDefinition(req, res);
  if (!definition) return;
  if (req.params.collection === "subscribers" && marketingEnabled()) {
    return fail(res, 409, "Deactivate subscribers to synchronize their opt-out.");
  }
  try {
    if (req.params.collection === "users") {
      const user = await User.findById(req.params.id);
      if (!user) return fail(res, 404, "Record not found");
      if (user.role === "admin" || String(user._id) === String(req.user._id)) {
        return fail(res, 403, "Administrator accounts cannot be deleted here");
      }
    }
    const record = await definition.model.findByIdAndDelete(req.params.id);
    if (!record) return fail(res, 404, "Record not found");
    if (req.params.collection === "bookings") await releaseSlot(record.slotKey, record._id, record.guests).catch(() => {});
    res.json({ message: "Record deleted" });
  } catch {
    fail(res, 500, "Unable to delete record");
  }
};
