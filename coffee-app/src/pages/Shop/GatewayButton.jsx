import { useState } from "react";
import { api } from "../../api/client";

const destinations = {
  paypal: ["www.sandbox.paypal.com", "sandbox.paypal.com"],
  khalti: ["test-pay.khalti.com", "dev.khalti.com"],
  esewa: ["rc-epay.esewa.com.np"],
};

const GatewayButton = ({ provider, orderId, requestId }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const start = async () => {
    setBusy(true); setError("");
    try {
      if (!destinations[provider]) throw new Error("Invalid provider");
      const { data } = await api.post(`/api/payments/${provider}/start`, { orderId, requestId });
      const url = new URL(data.form?.action || data.url);
      if (url.protocol !== "https:" || !destinations[provider].includes(url.hostname)) throw new Error("Invalid gateway URL");
      if (data.form) {
        const form = document.createElement("form");
        form.method = "POST"; form.action = url.href;
        for (const [key, value] of Object.entries(data.form.fields)) {
          const input = document.createElement("input");
          input.type = "hidden"; input.name = key; input.value = String(value); form.appendChild(input);
        }
        document.body.appendChild(form); form.submit();
      } else window.location.assign(url.href);
    } catch (err) { setError(err.response?.data?.message || "Unable to open payment gateway."); }
    finally { setBusy(false); }
  };
  return <div><button type="button" className="public-button" disabled={busy} onClick={start}>
    {busy ? "Opening gateway…" : `Continue to ${provider === "esewa" ? "eSewa" : provider === "khalti" ? "Khalti" : "PayPal"}`}
  </button>{error && <p role="alert">{error}</p>}</div>;
};
export default GatewayButton;
