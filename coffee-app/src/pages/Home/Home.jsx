import { Link } from "react-router-dom";
import { FaArrowRight, FaCalendarCheck, FaMugHot, FaHeart } from "react-icons/fa6";
import Carousel from "../../components/Crousel/Crousel";
import { CoffeeCard } from "../../components/Public/CoffeeCatalog";
import { useCoffeeCatalog } from "../../components/Public/useCoffeeCatalog";
import NewsletterSignup from "../../components/Public/NewsletterSignup";
import ExplorePages from "../../components/Public/ExplorePages";

const Home = () => {
  const { coffees, sample, status } = useCoffeeCatalog();
  return <main className="customer-home">
    <div className="public-wrap home-hero"><Carousel /></div>
    <div className="public-wrap">
      <section className="home-highlights" aria-label="Café highlights">
        {[[FaMugHot, "Coffee crafted with care", "Explore our café menu", "/menu"],
          [FaCalendarCheck, "Plan your visit", "Reserve a table", "/booktable"],
          [FaHeart, "Get to know us", "Discover Sip Coffee", "/about"]].map(([Icon, title, text, path]) =>
          <Link to={path} key={path} className="home-highlight"><span className="public-icon"><Icon /></span>
            <span><strong>{title}</strong><small>{text}</small></span><FaArrowRight className="highlight-arrow" /></Link>)}
      </section>
      <section className="public-section">
        <div className="public-section-heading"><div><p className="public-eyebrow">From the coffee bar</p>
          <h2>Explore the coffee menu</h2></div>
          <Link to="/menu" className="public-outline">View full menu <FaArrowRight /></Link></div>
        {sample && <p className="catalog-note">Live menu unavailable. Showing illustrative café classics.</p>}
        {status === "loading" && <p className="catalog-note">Loading the coffee menu…</p>}
        {status === "ready" && !coffees.length && <p className="catalog-note">The coffee menu will be available soon.</p>}
        <div className="coffee-grid">{coffees.slice(0, 4).map((coffee, index) => coffee._id
            ? <CoffeeCard key={coffee._id} coffee={coffee} to={`/shop/${coffee._id}`} />
          : <CoffeeCard key={coffee.name || index} coffee={coffee} />)}</div>
      </section>
      <section className="home-story">
        <img src="/crousel2.jpg" alt="Coffee at the café" loading="lazy" />
        <div><p className="public-eyebrow">Our café</p><h2>A place for your coffee moment.</h2>
          <p>Explore the story behind Sip Coffee and plan your next visit.</p>
          <Link to="/about" className="public-button">Discover our story <FaArrowRight /></Link></div>
      </section>
      <ExplorePages />
      <NewsletterSignup />
    </div>
  </main>;
};

export default Home;
