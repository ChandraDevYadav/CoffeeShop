import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FaArrowRight, FaCartShopping, FaMugHot, FaMinus, FaPlus, FaTrashCan, FaXmark } from "react-icons/fa6";
import { useCart } from "./cartContext";
import { usePrice } from "../Public/currencyContext";
import { imageSource } from "../../utils/imageUtils";

export default function NavbarCart() {
  const { items, quantity } = useCart();
  const price = usePrice();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const container = useRef(null);
  const trigger = useRef(null);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0) / 100;

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const outside = event => { if (!container.current?.contains(event.target)) setOpen(false); };
    const escape = event => {
      if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return <div className="nav-cart" ref={container}>
    <button ref={trigger} type="button" className="nav-cart-trigger" aria-label={`Shopping cart, ${count} ${count === 1 ? "item" : "items"}`}
      aria-expanded={open} aria-controls="navbar-cart-panel" onClick={() => setOpen(value => !value)}>
      <FaCartShopping aria-hidden="true" /><span className="nav-cart-badge" aria-hidden="true">{count}</span>
    </button>
    {open && <section className="nav-cart-panel" id="navbar-cart-panel" aria-label="Cart preview">
      <div className="nav-cart-header"><div><p>YOUR SELECTION</p><h2>Shopping cart</h2></div>
        <button type="button" className="nav-cart-close" aria-label="Close cart preview" onClick={() => { setOpen(false); trigger.current?.focus(); }}><FaXmark /></button></div>
      {items.length ? <>
        <div className="nav-cart-items">{items.map(item => <div className="nav-cart-item" key={item.id}>
          <div className="nav-cart-image">{typeof item.image === "string" && item.image ? <img src={item.image.startsWith("/") ? item.image : imageSource("coffees", item.image)} alt="" /> : <FaMugHot aria-hidden="true" />}</div>
          <div className="nav-cart-item-info"><Link to={`/shop/${item.id}`} onClick={() => setOpen(false)}>{item.name}</Link>
            <span>{price(item.price)}</span><div className="nav-cart-stepper">
              <button type="button" aria-label={`Decrease ${item.name} quantity`} onClick={() => quantity(item.id, item.quantity - 1)}><FaMinus /></button>
              <span>{item.quantity}</span>
              <button type="button" disabled={item.quantity >= 20} aria-label={`Increase ${item.name} quantity`} onClick={() => quantity(item.id, item.quantity + 1)}><FaPlus /></button>
            </div></div>
          <button type="button" className="nav-cart-remove" aria-label={`Remove ${item.name}`} onClick={() => quantity(item.id, 0)}><FaTrashCan /></button>
        </div>)}</div>
        <div className="nav-cart-total"><span>Subtotal</span><strong>{price(subtotal)}</strong></div>
        <Link to="/cart" className="public-button nav-cart-checkout" onClick={() => setOpen(false)}>View cart & checkout <FaArrowRight /></Link>
      </> : <div className="nav-cart-empty"><FaMugHot aria-hidden="true" /><strong>Your cart is empty</strong>
        <p>Explore our coffee selection to get started.</p>
        <Link to="/shop" className="public-button" onClick={() => setOpen(false)}>Browse coffees <FaArrowRight /></Link></div>}
    </section>}
  </div>;
}
