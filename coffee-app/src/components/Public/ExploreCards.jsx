import { Link } from "react-router-dom";
import { FaArrowRight, FaCalendarCheck, FaImages, FaMugHot, FaNewspaper, FaQuestion, FaUsers } from "react-icons/fa6";

export const caféLinks = [
  { path: "/menu", title: "Coffee menu", text: "Browse the coffees and styles on the menu.", Icon: FaMugHot },
  { path: "/booktable", title: "Book a table", text: "Request a table for your next café visit.", Icon: FaCalendarCheck },
  { path: "/gallery", title: "Photo gallery", text: "See café moments and photos from our stories.", Icon: FaImages },
  { path: "/blogs", title: "Coffee stories", text: "Read guides, news and notes from the café.", Icon: FaNewspaper },
  { path: "/team", title: "Meet the team", text: "Get to know the people behind Sip Coffee.", Icon: FaUsers },
  { path: "/faq", title: "Visit FAQs", text: "Find answers to common café questions.", Icon: FaQuestion },
];

export default function ExploreCards({ paths, title = "Explore Sip Coffee" }) {
  const cards = paths.map(path => caféLinks.find(item => item.path === path)).filter(Boolean);
  return <section className="editorial-explore">
    <div className="public-section-heading"><div><p className="public-eyebrow">Keep exploring</p><h2>{title}</h2></div></div>
    <div className="editorial-link-grid">{cards.map(({ path, title: label, text, Icon }) =>
      <Link to={path} key={path} className="editorial-link-card">
        <span className="public-icon"><Icon aria-hidden="true" /></span>
        <span><strong>{label}</strong><small>{text}</small></span><FaArrowRight aria-hidden="true" />
      </Link>)}</div>
  </section>;
}
