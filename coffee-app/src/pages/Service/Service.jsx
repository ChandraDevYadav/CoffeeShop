import { Link } from "react-router-dom";
import { FaArrowRight } from "react-icons/fa6";
import PageIntro from "../../components/Public/PageIntro";
import ExploreCards from "../../components/Public/ExploreCards";
import { services } from "./services";

const Service = () => <main className="editorial-page">
  <PageIntro eyebrow="Explore Sip Coffee" title="Café services">Plan your visit, explore the menu and find help with your order.</PageIntro>
  <div className="public-wrap public-section">
    <div className="public-section-heading"><div><p className="public-eyebrow">At your fingertips</p><h2>How can we help?</h2></div></div>
    <section className="service-editorial-grid">{services.map((service, index) => <article className="service-editorial-card" key={service.slug}>
      <Link className="service-editorial-photo" to={`/servicedetail/${service.slug}`} aria-label={`Explore ${service.title}`}>
        <img src={service.image} alt="" loading="lazy" /><span>0{index + 1}</span></Link>
      <div><h2>{service.title}</h2><p>{service.description}</p>
        <Link className="text-link" to={`/servicedetail/${service.slug}`}>View details <FaArrowRight /></Link></div>
    </article>)}</section>
    <ExploreCards paths={["/gallery", "/blogs", "/faq"]} />
  </div>
</main>;

export default Service;
