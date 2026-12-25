import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import multer from "multer";
import { cloudStorageEnabled, s3Request } from "../utils/s3-images.js";

const uploadsRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../uploads");

const extensions = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
]);

export const createImageUpload = (directory) => {
  const backendRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const destination = path.resolve(backendRoot, directory);
  const storage = multer.diskStorage({
    destination(_req, _file, callback) {
      mkdirSync(destination, { recursive: true });
      callback(null, destination);
    },
    filename(_req, file, callback) {
      callback(null, randomUUID() + extensions.get(file.mimetype));
    },
  });
  return multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024, files: 6, fields: 30 },
    fileFilter(_req, file, callback) {
      const extension = path.extname(file.originalname).toLowerCase();
      const allowed = file.mimetype === "image/jpeg"
        ? [".jpg", ".jpeg"].includes(extension)
        : file.mimetype === "image/png" && extension === ".png";
      if (!allowed) return callback(new Error("Only JPEG and PNG images are allowed"));
      callback(null, true);
    },
  });
};

export const verifyImages = async (req, res, next) => {
  const files = req.file ? [req.file] : Array.isArray(req.files)
    ? req.files : Object.values(req.files || {}).flat();
  try {
    for (const file of files) {
      const bytes = await readFile(file.path);
      const jpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      const png = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
      if (!(file.mimetype === "image/jpeg" ? jpeg : png)) throw new Error("Invalid image content");
    }
  } catch {
    await Promise.allSettled(files.map((file) => unlink(file.path)));
    return res.status(400).json({ message: "Invalid image content" });
  }
  if (cloudStorageEnabled()) {
    const uploaded = [];
    try {
      for (const file of files) {
        const key = path.relative(uploadsRoot, file.path).split(path.sep).join("/");
        await s3Request("PUT", key, await readFile(file.path), file.mimetype);
        uploaded.push(key);
      }
      await Promise.allSettled(files.map((file) => unlink(file.path)));
    } catch {
      await Promise.allSettled(uploaded.map((key) => s3Request("DELETE", key)));
      await Promise.allSettled(files.map((file) => unlink(file.path)));
      return res.status(503).json({ message: "Image storage is temporarily unavailable." });
    }
  }
  next();
};

export default createImageUpload("uploads");
