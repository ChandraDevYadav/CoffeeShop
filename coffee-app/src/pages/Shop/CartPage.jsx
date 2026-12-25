import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import { useCart } from "../../components/Cart/cartContext";
import PageIntro from "../../components/Public/PageIntro";
import CheckoutButton from "./CheckoutButton";
import GatewayButton from "./GatewayButton";
import { usePrice } from "../../components/Public/currencyContext";
import { countries } from "../../utils/countries";
import { useCustomer } from "../../components/Customer/customerContext";

const requestId = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
};

const CartPage = () => {
  const price = usePrice();
  const { refresh: refreshCustomer } = useCustomer();
  const { items, quantity, clear } = useCart();
  const [catalog, setCatalog] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [form, setForm] = useState({ customerName: "", email: "", notes: "" });
  const [fulfillment, setFulfillment] = useState("delivery");
  const [paymentMethod, setPaymentMethod] = useState("cash_on_delivery");
  const [address, setAddress] = useState({ line1: "", city: "", postalCode: "", country: "", phone: "" });
  const [addressErrors, setAddressErrors] = useState({});
  const [status, setStatus] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [paymentConfig, setPaymentConfig] = useState({ enabled: false });
  const [busy, setBusy] = useState(false);
  const request = useRef(null);
  useEffect(() => {
    const controller = new AbortController();
    api.get("/api/payments/config", { signal: controller.signal }).then(({ data }) => setPaymentConfig(data)).catch(() => {});
    return () => controller.abort();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    api.get("/api/coffees", { signal: controller.signal }).then(({ data }) =>
      setCatalog(Array.isArray(data) ? data : [])).catch(() => { if (!controller.signal.aborted) setCatalog([]); });
    return () => controller.abort();
  }, [attempt]);
  const live = new Map((catalog || []).filter((coffee) => coffee.available !== false).map((coffee) => [coffee._id, coffee]));
  const available = catalog !== null && items.every(item => {
    const coffee = live.get(item.id);
    return coffee && (coffee.stock == null || coffee.stock >= item.quantity);
  });
  const total = items.reduce((sum, item) => sum + Math.round((live.get(item.id)?.newPrice ?? item.price) * 100) * item.quantity, 0) / 100;
  const submit = async (event) => {
    event.preventDefault();
    if (!available || !items.length) return;
    const lines = items.map((item) => ({ coffeeId: item.id, quantity: item.quantity, unitPrice: live.get(item.id).newPrice }));
    const payload = { ...form, items: lines, fulfillment, paymentMethod,
      ...(fulfillment === "delivery" ? { deliveryAddress: address } : {}) };
    const signature = JSON.stringify(payload);
    if (request.current?.signature !== signature) request.current = { signature, id: requestId() };
    setBusy(true); setStatus(""); setAddressErrors({});
    try {
      const { data } = await api.post("/api/orders", { ...payload, requestId: request.current.id });
      sessionStorage.setItem("checkout:" + data.id, request.current.id);
      data.requestId = request.current.id;
      setReceipt(data); clear(); request.current = null;
      refreshCustomer();
    } catch (error) {
      setAddressErrors(error.response?.data?.fields || {});
      setStatus(error.response?.data?.message || "Unable to submit. You can safely retry.");
      if (error.response?.status === 409) { setCatalog(null); setAttempt((value) => value + 1); }
    } finally { setBusy(false); }
  };
  return <main>
    <PageIntro eyebrow="Coffee shop" title="Your cart">Choose delivery or café pickup and a payment method.</PageIntro>
    <div className="public-wrap public-section">
      {receipt ? <div className="public-form-card"><h2>Order received</h2>
        <p>Reference {receipt.id} · {price(receipt.total)} · {receipt.status}</p>
        {receipt.paymentMethod === "stripe" ? <><p>Complete your payment with Stripe.</p>
          <CheckoutButton orderId={receipt.id} requestId={receipt.requestId} /></>
          : ["paypal", "esewa", "khalti"].includes(receipt.paymentMethod)
            ? <GatewayButton provider={receipt.paymentMethod} orderId={receipt.id} requestId={receipt.requestId} />
            : <p>{receipt.paymentMethod === "cash_on_delivery" ? "Pay cash when your order is delivered." : "Pay cash at the café."}</p>}
        <Link to="/shop" className="public-button">Back to shop</Link></div>
        : !items.length ? <div className="public-empty">Your cart is empty. <Link to="/shop" className="text-link">Browse coffee</Link></div>
        : <div className="public-form-layout">
          <section className="public-form-card"><h2>Order summary</h2>
            {items.map((item) => <div className="cart-row" key={item.id}>
              <div><strong>{live.get(item.id)?.name || item.name}</strong>
                <p>{catalog && (!live.has(item.id) || live.get(item.id)?.stock != null && live.get(item.id).stock < item.quantity)
                  ? "Unavailable or insufficient stock — adjust quantity" : `${price(live.get(item.id)?.newPrice ?? item.price)} each`}</p></div>
              <label>Qty <input aria-label={`Quantity for ${item.name}`} type="number" min="1" max="20" value={item.quantity}
                onChange={(event) => quantity(item.id, Math.max(1, Math.min(20, Number(event.target.value) || 1)))} /></label>
              <button className="text-link" onClick={() => quantity(item.id, 0)}>Remove</button>
            </div>)}
            <p className="shop-price">Total {price(total)}</p>
            {!available && catalog && <button className="text-link" onClick={() => { setCatalog(null); setAttempt(attempt + 1); }}>Refresh availability</button>}
          </section>
          <form className="public-form-card" onSubmit={submit}><h2>Checkout details</h2>
            <label>Name<input required maxLength={120} autoComplete="name" value={form.customerName}
              onChange={(event) => setForm({ ...form, customerName: event.target.value })} /></label>
            <label>Email<input type="email" required maxLength={254} autoComplete="email" value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
            <label>Notes (optional)<textarea maxLength={1000} rows="3" value={form.notes}
              onChange={(event) => setForm({ ...form, notes: event.target.value })} /></label>
            <label>Fulfillment<select value={fulfillment} onChange={event => {
              const next = event.target.value;
              setFulfillment(next);
              if (["cash_on_delivery", "cash_on_pickup"].includes(paymentMethod)) setPaymentMethod(next === "delivery" ? "cash_on_delivery" : "cash_on_pickup");
            }}><option value="delivery">Delivery</option><option value="pickup">Café pickup</option></select></label>
            {fulfillment === "delivery" && <>
              {[["line1", "Street address", 200], ["city", "City", 100], ["postalCode", "Postal code", 20],
                ["country", "Country", 2], ["phone", "Contact phone", 30]].map(([key, label, max]) => {
                const change = event => {
                  setAddress(current => ({ ...current, [key]: event.target.value }));
                  setAddressErrors(current => ({ ...current, [key]: "" }));
                };
                return <label key={key}>{label}{key === "postalCode" ? " (optional)" : ""}{key === "country"
                  ? <select required value={address.country} onChange={change} aria-invalid={!!addressErrors[key]}>
                    <option value="">Select country</option>{countries.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
                  </select>
                  : <input required={key !== "postalCode"} maxLength={max} type={key === "phone" ? "tel" : "text"}
                    aria-invalid={!!addressErrors[key]} value={address[key]} onChange={change} />}
                  {addressErrors[key] && <small role="alert">{addressErrors[key]}</small>}</label>;
              })}
            </>}
            <fieldset className="payment-options"><legend>Payment method</legend>
              <label><input type="radio" name="payment" checked={paymentMethod === (fulfillment === "delivery" ? "cash_on_delivery" : "cash_on_pickup")}
                onChange={() => setPaymentMethod(fulfillment === "delivery" ? "cash_on_delivery" : "cash_on_pickup")} />
                {fulfillment === "delivery" ? "Cash on delivery" : "Cash at café"}</label>
              <label><input type="radio" name="payment" checked={paymentMethod === "stripe"} disabled={!paymentConfig.enabled}
                onChange={() => setPaymentMethod("stripe")} /> Stripe {paymentConfig.enabled ? "" : "(not configured)"}</label>
              {[["paypal", "PayPal"], ["esewa", "eSewa"], ["khalti", "Khalti"]].map(([method, label]) => {
                const config = paymentConfig.methods?.[method];
                return <label key={method}><input type="radio" name="payment" checked={paymentMethod === method}
                  disabled={!config?.enabled} onChange={() => setPaymentMethod(method)} />
                  {label} {config?.enabled ? "" : "(not configured)"}</label>;
              })}
            </fieldset>
            <p className="catalog-note">{["stripe", "paypal", "esewa", "khalti"].includes(paymentMethod)
              ? "Continue to the payment gateway after placing your order." : "Pay when you receive your order."}</p>
            {paymentMethod === "paypal" && paymentConfig.methods?.paypal?.currency && <p>
              PayPal charge · {price(Math.round(Math.round(total * 100) * paymentConfig.methods.paypal.rate) / 100,
                paymentConfig.methods.paypal.currency)}</p>}
            {!sessionStorage.getItem("authToken") && <p className="catalog-note"><Link to="/login" className="text-link">Sign in</Link> to track orders in your account.</p>}
            <button className="public-button" disabled={busy || !available}>{busy ? "Submitting…" : "Place order"}</button>
            {status && <p role="status" className="public-form-status">{status}</p>}
          </form>
        </div>}
    </div>
  </main>;
};

export default CartPage;
