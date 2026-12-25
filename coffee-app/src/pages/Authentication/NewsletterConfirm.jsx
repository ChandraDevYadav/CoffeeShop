import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api } from "../../api/client";
import PageIntro from "../../components/Public/PageIntro";

const NewsletterConfirm = () => {
  const { hash } = useLocation();
  const token = new URLSearchParams(hash.slice(1)).get("token");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const confirm = async () => {
    setBusy(true); setStatus("");
    try {
      const { data } = await api.post("/api/newsletter/confirm", { token });
      setStatus(data.message); setDone(true);
      window.history.replaceState(null, "", window.location.pathname);
    } catch (error) { setStatus(error.response?.data?.message || "Unable to confirm subscription."); }
    finally { setBusy(false); }
  };
  return <main><PageIntro eyebrow="The Sip letter" title="Confirm subscription">Confirm your café newsletter signup.</PageIntro>
    <section className="public-wrap public-section"><div className="public-form-card">
      {!done && (token ? <button className="public-button" disabled={busy} onClick={confirm}>
        {busy ? "Confirming…" : "Confirm subscription"}</button> : <p>Confirmation link is missing.</p>)}
      {status && <p role="status" className="public-form-status">{status}</p>}
      <Link to="/" className="text-link">Return home</Link>
    </div></section>
  </main>;
};
export default NewsletterConfirm;
