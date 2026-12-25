import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api } from "../../api/client";
import PageIntro from "../../components/Public/PageIntro";

const NewsletterUnsubscribe = () => {
  const { hash } = useLocation();
  const token = new URLSearchParams(hash.slice(1)).get("token");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setStatus("");
    try {
      const { data } = token
        ? await api.post("/api/newsletter/unsubscribe/confirm", { token })
        : await api.post("/api/newsletter/unsubscribe/request", { email });
      setStatus(data.message);
      if (token) {
        setDone(true);
        window.history.replaceState(null, "", window.location.pathname);
      }
    } catch (error) { setStatus(error.response?.data?.message || "Unable to process your request."); }
    finally { setBusy(false); }
  };
  return <main>
    <PageIntro eyebrow="Sip Coffee" title="Newsletter preferences">Manage your newsletter subscription.</PageIntro>
    <div className="public-wrap public-section">
      <form className="public-form-card" onSubmit={submit}>
        {!done && <>{!token && <label>Email address<input type="email" required value={email}
          onChange={(event) => setEmail(event.target.value)} /></label>}
          <button className="public-button" disabled={busy}>{busy ? "Please wait…" : token ? "Confirm unsubscribe" : "Send confirmation link"}</button></>}
        {status && <p role="status" className="public-form-status">{status}</p>}
        <Link to="/" className="text-link">Return home</Link>
      </form>
    </div>
  </main>;
};

export default NewsletterUnsubscribe;
