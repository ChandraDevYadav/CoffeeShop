import { Link } from "react-router-dom";
import { FaArrowRight, FaBookOpen, FaCamera, FaUsers, FaCircleQuestion, FaBagShopping, FaBellConcierge } from "react-icons/fa6";
import { exploreLinks } from "./customerLinks";

const icons = { "/blogs": FaBookOpen, "/gallery": FaCamera, "/service": FaBellConcierge,
  "/team": FaUsers, "/faq": FaCircleQuestion, "/shop": FaBagShopping };
const pages = [
  { label: "Blog", path: "/blogs", description: "Read the latest café stories." },
  ...exploreLinks,
];

const ExplorePages = () => <section className="public-section explore-pages">
  <div className="public-section-heading"><div><p className="public-eyebrow">Around Sip Coffee</p>
    <h2>Explore the café</h2></div></div>
  <div className="explore-grid">{pages.map(({ label, path, description }) => {
    const Icon = icons[path];
    return <Link key={path} to={path} className="home-highlight">
      <span className="public-icon"><Icon aria-hidden="true" /></span>
      <span><strong>{label}</strong><small>{description}</small></span>
      <FaArrowRight className="highlight-arrow" aria-hidden="true" />
    </Link>;
  })}</div>
</section>;

export default ExplorePages;
