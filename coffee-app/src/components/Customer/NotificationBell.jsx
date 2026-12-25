import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FaBell } from "react-icons/fa6";
import { useCustomer } from "./customerContext";

export default function NotificationBell() {
  const { signedIn, overview, markRead } = useCustomer();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const unread = (overview?.notifications || []).filter(item => item.unread).length;
  useEffect(() => {
    if (!open) return;
    const outside = event => { if (!ref.current?.contains(event.target)) setOpen(false); };
    const escape = event => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", outside); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);
  return <div className="nav-cart" ref={ref}>
    <button type="button" className="nav-cart-trigger" aria-label={`Notifications, ${unread} unread`} aria-expanded={open}
      onClick={() => setOpen(value => !value)}><FaBell />{unread > 0 && <span className="nav-cart-badge">{unread}</span>}</button>
    {open && <section className="nav-cart-panel" aria-label="Notifications"><div className="nav-cart-header"><h2>Notifications</h2>
      {unread > 0 && <button type="button" className="text-link" onClick={markRead}>Mark read</button>}</div>
      {!signedIn ? <p> <Link className="text-link" to="/login" onClick={() => setOpen(false)}>Sign in</Link> to see your updates.</p>
        : !overview ? <p>Updates are loading or unavailable.</p>
        : !overview.notifications.length ? <p>No updates yet.</p>
        : <div className="nav-cart-items">{overview.notifications.map(item => <div className="nav-cart-item" key={item.id}>
          <Link to={item.path} onClick={() => setOpen(false)}><strong>{item.unread ? "● " : ""}{item.title}</strong>
            <p>{item.detail} · {new Date(item.date).toLocaleDateString()}</p></Link></div>)}</div>}
    </section>}
  </div>;
}
