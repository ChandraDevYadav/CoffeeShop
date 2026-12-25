// Blog uploads, including author photos, live in the blog directory.
export function imageSource(collection, value) {
  const source = typeof value === "string" ? value.trim() : "";
  if (!source) return "";
  if (/^https?:\/\//i.test(source) || source.startsWith("blob:")) return source;
  const base = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
  const path = source.startsWith("/uploads/") ? source
    : source.startsWith("uploads/") ? `/${source}`
      : `/uploads/${collection === "blogs" ? "blog/" : ""}${encodeURIComponent(source)}`;
  return `${base}${path}`;
}

export function imageValues(value) {
  return (Array.isArray(value) ? value : String(value || "").split("\n"))
    .map((item) => String(item).trim()).filter(Boolean);
}
