import { Link } from "react-router-dom";
import PageIntro from "../../components/Public/PageIntro";
import ExploreCards from "../../components/Public/ExploreCards";
import { FaMugHot } from "react-icons/fa6";

const team = [
  ["Phanch Dev", "team01.jpg"], ["Braham Dev", "team02.jpg"], ["Dharma Dev", "team03.jpg"],
  ["Indra Dev", "team04.jpg"], ["Chandra Dev", "team05.jpg"], ["Sachin Yadav", "team06.png"],
  ["Bikram Yadav", "team07.png"], ["Ganesh Dahal", "team08.png"],
];

const Team = () => <main className="editorial-page">
  <PageIntro eyebrow="People of Sip Coffee" title="Our team">Meet the people behind the café experience.</PageIntro>
  <section className="public-wrap public-section">
    <div className="public-section-heading"><div><p className="public-eyebrow">The café team</p><h2>Faces of Sip Coffee</h2></div></div>
    <p className="editorial-subhead">A welcoming café takes a team. Get to know the people featured in our café directory.</p>
    <div className="team-grid">{team.map(([name, image]) => <article className="journal-card team-editorial-card" key={name}>
      <div className="team-photo"><img src={`/${image}`} alt={name} loading="lazy" /></div>
      <div className="journal-body"><p className="public-eyebrow"><FaMugHot aria-hidden="true" /> Sip Coffee</p><h2>{name}</h2></div>
    </article>)}</div>
    <section className="editorial-visit"><div><p className="public-eyebrow">Get in touch</p><h2>Have a question for the team?</h2></div>
      <Link className="public-button" to="/contact">Contact the café</Link></section>
    <ExploreCards paths={["/about", "/gallery", "/blogs"]} />
  </section>
</main>;

export default Team;
