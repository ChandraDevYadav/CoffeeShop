import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FaArrowRight, FaArrowDownWideShort, FaChevronDown, FaFire, FaLayerGroup, FaMagnifyingGlass, FaMugHot, FaSliders, FaSnowflake, FaSeedling } from "react-icons/fa6";
import PageIntro from "../../components/Public/PageIntro";
import { CoffeeCard } from "../../components/Public/CoffeeCatalog";
import { useCoffeeCatalog } from "../../components/Public/useCoffeeCatalog";
import { coffeeFilterGroups, filterCoffees } from "../../utils/coffeeFilters";
import CoffeeActions from "../../components/Customer/CoffeeActions";
import Pagination from "../../components/Public/Pagination";
import { paginate } from "../../utils/pagination";

const groupIcons = { style: FaMugHot, temperature: FaSnowflake, roast: FaFire, format: FaSeedling };
const emptyFilters = { style: "", temperature: "", roast: "", format: "" };

const Menu = () => {
  const { coffees, status, sample, retry } = useCoffeeCatalog();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState(emptyFilters);
  const [sort, setSort] = useState("featured");
  const [expanded, setExpanded] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const resultsRef = useRef(null);
  const groups = useMemo(() => coffeeFilterGroups(coffees), [coffees]);
  const visible = useMemo(() => filterCoffees(coffees, query, filters, sort), [coffees, query, filters, sort]);
  const current = paginate(visible, page, pageSize);
  const activeCount = Object.values(filters).filter(Boolean).length;
  const reset = () => { setFilters(emptyFilters); setQuery(""); setPage(1); };
  const changePage = next => {
    setPage(next);
    resultsRef.current?.focus({ preventScroll: true });
    resultsRef.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
  return <main>
    <PageIntro eyebrow="The coffee bar" title="Our coffee menu">Find a favorite, from rich espresso to smooth iced coffee.</PageIntro>
    <section className="public-wrap public-section">
      <div className="public-section-heading"><div><p className="public-eyebrow">Browse the menu</p><h2>Coffee selection</h2></div>
        <Link to="/booktable" className="public-outline">Book a table <FaArrowRight /></Link></div>
      <section className="coffee-filter-panel" aria-label="Coffee filters">
        <div className="coffee-filter-top">
          <label className="coffee-filter-search"><FaMagnifyingGlass aria-hidden="true" />
            <input value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} placeholder="Search coffee, roast or style…" aria-label="Search coffees" />
            {query && <button type="button" onClick={() => { setQuery(""); setPage(1); }} aria-label="Clear search">×</button>}</label>
          <label className="coffee-filter-sort"><FaArrowDownWideShort aria-hidden="true" /><span>Sort by</span>
            <select value={sort} onChange={event => { setSort(event.target.value); setPage(1); }}>
              <option value="featured">Featured</option><option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option><option value="name">Name: A–Z</option>
              <option value="rating">Highest rated</option>
            </select></label>
        </div>
        <div className="coffee-filter-heading">
          <button type="button" className="coffee-filter-toggle" aria-expanded={expanded} aria-controls="coffee-filter-groups"
            onClick={() => setExpanded(value => !value)}><FaSliders aria-hidden="true" /> Refine selection
            {activeCount > 0 && <span className="coffee-filter-count">{activeCount}</span>}
            <FaChevronDown className={expanded ? "is-open" : ""} aria-hidden="true" /></button>
          {(activeCount > 0 || query) && <button type="button" className="coffee-filter-reset" onClick={reset}>Clear all</button>}
        </div>
        {expanded && <div className="coffee-filter-groups" id="coffee-filter-groups">
          {groups.map(({ id, label, options }) => {
            const Icon = groupIcons[id];
            return <fieldset className={`coffee-filter-group coffee-filter-${id}`} key={id}>
              <legend><Icon aria-hidden="true" />{label}</legend>
              <div className="coffee-filter-chips">
                <button type="button" aria-pressed={!filters[id]} onClick={() => { setFilters(current => ({ ...current, [id]: "" })); setPage(1); }}>Any</button>
                {options.map(option => <button type="button" key={option} aria-pressed={filters[id] === option}
                  onClick={() => { setFilters(current => ({ ...current, [id]: current[id] === option ? "" : option })); setPage(1); }}>{option}</button>)}
              </div>
            </fieldset>;
          })}
        </div>}
      </section>
      <div className="catalog-results-heading" ref={resultsRef} tabIndex={-1}>
        {status === "ready" && <><p className="coffee-results-count" aria-live="polite"><FaLayerGroup aria-hidden="true" />
          Showing <strong>{current.start}–{current.end}</strong> of {visible.length} coffees</p>
          <label className="catalog-page-size">Per page <select value={pageSize} onChange={event => { setPageSize(Number(event.target.value)); setPage(1); }}>
            <option value={12}>12</option><option value={24}>24</option><option value={48}>48</option>
          </select></label></>}
      </div>
      {sample && <p className="catalog-note">Live menu unavailable. Showing illustrative café classics.
        {status === "error" && <button onClick={retry} className="text-link">Retry</button>}</p>}
      {status === "loading" ? <p className="public-empty">Loading coffee menu…</p>
        : visible.length ? <div className="coffee-grid">{current.items.map((coffee, index) => coffee._id
          ? <CoffeeCard key={coffee._id} coffee={coffee} to={`/shop/${coffee._id}`}><CoffeeActions coffee={coffee} /></CoffeeCard>
          : <CoffeeCard key={coffee.name || index} coffee={coffee} />)}</div>
        : <div className="public-empty">{coffees.length ? "No coffees match your filters." : "No coffees are published yet."}
          {coffees.length > 0 && <button type="button" className="text-link" onClick={reset}>Clear filters</button>}</div>}
      {status === "ready" && <Pagination label="Coffee menu pagination" page={current.page} totalPages={current.totalPages} onPage={changePage} />}
    </section>
  </main>;
};

export default Menu;
