import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import WorkspaceHero from "../components/Workspace/WorkspaceHero";
import Pagination from "../components/Public/Pagination";

const nextStatuses = { pending: ["confirmed", "cancelled"], confirmed: ["completed", "cancelled"],
  completed: [], cancelled: [] };

const AllBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("all");
  const [refresh, setRefresh] = useState(0);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api.get("/api/bookings", { params: { page, status: filter === "all" ? undefined : filter }, signal: controller.signal }).then(({ data }) => {
      const lastPage = Math.max(1, Math.ceil(data.total / 25));
      if (page > lastPage) { setPage(lastPage); return; }
      setBookings(data.bookings); setTotal(data.total); setLoading(false);
    }).catch(() => {
      if (!controller.signal.aborted) { setError("Unable to load bookings."); setLoading(false); }
    });
    return () => controller.abort();
  }, [refresh, page, filter]);
  const update = async (id, status) => {
    setBusy(true); setError("");
    try {
      const { data } = await api.patch(`/api/bookings/${id}/status`, { status });
      if (filter !== "all") { setLoading(true); setRefresh(value => value + 1); }
      else setBookings((previous) => previous.map((booking) => booking._id === id ? data : booking));
    } catch (err) { setError(err.response?.data?.message || "Unable to update reservation."); }
    finally { setBusy(false); }
  };
  const visible = bookings;
  const changePage = next => { setLoading(true); setPage(next); };
  return <main className="workspace"><div className="workspace-inner">
    <WorkspaceHero eyebrow="Sip Coffee · Reservations" title="Table bookings">
      Review guest requests and manage each reservation.
    </WorkspaceHero>
    <section className="ws-panel mt-6 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <label>Filter status <select className="ws-input" value={filter} onChange={(event) => {
          setLoading(true); setPage(1); setFilter(event.target.value);
        }}>
          {["all", ...Object.keys(nextStatuses)].map((status) => <option key={status}>{status}</option>)}
        </select></label>
        <Link className="ws-button ws-secondary" to="/manage?collection=bookings">Edit booking records</Link>
      </div>
      {error && <p role="alert">{error} <button className="ws-button ws-secondary" onClick={() => {
        setError(""); setLoading(true); setRefresh((value) => value + 1);
      }}>Reload</button></p>}
      {loading ? <p role="status">Loading bookings…</p> : !visible.length ? <p className="ws-empty">No matching bookings.</p> :
        visible.map((booking) => <article className="order-record" key={booking._id}>
          <h2>{booking.name} · {booking.status || "pending"}</h2>
          <p>{new Date(booking.date).toLocaleString()} · {booking.guests} guests</p>
          <p>{booking.email} · {booking.phone}</p>
          <div className="flex flex-wrap gap-2">{nextStatuses[booking.status || "pending"]?.map((status) =>
            <button className="ws-button ws-secondary" disabled={busy} key={status}
              onClick={() => update(booking._id, status)}>{status}</button>)}</div>
        </article>)}
      {!loading && <Pagination label="Booking pagination" page={page} totalPages={Math.ceil(total / 25)} onPage={changePage} />}
    </section>
  </div></main>;
};

export default AllBookings;
