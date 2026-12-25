import { Link, useLocation } from "react-router-dom";
import { FaScaleBalanced } from "react-icons/fa6";
import { useCustomer } from "./customerContext";

export default function CompareBar() {
  const { compare, clearCompare } = useCustomer();
  const { pathname } = useLocation();
  if (!compare.length || ["/compare", "/cart", "/login", "/register"].includes(pathname)) return null;
  return <aside className="compare-bar" aria-label="Coffee comparison"><span><FaScaleBalanced /> {compare.length} selected</span>
    <Link to="/compare" className="public-button">Compare</Link>
    <button type="button" onClick={clearCompare}>Clear</button></aside>;
}
