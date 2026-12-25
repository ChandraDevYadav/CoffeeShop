import { Link } from "react-router-dom";
import { FaArrowRight, FaCalendarCheck, FaHeart, FaMugHot, FaSeedling, FaComments } from "react-icons/fa6";
import ExploreCards from "../../components/Public/ExploreCards";

const values = [
  [FaSeedling, "Coffee with character", "From an intense espresso to a creamy latte, explore different styles and find the cup that suits you."],
  [FaHeart, "A welcoming table", "Come by for a quiet break, a conversation with friends, or a coffee between plans."],
  [FaComments, "Stories worth sharing", "Our journal brings together brewing ideas, café news and stories from our community."],
];

const About = () => <main className="editorial-page">
  <header className="about-hero public-wrap">
    <div className="about-hero-copy">
      <p className="editorial-kicker"><FaMugHot aria-hidden="true" /> The Sip Coffee story</p>
      <h1>A café for coffee<br className="about-hero-break" /> and conversation.</h1>
      <p>Discover our coffee selection, meet the people behind the café, and find a welcoming table for your next visit.</p>
      <div className="editorial-actions">
        <Link to="/menu" className="public-button">Explore the menu <FaArrowRight aria-hidden="true" /></Link>
        <Link to="/booktable" className="editorial-light-button"><FaCalendarCheck aria-hidden="true" /> Book a table</Link>
      </div>
    </div>
    <div className="about-hero-image"><img src="/about_img_02.png" alt="A guest enjoying a cup of coffee" />
      <span className="about-image-caption"><FaMugHot aria-hidden="true" /> Sip Coffee · Café moments</span></div>
  </header>
  <div className="public-wrap">
    <section className="editorial-story public-section">
      <div className="editorial-story-photo"><img src="/crousel2.jpg" alt="Coffee served at the café" loading="lazy" /></div>
      <div><p className="public-eyebrow">Our approach</p><h2>Small moments, thoughtfully served.</h2>
        <p>At Sip Coffee, the menu is an invitation to explore. Discover the boldness of espresso, the balance of steamed milk, and refreshing iced options.</p>
        <p>Whether you’re choosing a new favorite or planning a visit with friends, the café’s menu, journal and reservation form are here to help you get started.</p>
        <Link to="/blogs" className="text-link">Read our coffee stories <FaArrowRight /></Link>
      </div>
    </section>
    <section className="editorial-values">
      <div className="public-section-heading"><div><p className="public-eyebrow">What matters to us</p><h2>Our café experience</h2></div></div>
      <div className="editorial-value-grid">{values.map(([Icon, title, text], index) => <article className="editorial-value" key={title}>
        <div><span className="public-icon"><Icon aria-hidden="true" /></span><span className="editorial-number">0{index + 1}</span></div>
        <h3>{title}</h3><p>{text}</p>
      </article>)}</div>
    </section>
    <section className="editorial-visit">
      <div><p className="public-eyebrow">Plan your visit</p><h2>Make time for coffee.</h2>
        <p>Browse the menu before you visit or send us a table request.</p></div>
      <div className="editorial-actions"><Link to="/booktable" className="public-button">Request a table <FaArrowRight /></Link>
        <Link to="/contact" className="public-outline">Contact the café</Link></div>
    </section>
    <ExploreCards paths={["/gallery", "/team", "/faq"]} title="Around the café" />
  </div>
</main>;

export default About;
