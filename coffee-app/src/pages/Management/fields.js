const field = (key, label, type = "text", required = false) => ({ key, label, type, required });

export const collections = {
  blogs: {
    label: "Blogs", title: "title",
    fields: [
      field("title", "Title", "text", true), field("description", "Description", "long", true),
      field("image", "Blog images", "files"), field("userImage", "Author image", "file", true),
      field("imageCaptions", "Image captions", "captions"),
      field("date", "Date", "date"), field("rating", "Rating", "number"),
      field("author", "Author", "text", true), field("category", "Category"),
      field("status", "Publication status", "blogStatus", true),
      field("tags", "Tags", "strings"), field("comments", "Comments", "comments"),
    ],
  },
  bookings: {
    label: "Bookings", title: "name",
    fields: [
      field("name", "Guest name", "text", true), field("email", "Email", "email", true),
      field("phone", "Phone", "tel", true), field("date", "Reservation date", "date", true),
      field("guests", "Guests", "number", true),
      field("status", "Reservation status", "bookingStatus", true),
    ],
  },
  coffees: {
    label: "Coffees", title: "name",
    fields: [
      field("name", "Name", "text", true), field("images", "Images", "files"),
      field("description", "Description", "long", true), field("oldPrice", "Old price", "number", true),
      field("newPrice", "New price", "number", true), field("types", "Types", "strings", true),
      field("available", "Available", "boolean"), field("rating", "Rating", "number"),
    ],
  },
  messages: {
    label: "Messages", title: "name",
    fields: [
      field("name", "Name", "text", true), field("email", "Email", "email", true),
      field("phone", "Phone", "tel", true), field("subject", "Subject", "text", true),
      field("message", "Message", "long", true),
    ],
  },
  users: {
    label: "Users", title: "name",
    fields: [
      field("name", "Name", "text", true), field("email", "Email", "email", true),
      field("password", "Password", "password", true), field("role", "Role", "role", true),
      field("image", "Profile image", "file"),
    ],
  },
  subscribers: {
    label: "Subscribers", title: "email",
    fields: [field("email", "Email", "email", true), field("active", "Active", "boolean")],
  },
};

export const localDateValue = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export const makeForm = (fields, record = {}) => Object.fromEntries(fields.map(({ key, type }) => {
  const value = record[key];
  if (type === "password") return [key, ""];
  if (type === "date") return [key, localDateValue(value)];
  if (type === "strings" || type === "files") return [key, Array.isArray(value) ? value.join("\n") : ""];
  if (type === "comments") return [key, Array.isArray(value) ? value.map((item) => ({ ...item })) : []];
  if (type === "captions") return [key, Array.isArray(value) ? value.map((item) => ({ ...item })) : []];
  if (type === "boolean") return [key, value ?? true];
  if (type === "role") return [key, value || "user"];
  if (type === "blogStatus") return [key, value || (record._id ? "published" : "draft")];
  if (type === "bookingStatus") return [key, value || "pending"];
  return [key, value ?? ""];
}));

export const formPayload = (fields, form, editing) => {
  const result = {};
  for (const { key, type, required } of fields) {
    const value = form[key];
    if (value === "" && (type === "password" && editing || !required && ["number", "date"].includes(type))) continue;
    if (type === "number") {
      if (value === "" || !Number.isFinite(Number(value))) throw new Error(`Enter a valid ${key}`);
      result[key] = Number(value);
    } else if (type === "date") {
      if (!value || Number.isNaN(new Date(value).getTime())) throw new Error(`Enter a valid ${key}`);
      result[key] = new Date(value).toISOString();
    } else if (type === "captions") {
      const images = String(form.image || "").split("\n").map((item) => item.trim()).filter(Boolean);
      result[key] = value.filter((item) => images.includes(item.image) && item.caption.trim());
    } else if (type === "strings" || type === "files") {
      result[key] = value.split("\n").map((item) => item.trim()).filter(Boolean);
    } else {
      result[key] = value;
    }
  }
  return result;
};
