import { Link } from "react-router-dom";
import { FaClock } from "react-icons/fa6";

const SocialNav = () => <div className="public-announcement">
  <div className="public-wrap"><span><FaClock aria-hidden="true" /> Mon–Fri · 9:00–19:00</span>
    <Link to="/contact">Contact the café</Link></div>
</div>;

export default SocialNav;
