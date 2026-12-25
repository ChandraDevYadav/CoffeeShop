import { Link } from "react-router-dom";
import { FaArrowLeft } from "react-icons/fa6";

 
const PageIntro = ({ eyebrow, title, children }) => (
  <header className="public-intro">
    <div className="public-wrap">
      <Link to="/" className="public-back"><FaArrowLeft aria-hidden="true" /> Home</Link>
      <p className="public-eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {children && <p className="public-intro-description">{children}</p>}
    </div>
  </header>
);

export default PageIntro;
