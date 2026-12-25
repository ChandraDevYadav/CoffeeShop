import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import PageIntro from "../../components/Public/PageIntro";
import { usePrice } from "../../components/Public/currencyContext";
import { useCart } from "../../components/Cart/cartContext";
import { useCustomer } from "../../components/Customer/customerContext";
import OrderTimeline from "../../components/Customer/OrderTimeline";
import Pagination from "../../components/Public/Pagination";
import { paginate } from "../../utils/pagination";

const Activity = () => {
  const price = usePrice();
  const { add } = useCart();
  const { refresh } = useCustomer();
  const [reorderStatus, setReorderStatus] = useState("");
  const reorder = async order => {
    setReorderStatus("");
    try {
      const { data } = await api.get("/api/coffees");
      const matches = order.items.map(item => ({ item, coffee: data.find(coffee => coffee._id === item.coffeeId) }));
      if (matches.some(({ item, coffee }) => !coffee || coffee.available === false || coffee.stock === 0 ||
        (coffee.stock != null && coffee.stock < item.quantity))) {
        setReorderStatus("An item is unavailable or has insufficient stock. Browse the shop to choose replacements."); return;
      }
      matches.forEach(({ item, coffee }) => add(coffee, item.quantity));
      setReorderStatus("Added to your cart at current prices.");
    } catch { setReorderStatus("Unable to check current coffee availability."); }
  };
  const [bookings, setBookings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [bookingPage, setBookingPage] = useState(1);
  const [orderPage, setOrderPage] = useState(1);
  const bookingResults = paginate(bookings, bookingPage, 8);
  const orderResults = paginate(orders, orderPage, 8);
  const [state, setState] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      api.get("/api/bookings/mine", { signal: controller.signal }),
      api.get("/api/orders/mine", { signal: controller.signal }),
    ]).then(([bookingResult, orderResult]) => {
      setBookings(bookingResult.data); setOrders(orderResult.data); setState("ready");
    }).catch(() => { if (!controller.signal.aborted) setState("error"); });
    return () => controller.abort();
  }, [attempt]);
  return <main>
    <PageIntro eyebrow="Your account" title="My activity">Track reservations and pickup requests made while signed in.</PageIntro>
    <div className="public-wrap public-section">
      {state === "loading" && <p role="status">Loading activity…</p>}
      {state === "error" && <div role="alert" className="public-empty">Unable to load activity.{" "}
        <button className="text-link" onClick={() => { setState("loading"); setAttempt(attempt + 1); }}>Retry</button>{" · "}
        <Link className="text-link" to="/login">Sign in</Link></div>}
      {state === "ready" && <div className="public-form-layout">
        <section className="public-form-card"><h2>Reservations</h2>
          {!bookings.length && <p>No reservations yet. <Link className="text-link" to="/booktable">Book a table</Link></p>}
          {bookingResults.items.map((booking) => <article className="story-comment" key={booking._id}>
            <strong>{new Date(booking.date).toLocaleString()}</strong>
            <p>{booking.guests} guests · {booking.status || "pending"}</p>
          </article>)}
          <Pagination label="My reservation pagination" page={bookingResults.page} totalPages={bookingResults.totalPages} onPage={setBookingPage} />
        </section>
        <section className="public-form-card"><h2>Orders</h2>
          {reorderStatus && <p role="status">{reorderStatus} <Link className="text-link" to="/cart">View cart</Link></p>}
          {!orders.length && <p>No orders yet. <Link className="text-link" to="/shop">Browse coffee</Link></p>}
          {orderResults.items.map((order) => <article className="story-comment" key={order._id}>
            <strong>{new Date(order.createdAt).toLocaleString()} · {order.status}</strong>
            <p>{order.fulfillment === "delivery" ? "Delivery" : "Café pickup"} · {order.payment?.method?.replaceAll("_", " ") || "cash on pickup"} · {order.payment?.status || "unpaid"}</p>
            <OrderTimeline order={order} />
            {order.items.map((item) => <p key={item.coffeeId}>{item.quantity} × {item.name}</p>)}
            <p>Total {price(order.total, order.payment?.currency)}</p>
            {order.status === "completed" && <button className="text-link" onClick={() => { reorder(order); refresh(); }}>Reorder</button>}
          </article>)}
          <Pagination label="My order pagination" page={orderResults.page} totalPages={orderResults.totalPages} onPage={setOrderPage} />
        </section>
      </div>}
    </div>
  </main>;
};

export default Activity;
