export const bookingTransitions = {
  pending: ["confirmed", "cancelled"], confirmed: ["completed", "cancelled"],
  completed: [], cancelled: [],
};

export const canChangeBookingStatus = (current, next) =>
  (current || "pending") === next || Boolean(bookingTransitions[current || "pending"]?.includes(next));
