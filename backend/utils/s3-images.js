import { createHash, createHmac } from "node:crypto";

const hash = value => createHash("sha256").update(value).digest("hex");
const hmac = (key, value) => createHmac("sha256", key).update(value).digest();
const encode = value => encodeURIComponent(value).replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());

export const cloudStorageEnabled = () => process.env.IMAGE_STORAGE === "s3";
export const validImageKey = key => typeof key === "string" && !key.includes("..") &&
  /^(blog\/)?[a-z0-9][a-z0-9 _().-]{0,179}\.(jpg|jpeg|png)$/i.test(key);
export const validateStorageConfig = () => {
  if (process.env.IMAGE_STORAGE && !["local", "s3"].includes(process.env.IMAGE_STORAGE)) throw new Error("Invalid image storage");
  if (!cloudStorageEnabled()) return;
  if (!/^[a-z0-9-]+$/.test(process.env.S3_REGION || "") ||
      !/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(process.env.S3_BUCKET || "") ||
      !process.env.S3_ACCESS_KEY_ID || !process.env.S3_SECRET_ACCESS_KEY) throw new Error("Incomplete S3 configuration");
};

export const s3Request = async (method, key, bytes, contentType) => {
  validateStorageConfig();
  if (!cloudStorageEnabled() || !validImageKey(key)) throw new Error("Invalid image key");
  const region = process.env.S3_REGION, bucket = process.env.S3_BUCKET;
  const host = `s3.${region}.amazonaws.com`;
  const uri = "/" + [bucket, ...key.split("/")].map(encode).join("/");
  const stamp = new Date().toISOString().replace(/[:-]|\.\d{3}/g, "");
  const day = stamp.slice(0, 8), payloadHash = hash(bytes || "");
  const headers = { host, "x-amz-content-sha256": payloadHash, "x-amz-date": stamp };
  if (contentType) headers["content-type"] = contentType;
  if (process.env.S3_SESSION_TOKEN) headers["x-amz-security-token"] = process.env.S3_SESSION_TOKEN;
  const names = Object.keys(headers).sort();
  const canonical = [method, uri, "", names.map(name => `${name}:${headers[name]}\n`).join(""),
    names.join(";"), payloadHash].join("\n");
  const scope = `${day}/${region}/s3/aws4_request`;
  const signing = hmac(hmac(hmac(hmac("AWS4" + process.env.S3_SECRET_ACCESS_KEY, day), region), "s3"), "aws4_request");
  const signature = createHmac("sha256", signing).update(`AWS4-HMAC-SHA256\n${stamp}\n${scope}\n${hash(canonical)}`).digest("hex");
  headers.Authorization = `AWS4-HMAC-SHA256 Credential=${process.env.S3_ACCESS_KEY_ID}/${scope}, SignedHeaders=${names.join(";")}, Signature=${signature}`;
  const response = await fetch("https://" + host + uri, { method, headers, ...(bytes ? { body: bytes } : {}), signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`S3 request failed (${response.status})`);
  return response;
};
