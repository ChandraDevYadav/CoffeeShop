import { useEffect, useState } from "react";
import { api } from "../../api/client";
import WorkspaceHero from "../../components/Workspace/WorkspaceHero";
import { usePrice } from "../../components/Public/currencyContext";
import Pagination from "../../components/Public/Pagination";

const nextStatuses = { pending: ["confirmed", "cancelled"], confirmed: ["ready", "cancelled"],
  ready: ["completed", "cancelled"], out_for_delivery: ["completed", "cancelled"], completed: [], cancelled: [] };

const Orders = () => {
  const price = usePrice();
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ orders: [], total: 0 });
  const [refresh, setRefresh] = useState(0);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api.get("/api/orders", { params: { page }, signal: controller.signal }).then(({ data: result }) => setData(result))
      .catch(() => { if (!controller.signal.aborted) setStatus("Unable to load orders."); });
    return () => controller.abort();
  }, [page, refresh]);
  const update = async (id, next) => {
    setBusy(true); setStatus("");
    try {
      await api.patch(`/api/orders/${id}/status`, { status: next });
      setStatus("Order updated."); setRefresh((value) => value + 1);
    } catch (error) { setStatus(error.response?.data?.message || "Unable to update order."); }
    finally { setBusy(false); }
  };
  const collect = async id => {
    if (!window.confirm("Confirm that cash was received?")) return;
    setBusy(true); setStatus("");
    try {
      await api.patch(`/api/orders/${id}/collect-cash`);
      setStatus("Cash collection recorded."); setRefresh(value => value + 1);
    } catch (error) { setStatus(error.response?.data?.message || "Unable to record cash collection."); }
    finally { setBusy(false); }
  };
  const verify = async id => {
    setBusy(true); setStatus("");
    try {
      const { data } = await api.post(`/api/orders/${id}/verify-payment`);
      setStatus("Payment status · " + data.payment); setRefresh(value => value + 1);
    } catch (error) { setStatus(error.response?.data?.message || "Unable to verify payment."); }
    finally { setBusy(false); }
  };
  return <main className="workspace"><div className="workspace-inner">
    <WorkspaceHero eyebrow="Sip Coffee · Orders" title="Customer orders">Review pickup and delivery orders and update their progress.</WorkspaceHero>
    {status && <p role="status" className="ws-panel my-4 p-3">{status}</p>}
    <section className="ws-panel mt-6 p-5">
      {!data.orders.length ? <p className="ws-empty">No orders to display.</p> : data.orders.map((order) =>
        <article className="order-record" key={order._id}>
          <div><h2>{order.customerName} · {order.status}</h2><p>{order.email} · {new Date(order.createdAt).toLocaleString()}</p></div>
          <ul>{order.items.map((item) => <li key={item.coffeeId}>{item.quantity} × {item.name} · {price(item.unitPrice, order.payment?.currency)}</li>)}</ul>
          <strong>Total {price(order.total, order.payment?.currency)}</strong>{order.notes && <p>Notes: {order.notes}</p>}
          <p>{order.fulfillment === "delivery" ? "Delivery" : "Café pickup"} · {order.payment?.method?.replaceAll("_", " ") || "cash on pickup"}</p>
          {order.fulfillment === "delivery" && order.deliveryAddress && <p>
            {[order.deliveryAddress.line1, order.deliveryAddress.city, order.deliveryAddress.postalCode, order.deliveryAddress.country].filter(Boolean).join(", ")}
            {" · "}{order.deliveryAddress.phone}</p>}
          <p>Payment · {order.payment?.status || "unpaid"} {order.payment?.currency?.toUpperCase() || ""}</p>
          {["paypal", "esewa", "khalti"].includes(order.payment?.method) && order.payment?.status === "unpaid" &&
            <button className="ws-button ws-secondary" disabled={busy} onClick={() => verify(order._id)}>Check gateway payment</button>}
          {["cash_on_delivery", "cash_on_pickup"].includes(order.payment?.method) && order.payment?.status === "unpaid" &&
            !["cancelled", "completed"].includes(order.status) &&
            <button className="ws-button ws-secondary" disabled={busy} onClick={() => collect(order._id)}>Record cash received</button>}
          {order.payment?.status === "paid" && order.status === "cancelled" && <p role="alert">Review refund in Stripe.</p>}
          <div className="flex flex-wrap gap-2">{(order.status === "ready" && order.fulfillment === "delivery"
            ? ["out_for_delivery", "cancelled"] : nextStatuses[order.status])?.map((next) =>
            <button disabled={busy} className="ws-button ws-secondary" key={next} onClick={() => update(order._id, next)}>{next}</button>)}</div>
        </article>)}
      <Pagination label="Order pagination" page={page} totalPages={Math.ceil(data.total / 25)} onPage={setPage} />
    </section>
  </div></main>;
};

export default Orders;
