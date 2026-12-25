import { Link } from "react-router-dom";
import PageIntro from "../../components/Public/PageIntro";
import { CoffeeCard } from "../../components/Public/CoffeeCatalog";
import { useCoffeeCatalog } from "../../components/Public/useCoffeeCatalog";
import { useCustomer } from "../../components/Customer/customerContext";
import { usePrice } from "../../components/Public/currencyContext";
import CoffeeActions from "../../components/Customer/CoffeeActions";
import { useState } from "react";
import Pagination from "../../components/Public/Pagination";
import { paginate } from "../../utils/pagination";

export default function CustomerCollections({ mode }) {
  const { favorites, compare, toggleCompare } = useCustomer();
  const { coffees, status, retry } = useCoffeeCatalog();
  const price = usePrice();
  const comparing = mode === "compare";
  const ids = comparing ? compare : favorites;
  const selected = ids.map(id => coffees.find(coffee => coffee._id === id)).filter(Boolean);
  const [page, setPage] = useState(1);
  const results = paginate(selected, page, 12);
  return <main><PageIntro eyebrow="Your coffee space" title={comparing ? "Compare coffees" : "Favorite coffees"}>
    {comparing ? "Compare up to four coffees side by side." : "Your saved coffees, ready whenever you are."}</PageIntro>
    <section className="public-wrap public-section">
      <div className="public-section-heading"><h2>{comparing ? "Comparison" : "Saved selection"}</h2>
        <Link className="public-outline" to={comparing ? "/favorites" : "/compare"}>{comparing ? "Favorites" : `Compare (${compare.length})`}</Link></div>
      {status === "loading" ? <p role="status">Loading coffees…</p> : status === "error" ? <p>Unable to load coffees. <button className="text-link" onClick={retry}>Retry</button></p>
        : !selected.length ? <p className="public-empty">{comparing ? "Select coffees using the compare button." : "Save coffees using the heart button."} <Link className="text-link" to="/shop">Browse coffees</Link></p>
        : comparing ? <div className="coffee-compare-grid">{selected.map(coffee => <article key={coffee._id} className="coffee-compare-card">
          <CoffeeCard coffee={coffee} to={`/shop/${coffee._id}`} />
          <dl className="coffee-compare-details"><dt>Price</dt><dd>{price(coffee.newPrice)}</dd><dt>Tags</dt><dd>{coffee.types?.join(" · ")}</dd>
            <dt>Rating</dt><dd>{coffee.reviewSummary?.average || "No ratings"}</dd><dt>Stock</dt><dd>{coffee.stock == null ? "Available" : coffee.stock}</dd></dl>
          <button className="text-link" onClick={() => toggleCompare(coffee._id)}>Remove from comparison</button>
          <CoffeeActions coffee={coffee} /></article>)}</div>
        : <div className="coffee-grid">{results.items.map(coffee => <CoffeeCard key={coffee._id} coffee={coffee} to={`/shop/${coffee._id}`}>
          <CoffeeActions coffee={coffee} /></CoffeeCard>)}</div>}
      {!comparing && <Pagination label="Favorite coffee pagination" page={results.page} totalPages={results.totalPages} onPage={setPage} />}
    </section></main>;
}
