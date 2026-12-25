export const normalizeEmail = (value) => typeof value === "string" ? value.trim().toLowerCase() : "";
export const validEmail = (value) => typeof value === "string" && value.length <= 254 &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
