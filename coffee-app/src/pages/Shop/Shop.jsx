import { Link } from "react-router-dom";
import { FaCartShopping } from "react-icons/fa6";
import PageIntro from "../../components/Public/PageIntro";
import { CoffeeCard } from "../../components/Public/CoffeeCatalog";
import { useCoffeeCatalog } from "../../components/Public/useCoffeeCatalog";
import CoffeeActions from "../../components/Customer/CoffeeActions";
import RecommendedCoffees from "../../components/Customer/RecommendedCoffees";
import { useState } from "react";
import Pagination from "../../components/Public/Pagination";
import { paginate } from "../../utils/pagination";

const Shop = () => {
  const { coffees, status, retry } = useCoffeeCatalog();
  const [page, setPage] = useState(1);
  const results = paginate(coffees, page, 12);
  return <main>
    <PageIntro eyebrow="Coffee shop" title="Shop coffee">Browse available coffees and request a pickup order.</PageIntro>
    <section className="public-wrap public-section">
      <div id="shop-results" className="public-section-heading"><h2>Available coffees</h2>
        <Link className="public-outline" to="/cart"><FaCartShopping /> View cart</Link></div>
      {status === "loading" ? <p className="public-empty">Loading coffees…</p>
        : status === "error" ? <p className="public-empty">Shop unavailable. <button className="text-link" onClick={retry}>Retry</button></p>
        : !coffees.length ? <p className="public-empty">No coffees are available right now.</p>
        : <div className="coffee-grid">{results.items.map(coffee => <CoffeeCard key={coffee._id} coffee={coffee} to={`/shop/${coffee._id}`}>
          <CoffeeActions coffee={coffee} /></CoffeeCard>)}</div>}
      {status === "ready" && <Pagination label="Shop pagination" page={results.page} totalPages={results.totalPages} onPage={next => {
        setPage(next); document.getElementById("shop-results")?.scrollIntoView({ block: "start" });
      }} />}
      <RecommendedCoffees />
    </section>
  </main>;
};

export default Shop;
