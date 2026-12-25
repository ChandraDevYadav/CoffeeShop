import BookingSlot from "../models/booking-slot.model.js";

const validTime = (value) => typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const minutes = (value) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
export const bookingRules = () => {
  if (!process.env.BOOKING_RULES) return null;
  const rules = JSON.parse(process.env.BOOKING_RULES);
  try { new Intl.DateTimeFormat("en", { timeZone: rules.timeZone }).format(); }
  catch { throw new Error("Invalid booking time zone"); }
  if (!rules.timeZone || !validTime(rules.opens) || !validTime(rules.closes) ||
      minutes(rules.opens) >= minutes(rules.closes) ||
      !Number.isInteger(rules.slotMinutes) || rules.slotMinutes < 1 || rules.slotMinutes > 720 ||
      !Number.isInteger(rules.capacity) || rules.capacity < 1 || rules.capacity > 10000 ||
      !Number.isInteger(rules.maxPartySize) || rules.maxPartySize < 1 || rules.maxPartySize > Math.min(100, rules.capacity) ||
      !Array.isArray(rules.weekdays) || !rules.weekdays.length ||
      rules.weekdays.some(day => !Number.isInteger(day) || day < 0 || day > 6)) throw new Error("Invalid booking rules");
  return rules;
};

const localParts = (date, timeZone) => {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit",
    day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
  return Object.fromEntries(parts.filter(p => p.type !== "literal").map(p => [p.type, p.value]));
};

export const slotKeyFor = (date, guests, rules) => {
  if (!rules) return { key: null };
  if (!Number.isInteger(guests) || guests > rules.maxPartySize) return { error: "Party size exceeds the café limit." };
  const p = localParts(date, rules.timeZone);
  const day = `${p.year}-${p.month}-${p.day}`;
  const weekday = new Date(day + "T12:00:00Z").getUTCDay();
  const minute = Number(p.hour) * 60 + Number(p.minute);
  const open = minutes(rules.opens), close = minutes(rules.closes);
  if (!rules.weekdays.includes(weekday) || minute < open || minute + rules.slotMinutes > close ||
      (minute - open) % rules.slotMinutes !== 0 || date.getUTCSeconds() || date.getUTCMilliseconds()) {
    return { error: "Choose an available café time slot." };
  }
  const canonical = localSlotDate(day, minute, rules.timeZone);
  if (!canonical || +canonical !== +date) return { error: "Choose the listed café time slot." };
  return { key: canonical.toISOString() };
};

// Convert a café wall-clock time to UTC, rejecting nonexistent DST times.
export const localSlotDate = (day, minute, zone) => {
  const target = Date.parse(day + "T00:00:00Z") + minute * 60000;
  let guess = target;
  for (let i = 0; i < 4; i++) {
    const p = localParts(new Date(guess), zone);
    const represented = Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`);
    const delta = target - represented;
    if (!delta) return new Date(guess);
    guess += delta;
  }
  return null;
};

export const availableSlots = async (day, rules) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(Date.parse(day + "T12:00:00Z")) ||
      new Date(day + "T12:00:00Z").toISOString().slice(0, 10) !== day) throw new Error("Invalid date");
  if (!rules.weekdays.includes(new Date(day + "T12:00:00Z").getUTCDay())) return [];
  const dates = [];
  for (let m = minutes(rules.opens); m + rules.slotMinutes <= minutes(rules.closes); m += rules.slotMinutes) {
    const date = localSlotDate(day, m, rules.timeZone);
    if (date && date.getTime() > Date.now()) dates.push(date.toISOString());
  }
  const slots = await BookingSlot.find({ _id: { $in: dates } }).lean();
  const used = new Map(slots.map(s => [s._id, s.used]));
  return dates.map(date => ({ date, remaining: Math.max(0, rules.capacity - (used.get(date) || 0)) }));
};

export const claimSlot = async (key, bookingId, guests, capacity) => {
  if (!key) return true;
  try {
    await BookingSlot.updateOne({ _id: key }, { $setOnInsert: { used: 0, claims: [] } }, { upsert: true });
  } catch (error) { if (error.code !== 11000) throw error; }
  const slot = await BookingSlot.findOneAndUpdate(
    { _id: key, used: { $lte: capacity - guests }, "claims.bookingId": { $ne: String(bookingId) } },
    { $inc: { used: guests }, $push: { claims: { bookingId: String(bookingId), guests } } }, { new: true }
  );
  return Boolean(slot);
};

export const releaseSlot = async (key, bookingId, guests) => {
  if (!key) return;
  await BookingSlot.updateOne({ _id: key, claims: { $elemMatch: { bookingId: String(bookingId), guests } } },
    { $inc: { used: -guests }, $pull: { claims: { bookingId: String(bookingId) } } });
};
