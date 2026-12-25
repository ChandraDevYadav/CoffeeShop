import { useState } from "react";
import { api } from "../../api/client";
import { FaEnvelope, FaArrowRight } from "react-icons/fa6";
import { Link } from "react-router-dom";

const NewsletterSignup = () => {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true); setStatus("");
    try {
      await api.post("/api/newsletter/subscribe", { email });
      setStatus("Thank you. Your subscription request has been received.");
      setEmail("");
    } catch (error) {
      setStatus(error.response?.data?.message || "Unable to subscribe. Please try again.");
    } finally { setBusy(false); }
  };
  return <section className="public-newsletter">
    <div className="public-newsletter-copy"><span className="public-icon"><FaEnvelope /></span>
      <div><p className="public-eyebrow">The Sip letter</p><h2>Coffee news, in your inbox.</h2>
        <p>Sign up for café updates and new menu announcements.</p></div>
    </div>
    <form onSubmit={submit} className="public-subscribe">
      <label className="sr-only" htmlFor="newsletter-email">Email address</label>
      <input id="newsletter-email" type="email" placeholder="Your email address" value={email}
        onChange={(event) => setEmail(event.target.value)} required maxLength={254} />
      <button className="public-button" disabled={busy}>{busy ? "Signing up…" : "Subscribe"} <FaArrowRight /></button>
      {status && <p role="status">{status}</p>}
      <Link to="/newsletter/unsubscribe" className="text-link text-sm">Unsubscribe</Link>
    </form>
  </section>;
};

export default NewsletterSignup;
