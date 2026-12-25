import { Link, useParams } from "react-router-dom";
import { FaArrowLeft, FaArrowRight, FaCircleCheck } from "react-icons/fa6";
import PageIntro from "../../components/Public/PageIntro";
import ExploreCards from "../../components/Public/ExploreCards";
import { services } from "../Service/services";

const ServiceDetail = () => {
  const { slug } = useParams();
  const service = services.find((item) => item.slug === slug);
  if (!service) return <div className="public-wrap public-section"><p>Service not found.</p>
    <Link to="/service" className="text-link">All services</Link></div>;
  return <main>
    <PageIntro eyebrow="Café services" title={service.title}>{service.description}</PageIntro>
    <section className="public-wrap public-section">
      <Link to="/service" className="text-link"><FaArrowLeft /> All services</Link>
      <div className="home-story mt-5"><img src={service.image} alt="" />
        <div><p className="public-eyebrow">Service guide</p><h2>{service.title}</h2><p>{service.description}</p>
          <h3>How it works</h3><ul className="editorial-detail-list">{service.steps.map(step =>
            <li key={step}><FaCircleCheck aria-hidden="true" />{step}</li>)}</ul>
          <Link to={service.path} className="public-button">{service.action} <FaArrowRight /></Link></div></div>
      <ExploreCards paths={["/menu", "/booktable", "/faq"].filter(path => path !== service.path)} title="Related pages" />
    </section>
  </main>;
};

export default ServiceDetail;
