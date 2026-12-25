import Booking from "../models/booking.model.js";
import { validateBookingInput } from "../utils/booking.validation.js";
import { bookingTransitions as transitions } from "../utils/booking-status.js";
import { bookingRules, slotKeyFor, claimSlot, releaseSlot, availableSlots } from "../utils/booking-rules.js";
import { notificationFor } from "../utils/notifications.js";

export const getBookingAvailability = async (req, res) => {
  try {
    const rules = bookingRules();
    if (!rules) return res.json({ enabled: false });
    const slots = req.query.day ? await availableSlots(String(req.query.day), rules) : [];
    return res.json({ enabled: true, timeZone: rules.timeZone, maxPartySize: rules.maxPartySize, slots });
  } catch { return res.status(400).json({ message: "Unable to load booking availability." }); }
};

export const createBooking = async (req, res) => {
  const result = validateBookingInput(req.body);
  if (result.error) return res.status(400).json({ error: result.error });

  let booking, claimed = false;
  try {
    const rules = bookingRules();
    const slot = slotKeyFor(result.value.date, result.value.guests, rules);
    if (slot.error) return res.status(400).json({ error: slot.error });
    booking = new Booking({ ...result.value, userId: req.user?._id || null, slotKey: slot.key,
      notification: notificationFor("pending") });
    if (slot.key) {
      claimed = await claimSlot(slot.key, booking._id, booking.guests, rules.capacity);
      if (!claimed) return res.status(409).json({ error: "This time slot is full. Choose another time." });
    }
    await booking.save();
    res.status(201).json(booking);
  } catch (error) {
    if (claimed) await releaseSlot(booking.slotKey, booking._id, booking.guests).catch(() => {});
    res.status(500).json({ error: "Unable to create booking." });
  }
};

export const updateBookingStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  if (!/^[a-f\d]{24}$/i.test(id) || !Object.values(transitions).flat().includes(status)) {
    return res.status(400).json({ message: "Invalid booking or status." });
  }
  try {
    const allowed = Object.keys(transitions).filter((current) => transitions[current].includes(status));
    if (allowed.includes("pending")) allowed.push(null);
    const notification = notificationFor(status);
    const booking = await Booking.findOneAndUpdate({ _id: id, status: { $in: allowed } },
      { status, ...(notification ? { notification } : {}) }, { new: true, runValidators: true });
    if (!booking) return res.status(409).json({ message: "Booking missing or status transition unavailable." });
    if (status === "cancelled") await releaseSlot(booking.slotKey, booking._id, booking.guests).catch(() => {});
    return res.json(booking);
  } catch { return res.status(500).json({ message: "Unable to update booking." }); }
};

export const getMyBookings = async (req, res) => {
  try {
    if (bookingRules()) {
      const existing = await Booking.findById(req.params.id);
      if (!existing) return res.status(404).json({ error: "Booking not found" });
      if (+existing.date !== +result.value.date || existing.guests !== result.value.guests) {
        return res.status(409).json({ error: "Cancel and rebook to change a reserved time or party size." });
      }
    }
    const bookings = await Booking.find({ userId: req.user._id }).sort({ date: -1 }).limit(100).lean();
    return res.json(bookings);
  } catch { return res.status(500).json({ message: "Unable to load bookings." }); }
};

export const getBookings = async (req, res) => {
  try {
    if (req.query.page !== undefined) {
      const page = Number(req.query.page);
      const status = req.query.status;
      if (!Number.isSafeInteger(page) || page < 1 || page > 100000 ||
          (status && !Object.hasOwn(transitions, status))) {
        return res.status(400).json({ message: "Invalid booking page or status." });
      }
      const filter = status ? { status } : {};
      const [bookings, total] = await Promise.all([
        Booking.find(filter).sort({ date: 1, _id: 1 }).skip((page - 1) * 25).limit(25).lean(),
        Booking.countDocuments(filter),
      ]);
      return res.json({ bookings, total });
    }
    const bookings = await Booking.find().sort({ date: 1 });
    res.status(200).json(bookings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const updateBooking = async (req, res) => {
  const result = validateBookingInput(req.body);
  if (result.error) return res.status(400).json({ error: result.error });

  try {
    const updated = await Booking.findByIdAndUpdate(
      req.params.id,
      result.value,
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ error: "Booking not found" });
    res.status(200).json(updated);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const deleteBooking = async (req, res) => {
  try {
    const deleted = await Booking.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Booking not found" });
    await releaseSlot(deleted.slotKey, deleted._id, deleted.guests).catch(() => {});
    res.status(200).json({ message: "Booking deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
