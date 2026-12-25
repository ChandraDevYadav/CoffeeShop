import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api } from "../../api/client";
import PageIntro from "../../components/Public/PageIntro";
import GatewayButton from "./GatewayButton";

const GatewayResult = () => {
  const [params] = useSearchParams();
  const { order: orderId, provider } = useParams();
  const requestId = orderId && sessionStorage.getItem("checkout:" + orderId);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const valid = requestId && ["paypal", "esewa", "khalti"].includes(provider);
  useEffect(() => {
    if (!valid || (params.get("cancelled") === "1" && attempt === 0)) return;
    const controller = new AbortController();
    api.post(`/api/payments/${provider}/verify`, { orderId, requestId }, { signal: controller.signal })
      .then(({ data }) => setResult(data)).catch(() => {
        if (!controller.signal.aborted) setError("Unable to verify payment. Please retry.");
      });
    return () => controller.abort();
  }, [valid, provider, orderId, requestId, attempt, params]);
  return <main><PageIntro eyebrow="Checkout" title="Payment status">Review your gateway payment.</PageIntro>
    <section className="public-wrap public-section"><div className="public-form-card">
      {!valid ? <p>Order reference unavailable in this browser session.</p>
        : params.get("cancelled") === "1" && attempt === 0 ? <><p>Checkout was cancelled.</p>
          <GatewayButton provider={provider} orderId={orderId} requestId={requestId} /></>
        : error ? <p role="alert">{error}</p>
        : !result ? <p role="status">Verifying payment…</p>
        : <><h2>{result.payment === "paid" ? "Payment received" : "Payment not confirmed"}</h2>
          <p>Order status · {result.status}</p>
          {result.payment === "unpaid" && result.status === "pending" &&
            <GatewayButton provider={provider} orderId={orderId} requestId={requestId} />}</>}
      {valid && result?.payment !== "paid" && <button className="text-link" onClick={() => {
        setResult(null); setError(""); setAttempt(value => value + 1);
      }}>Check payment again</button>}
      <Link className="text-link" to="/shop">Back to shop</Link>
    </div></section>
  </main>;
};
export default GatewayResult;
