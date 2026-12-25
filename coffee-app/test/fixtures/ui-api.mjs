// Isolated, in-memory API for manual UI testing. Never connects to the application database.
import { createServer } from "node:http";

const id = n => n.toString(16).padStart(24, "0");
const coffee = { _id: id(1), name: "Fixture Latte", description: "A test latte.", images: ["/co2.jpg"],
  oldPrice: 220, newPrice: 200, types: ["Latte", "Hot"], available: true, stock: 12,
  reviewSummary: { average: 4, count: 1, distribution: [0, 0, 0, 1, 0] } };
const data = {
  coffees: [coffee], blogs: [{ _id: id(2), title: "Fixture story", description: "Test story.", image: ["/co2.jpg"],
    userImage: "/team02.jpg", author: "Test Author", category: "Brewing", status: "published", tags: [], comments: [] }],
  bookings: [{ _id: id(3), name: "Test Guest", email: "guest@example.test", phone: "9800000000", guests: 2,
    date: new Date(Date.now() + 86400000).toISOString(), status: "pending" }],
  messages: [{ _id: id(4), name: "Test Guest", email: "guest@example.test", phone: "9800000000", subject: "Hours", message: "Hello" }],
  users: [], subscribers: [],
};
const admin = { _id: id(9), name: "Fixture Staff", email: "staff@example.test", role: "admin" };
data.users.push(admin);
const orders = [{ _id: id(5), customerName: "Test Guest", email: "guest@example.test", createdAt: new Date().toISOString(),
  status: "pending", fulfillment: "delivery", payment: { method: "cash_on_delivery", status: "unpaid", currency: "inr" },
  deliveryAddress: { line1: "Test Street", city: "Kathmandu", country: "NP", phone: "9800000000" },
  items: [{ coffeeId: coffee._id, name: coffee.name, quantity: 1, unitPrice: 200 }], total: 200 }];
let nextId = 20;
createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "http://localhost:5174");
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  res.setHeader("Content-Type", "application/json");
  const send = (status, body) => { res.statusCode = status; res.end(JSON.stringify(body)); };
  if (req.method === "OPTIONS") return send(200, {});
  const parts = new URL(req.url, "http://localhost").pathname.split("/").filter(Boolean);
  let body = {};
  try { let raw = ""; for await (const chunk of req) raw += chunk;
    if (raw && req.headers["content-type"]?.includes("application/json")) body = JSON.parse(raw);
  } catch { return send(400, { message: "Invalid JSON" }); }
  const [, area, section, record] = parts;
  if (area === "auth" && section === "login") return body.email === admin.email && body.password === "fixture-only-password"
    ? send(200, { ...admin, token: "local-ui-fixture" }) : send(401, { message: "Invalid credentials" });
  if (req.headers.authorization !== "Bearer local-ui-fixture" && ["manage", "dashboard", "orders", "customer", "reviews"].includes(area))
    return send(401, { message: "Not authorized" });
  if (area === "auth" && section === "me") return send(200, admin);
  if (area === "payments") return send(200, { enabled: false, currency: "inr", methods: {} });
  if (area === "dashboard") return send(200, section === "summary" ? { stats: { totalBookings: data.bookings.length,
    upcomingBookings: data.bookings.length, availableMenuItems: data.coffees.length, publishedPosts: data.blogs.length,
    customerMessages: data.messages.length }, nextBookings: data.bookings } : { days: [], bookingStatuses: { pending: 1 }, revenue: [] });
  if (area === "customer" && section === "inventory") {
    if (req.method === "GET") return send(200, data.coffees);
    const item = data.coffees.find(row => row._id === record); if (!item) return send(404, {});
    Object.assign(item, body); return send(200, item);
  }
  if (area === "customer" && section === "overview") return send(200, { favorites: [], notifications: [], loyalty: { points: 0, level: "Bronze", currency: "inr" }, recentCoffeeIds: [] });
  if (area === "manage" && data[section]) {
    const rows = data[section]; const item = rows.find(row => row._id === record);
    if (req.method === "GET") return record ? item ? send(200, item) : send(404, {}) : send(200, { records: rows, total: rows.length });
    if (req.method === "POST" && !record) { const created = { ...body, _id: id(nextId++) }; rows.push(created); return send(201, created); }
    if (!item) return send(404, {});
    if (req.method === "PUT") { Object.assign(item, body); return send(200, item); }
    if (req.method === "DELETE") { rows.splice(rows.indexOf(item), 1); return send(200, { message: "Deleted" }); }
  }
  if (area === "orders") {
    if (!section && req.method === "POST") {
      const order = { ...body, _id: id(nextId++), status: "pending", total: (body.items || []).reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
        payment: { method: body.paymentMethod, status: "unpaid", currency: "inr" }, createdAt: new Date().toISOString() };
      orders.push(order); return send(201, { id: order._id, total: order.total, status: order.status, paymentMethod: body.paymentMethod });
    }
    if (!section) return send(200, { orders, total: orders.length });
    const order = orders.find(row => row._id === section); if (!order) return send(404, {});
    if (record === "status") order.status = body.status;
    if (record === "collect-cash") order.payment.status = "paid";
    return send(200, order);
  }
  if (area === "bookings") {
    if (section === "availability") return send(200, { enabled: false });
    if (section === "mine") return send(200, []);
    if (!section && req.method === "POST") { const booking = { ...body, _id: id(nextId++), status: "pending" }; data.bookings.push(booking); return send(201, booking); }
    if (!section) return send(200, data.bookings);
    const booking = data.bookings.find(row => row._id === section); if (booking) { Object.assign(booking, body); return send(200, booking); }
  }
  if (area === "messages" && section === "send" && req.method === "POST") {
    const message = { ...body, _id: id(nextId++) }; data.messages.push(message); return send(201, message);
  }
  if (area === "newsletter" && section === "campaigns" && req.method === "POST") return send(201, { id: "fixture-draft" });
  if (area === "reviews" && section === "coffee") {
    if (req.method === "POST") return send(201, { message: "Review saved" });
    return send(200, { reviews: [], total: 0, summary: coffee.reviewSummary });
  }
  if (area === "coffees") return send(200, section ? data.coffees.find(row => row._id === section) || {} : data.coffees);
  if (area === "blogs") return send(200, section ? data.blogs.find(row => row._id === section) || {} : data.blogs);
  if (area === "reviews") return send(200, { reviews: [], total: 0 });
  return send(404, { message: "Fixture route unavailable" });
}).listen(5001, "127.0.0.1", () => console.log("Isolated UI fixture listening on 5001"));
