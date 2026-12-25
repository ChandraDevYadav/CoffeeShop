import { useState } from "react";
import { FaClock, FaEnvelope, FaMugHot } from "react-icons/fa6";
import { api } from "../../api/client";
import PageIntro from "../../components/Public/PageIntro";

const empty = { name: "", email: "", phone: "", subject: "", message: "" };
const Contact = () => {
  const [form, setForm] = useState(empty);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setStatus("");
    try {
      await api.post("/api/messages/send", form);
      setForm(empty); setStatus("Your message has been received.");
    } catch (error) { setStatus(error.response?.data?.message || error.response?.data?.error || "Unable to send your message. Please try again."); }
    finally { setBusy(false); }
  };
  return <main>
    <PageIntro eyebrow="Get in touch" title="Contact the café">Have a question? Send our team a message.</PageIntro>
    <div className="public-wrap public-section public-form-layout">
      <aside className="public-info-card"><span className="public-icon"><FaMugHot /></span>
        <h2>We’re here to help</h2><p>Send a note about the menu, your visit, or a reservation.</p>
        <div><FaClock /> Mon–Fri · 9:00–19:00</div><div><FaEnvelope /> Message our café team</div>
      </aside>
      <form onSubmit={submit} className="public-form-card">
        <p className="public-eyebrow">Contact form</p><h2>Send a message</h2>
        <div className="public-form-grid">
          {[["name", "Name", "text"], ["email", "Email", "email"], ["phone", "Phone", "tel"], ["subject", "Subject", "text"]].map(([key, label, type]) =>
            <label key={key}>{label}<input type={type} value={form[key]} required maxLength={254}
              onChange={(event) => setForm({ ...form, [key]: event.target.value })} /></label>)}
        </div>
        <label>Message<textarea rows="5" required maxLength={5000} value={form.message}
          onChange={(event) => setForm({ ...form, message: event.target.value })} /></label>
        <button className="public-button" disabled={busy}>{busy ? "Sending…" : "Send message"}</button>
        {status && <p role="status" className="public-form-status">{status}</p>}
      </form>
    </div>
  </main>;
};

export default Contact;
