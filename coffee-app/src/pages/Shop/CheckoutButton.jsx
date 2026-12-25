import { useState } from "react";
import { api } from "../../api/client";

const CheckoutButton = ({ orderId, requestId }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const checkout = async () => {
    setBusy(true); setError("");
    try {
      const { data } = await api.post("/api/payments/checkout", { orderId, requestId });
      const url = new URL(data.url);
      if (url.protocol !== "https:" || url.hostname !== "checkout.stripe.com") throw new Error("Invalid checkout URL");
      window.location.assign(url.href);
    } catch (err) { setError(err.response?.data?.message || "Unable to open checkout. Please try again."); }
    finally { setBusy(false); }
  };
  return <div>
    <button type="button" className="public-button" disabled={busy} onClick={checkout}>
      {busy ? "Opening checkout…" : "Pay securely online"}
    </button>
    {error && <p role="alert" className="public-form-status">{error}</p>}
  </div>;
};

export default CheckoutButton;
