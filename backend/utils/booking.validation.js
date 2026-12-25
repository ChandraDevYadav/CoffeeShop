const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateBookingInput = (input) => {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "Booking details are required" };
  }

  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  const date = new Date(input.date);
  const guests = Number(input.guests);

  if (!name || !email || !phone) {
    return { error: "Name, email, and phone are required" };
  }
  if (!emailPattern.test(email)) {
    return { error: "Enter a valid email address" };
  }
  if (Number.isNaN(date.getTime())) {
    return { error: "Enter a valid booking date and time" };
  }
  if (date.getTime() <= Date.now()) {
    return { error: "Booking date and time must be in the future" };
  }
  if (!Number.isInteger(guests) || guests < 1 || guests > 100) {
    return { error: "Number of guests must be a whole number between 1 and 100" };
  }

  return {
    value: { name, email, phone, date, guests },
  };
};
