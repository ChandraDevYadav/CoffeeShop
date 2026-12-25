import { Link } from "react-router-dom";
import PageIntro from "../../components/Public/PageIntro";
import { useCustomer } from "../../components/Customer/customerContext";
import { usePrice } from "../../components/Public/currencyContext";

export default function Rewards() {
  const { signedIn, overview } = useCustomer();
  const price = usePrice();
  const loyalty = overview?.loyalty;
  return <main><PageIntro eyebrow="Sip rewards" title="Loyalty points">Earn points on completed, paid orders.</PageIntro>
    <section className="public-wrap public-section"><div className="public-form-card">
      {!signedIn ? <p><Link className="text-link" to="/login">Sign in</Link> to see your points.</p>
        : !loyalty ? <p>Rewards are loading or unavailable.</p> : <><p className="public-eyebrow">{loyalty.level} member</p>
          <h2>{loyalty.points} points</h2><p>Earn 1 point per {price(100, loyalty.currency)} spent on each completed, paid order.</p>
          <p>Silver starts at 100 points and Gold at 250 points.</p></>}
      <Link className="public-button" to="/shop">Browse coffees</Link>
    </div></section></main>;
}
