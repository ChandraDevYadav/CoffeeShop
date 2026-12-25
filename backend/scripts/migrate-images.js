import "dotenv/config";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cloudStorageEnabled, validImageKey, validateStorageConfig, s3Request } from "../utils/s3-images.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../uploads");
const apply = process.argv.includes("--apply");
if (apply) {
  validateStorageConfig();
  if (!cloudStorageEnabled()) throw new Error("Set IMAGE_STORAGE=s3 before applying");
}
let count = 0;
for (const prefix of ["", "blog"]) {
  const directory = path.join(root, prefix);
  const entries = await readdir(directory, { withFileTypes: true }).catch(error => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
  for (const entry of entries) {
    const key = [prefix, entry.name].filter(Boolean).join("/");
    if (!entry.isFile() || !validImageKey(key)) continue;
    if (apply) {
      const bytes = await readFile(path.join(directory, entry.name));
      await s3Request("PUT", key, bytes, key.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg");
    }
    count++;
  }
}
console.log(JSON.stringify({ mode: apply ? "apply" : "dry-run", files: count }));
