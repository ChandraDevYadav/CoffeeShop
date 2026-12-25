import { FaMugHot } from "react-icons/fa6";

// Props are supplied by the dashboard and management pages.
 
const WorkspaceHero = ({ eyebrow, title, children }) => (
  <header className="ws-hero">
    <div className="ws-hero-copy">
      <div className="ws-eyebrow"><FaMugHot aria-hidden="true" /> {eyebrow}</div>
      <h1 className="ws-title">{title}</h1>
      <p className="ws-subtitle">{children}</p>
    </div>
    <div className="ws-art" aria-hidden="true">
      <div className="ws-orb"><FaMugHot /></div>
    </div>
  </header>
);

export default WorkspaceHero;
