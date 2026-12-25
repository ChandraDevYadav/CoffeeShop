import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import WorkspaceHero from "../../components/Workspace/WorkspaceHero";

const Campaigns = () => {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async event => {
    event.preventDefault(); setBusy(true); setStatus("");
    try {
      const { data } = await api.post("/api/newsletter/campaigns/draft", { subject, message });
      setStatus("Provider draft created. Reference " + data.id + ". Review it in Resend before sending.");
    } catch (error) { setStatus(error.response?.data?.message || "Unable to create draft."); }
    finally { setBusy(false); }
  };
  return <main className="workspace"><div className="workspace-inner">
    <WorkspaceHero eyebrow="Sip Coffee · Newsletter" title="Campaign draft">Prepare a draft in your configured Resend segment.</WorkspaceHero>
    <form className="ws-panel mt-6 space-y-4 p-5" onSubmit={submit}>
      <label className="block">Subject<input className="ws-input" required maxLength={150} value={subject}
        onChange={event => setSubject(event.target.value)} /></label>
      <label className="block">Message<textarea className="ws-input" required maxLength={20000} rows={10} value={message}
        onChange={event => setMessage(event.target.value)} /></label>
      <p>Review the segment and draft in Resend before sending.</p>
      <button className="ws-button ws-primary" disabled={busy}>{busy ? "Creating…" : "Create provider draft"}</button>
      {status && <p role="status">{status}</p>}
      <Link to="/manage?collection=subscribers" className="underline">Manage subscribers</Link>
    </form>
  </div></main>;
};
export default Campaigns;
