import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../../api/client";
import PageIntro from "../../components/Public/PageIntro";
import CheckoutButton from "./CheckoutButton";

const CheckoutResult = () => {
  const [params] = useSearchParams();
  const orderId = params.get("order");
  const requestId = orderId ? sessionStorage.getItem("checkout:" + orderId) : null;
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!orderId || !requestId) return;
    const controller = new AbortController();
    api.post("/api/payments/status", { orderId, requestId }, { signal: controller.signal })
      .then(({ data }) => setResult(data))
      .catch(() => { if (!controller.signal.aborted) setError("Unable to check payment status."); });
    return () => controller.abort();
  }, [orderId, requestId, attempt]);
  return <main><PageIntro eyebrow="Pickup order" title="Payment status">Review your order payment.</PageIntro>
    <section className="public-wrap public-section"><div className="public-form-card">
      {!requestId ? <p>Order reference is unavailable in this browser session. Contact the café for help.</p>
        : error ? <p role="alert">{error}</p> : !result ? <p role="status">Checking payment…</p>
        : <><h2>{result.payment === "paid" ? "Payment received" : "Payment not yet confirmed"}</h2>
          <p>Order status · {result.status}</p>
          {result.payment === "unpaid" && <><p>Payment confirmation can take a moment.</p>
            {result.status === "pending" && result.method === "stripe" && <CheckoutButton orderId={orderId} requestId={requestId} />}</>}
        </>}
      {requestId && result?.payment !== "paid" && <button className="text-link" onClick={() => {
        setError(""); setResult(null); setAttempt(value => value + 1);
      }}>Refresh status</button>}
      <Link className="text-link" to="/shop">Back to shop</Link>
    </div></section>
  </main>;
};

export default CheckoutResult;
