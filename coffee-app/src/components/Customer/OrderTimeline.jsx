const labels = { pending: "Received", confirmed: "Confirmed", ready: "Ready", out_for_delivery: "Out for delivery", completed: "Completed" };

export default function OrderTimeline({ order }) {
  if (order.status === "cancelled") return <p className="order-timeline-cancelled">Order cancelled</p>;
  const steps = ["pending", "confirmed", "ready", ...(order.fulfillment === "delivery" ? ["out_for_delivery"] : []), "completed"];
  const current = steps.indexOf(order.status);
  return <ol className="order-timeline" aria-label="Order progress">{steps.map((step, index) =>
    <li key={step} className={index <= current ? "is-reached" : ""} aria-current={index === current ? "step" : undefined}>
      <span aria-hidden="true">{index < current ? "✓" : index + 1}</span>{labels[step]}</li>)}</ol>;
}
