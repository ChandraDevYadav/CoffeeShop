 
import { useEffect, useState } from "react";
import { CartContext } from "./cartContext";

const storageKey = "sip-coffee-cart";
const readCart = () => {
  try {
    const items = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(items) ? items.filter((item) => item && typeof item.id === "string" &&
      /^[a-f\d]{24}$/i.test(item.id) && typeof item.name === "string" &&
      Number.isFinite(item.price) && item.price >= 0 && Number.isInteger(item.quantity) &&
      item.quantity > 0 && item.quantity <= 20).slice(0, 30) : [];
  } catch { return []; }
};

const CartProvider = ({ children }) => {
  const [items, setItems] = useState(readCart);
  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(items)); } catch { /* Storage may be unavailable */ }
  }, [items]);
  const add = (coffee, quantity = 1) => setItems((previous) => {
    const existing = previous.find((item) => item.id === coffee._id);
    const count = Math.max(1, Math.min(20, Math.floor(quantity) || 1));
    if (existing) return previous.map((item) => item.id === coffee._id
      ? { ...item, price: coffee.newPrice, quantity: Math.min(20, item.quantity + count) } : item);
    if (previous.length >= 30) return previous;
    return [...previous, { id: coffee._id, name: coffee.name, price: coffee.newPrice, quantity: count,
      image: Array.isArray(coffee.images) ? coffee.images[0] : undefined }];
  });
  const quantity = (id, count) => setItems((previous) => count <= 0 ? previous.filter((item) => item.id !== id)
    : previous.map((item) => item.id === id ? { ...item, quantity: Math.min(20, Math.floor(count)) } : item));
  return <CartContext.Provider value={{ items, add, quantity, clear: () => setItems([]), replace: setItems }}>
    {children}
  </CartContext.Provider>;
};

export default CartProvider;
