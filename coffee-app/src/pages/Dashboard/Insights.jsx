import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import { usePrice } from "../../components/Public/currencyContext";

const Insights = () => {
  const price = usePrice();
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api.get("/api/dashboard/insights", { signal: controller.signal }).then((result) => setData(result.data))
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [attempt]);
  const maximum = Math.max(1, ...(data?.days || []).map((day) => day.count));
  return <section className="ws-panel mt-8 p-5 sm:p-7">
    <p className="ws-section-label">Operations</p>
    <h2 className="ws-panel-title">Activity insights</h2>
    {error ? <p role="alert">Unable to load insights. <button className="underline" onClick={() => {
      setError(false); setAttempt((value) => value + 1);
    }}>Retry</button></p> : !data ? <p role="status">Loading insights…</p> : <div className="grid gap-6 md:grid-cols-2">
      <div><h3 className="mt-3 font-semibold">Pickup requests · last 7 days (UTC)</h3>
        <ul className="mt-3 space-y-2">{data.days.map((day) => <li key={day.date} className="flex items-center gap-3">
          <span className="text-xs">{day.date.slice(5)}</span>
          <span className="h-3 flex-1 overflow-hidden rounded-full bg-[#eee3d9]" aria-hidden="true">
            <span className="block h-full rounded-full bg-[#935d40]" style={{ width: `${day.count / maximum * 100}%` }} />
          </span><span className="text-sm font-semibold">{day.count}</span>
        </li>)}</ul>
        <Link to="/orders" className="mt-3 inline-block text-sm font-semibold underline">Manage orders</Link>
      </div>
      <div><h3 className="mt-3 font-semibold">Upcoming reservations by status</h3>
        {Object.keys(data.bookingStatuses).length ? <ul className="mt-3 space-y-1">
          {Object.entries(data.bookingStatuses).map(([status, count]) => <li key={status}>{status} · {count}</li>)}
        </ul> : <p className="mt-3">No upcoming reservations.</p>}
        <Link to="/all-booking" className="mt-3 inline-block text-sm font-semibold underline">Manage reservations</Link>
      </div>
      <div><h3 className="mt-3 font-semibold">Paid revenue · last 30 days</h3>
        {data.revenue?.length ? <ul className="mt-3 space-y-1">{data.revenue.map(row => <li key={`${row.currency}-${row.method}`}>
          {row.method?.replaceAll("_", " ")} · {price(row.total, row.currency)} · {row.count} orders</li>)}</ul>
          : <p className="mt-3">No paid orders in this period.</p>}
      </div>
    </div>}
  </section>;
};

export default Insights;
