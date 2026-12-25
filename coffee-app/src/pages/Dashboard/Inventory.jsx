import { useEffect, useState } from "react";
import { api } from "../../api/client";
import WorkspaceHero from "../../components/Workspace/WorkspaceHero";
import Pagination from "../../components/Public/Pagination";
import { paginate } from "../../utils/pagination";

export default function Inventory() {
  const [rows, setRows] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [status, setStatus] = useState("Loading inventory…");
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(1);
  const results = paginate(rows, page, 12);
  useEffect(() => {
    const controller = new AbortController();
    api.get("/api/customer/inventory", { signal: controller.signal }).then(({ data }) => {
      setRows(data); setDrafts(Object.fromEntries(data.map(row => [row._id, row.stock == null ? "" : String(row.stock)]))); setStatus("");
    }).catch(() => { if (!controller.signal.aborted) setStatus("Unable to load inventory."); });
    return () => controller.abort();
  }, []);
  const save = async id => {
    const raw = drafts[id].trim();
    const stock = raw === "" ? null : Number(raw);
    if (stock !== null && (!Number.isSafeInteger(stock) || stock < 0 || stock > 1000000)) { setStatus("Enter a whole number from 0 to 1,000,000."); return; }
    setBusy(true); setStatus("");
    try {
      await api.patch(`/api/customer/inventory/${id}`, { stock });
      setRows(current => current.map(row => row._id === id ? { ...row, stock } : row));
      setStatus("Stock updated.");
    } catch (error) { setStatus(error.response?.data?.message || "Unable to update stock."); }
    finally { setBusy(false); }
  };
  return <main className="workspace"><div className="workspace-inner">
    <WorkspaceHero eyebrow="Sip Coffee · Stock" title="Inventory">Set available quantities. Leave a quantity blank for unlimited stock.</WorkspaceHero>
    {status && <p role="status" className="ws-panel my-4 p-3">{status}</p>}
    <section className="ws-panel mt-6 p-5">{results.items.map(row => <div className="inventory-row" key={row._id}>
      <div><strong>{row.name}</strong><p>{row.stock == null ? "Unlimited" : row.stock === 0 ? "Sold out" : `${row.stock} in stock`}</p></div>
      <label>Quantity<input className="ws-input" type="number" min="0" max="1000000" step="1" value={drafts[row._id] ?? ""}
        onChange={event => setDrafts(current => ({ ...current, [row._id]: event.target.value }))} /></label>
      <button className="ws-button ws-secondary" disabled={busy} onClick={() => save(row._id)}>Save stock</button>
    </div>)}
      <Pagination label="Inventory pagination" page={results.page} totalPages={results.totalPages} onPage={setPage} />
    </section>
  </div></main>;
}
