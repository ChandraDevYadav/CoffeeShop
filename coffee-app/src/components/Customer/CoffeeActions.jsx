import { FaCartPlus, FaCheck, FaHeart, FaRegHeart, FaScaleBalanced } from "react-icons/fa6";
import { useCustomer } from "./customerContext";
import { useCart } from "../Cart/cartContext";
import { useState } from "react";

export default function CoffeeActions({ coffee, showQuickAdd = true }) {
  const { favorites, toggleFavorite, compare, toggleCompare } = useCustomer();
  const { add, items } = useCart();
  const [added, setAdded] = useState(false);
  const favorite = favorites.includes(coffee._id);
  const comparing = compare.includes(coffee._id);
  const soldOut = coffee.available === false || coffee.stock === 0;
  const atLimit = coffee.stock != null && (items.find(item => item.id === coffee._id)?.quantity || 0) >= coffee.stock;
  return <div className="coffee-actions">
    {showQuickAdd && <button type="button" className="coffee-quick-add" disabled={soldOut || atLimit} onClick={() => { add(coffee); setAdded(true); }}>
      {added ? <FaCheck /> : <FaCartPlus />} {soldOut ? "Sold out" : atLimit ? "Stock limit" : added ? "Add another" : "Quick add"}</button>}
    <button type="button" aria-label={`${favorite ? "Remove" : "Save"} ${coffee.name} ${favorite ? "from" : "to"} favorites`}
      aria-pressed={favorite} onClick={() => toggleFavorite(coffee._id)}>{favorite ? <FaHeart /> : <FaRegHeart />}</button>
    <button type="button" aria-label={`Compare ${coffee.name}`} aria-pressed={comparing}
      onClick={() => toggleCompare(coffee._id)}><FaScaleBalanced /></button>
  </div>;
}
