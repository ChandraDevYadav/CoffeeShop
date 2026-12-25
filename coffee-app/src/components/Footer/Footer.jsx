import { Link } from "react-router-dom";
import { FaMugHot, FaArrowRight } from "react-icons/fa6";
import { exploreLinks } from "../Public/customerLinks";
import SocialLinks from "../Public/SocialLinks";

const Footer = () => <footer className="public-footer">
  <div className="public-wrap">
    <div className="public-footer-grid">
      <div><Link to="/" className="public-brand"><span className="public-brand-mark"><FaMugHot /></span> Sip Coffee</Link>
        <p>Good coffee and a welcoming table.</p><SocialLinks /></div>
      <div><h2>Explore</h2><Link to="/menu">Coffee menu</Link><Link to="/about">Our story</Link><Link to="/blogs">Blog</Link></div>
      <div><h2>Visit</h2><Link to="/booktable">Book a table</Link><Link to="/contact">Contact us</Link><p>Mon–Fri · 9:00–19:00</p></div>
      <div><h2>More pages</h2>{exploreLinks.map(({ label, path }) => <Link key={path} to={path}>{label}</Link>)}</div>
    </div>
    <div className="public-footer-bottom">© {new Date().getFullYear()} Sip Coffee
      <Link to="/booktable" className="public-footer-reserve">Reserve a table <FaArrowRight /></Link></div>
  </div>
</footer>;

export default Footer;
