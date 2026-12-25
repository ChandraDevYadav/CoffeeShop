import { useCoffeeCatalog } from "../Public/useCoffeeCatalog";
import { CoffeeCard } from "../Public/CoffeeCatalog";
import { useCustomer } from "./customerContext";
import { recommendCoffees } from "../../utils/recommendations";
import CoffeeActions from "./CoffeeActions";

export default function RecommendedCoffees({ currentId }) {
  const { coffees, status } = useCoffeeCatalog();
  const { favorites, overview } = useCustomer();
  const seeds = currentId ? [currentId] : [...new Set([...favorites, ...(overview?.recentCoffeeIds || [])])];
  if (status !== "ready" || !seeds.length) return null;
  const picks = recommendCoffees(coffees, seeds, seeds);
  if (!picks.length) return null;
  return <section className="public-section"><div className="public-section-heading"><h2>{currentId ? "Similar coffees" : "Picked for you"}</h2></div>
    <div className="coffee-grid">{picks.map(coffee => <CoffeeCard key={coffee._id} coffee={coffee} to={`/shop/${coffee._id}`}>
      <CoffeeActions coffee={coffee} /></CoffeeCard>)}</div></section>;
}
