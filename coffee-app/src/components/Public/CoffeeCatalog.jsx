import { useState } from "react";
import { Link } from "react-router-dom";
import { imageSource } from "../../utils/imageUtils";
import { FaArrowUpRightFromSquare, FaMugHot } from "react-icons/fa6";
import { usePrice } from "./currencyContext";
import { StarDisplay } from "./StarRating";

 
export function CoffeeCard({ coffee, to, children }) {
  const price = usePrice();
  const image = coffee.images?.[0];
  const src = image && (image.startsWith("/") ? image : imageSource("coffees", image));
  const [failed, setFailed] = useState(false);
  const Main = to ? Link : "div";
  const rating = coffee.reviewSummary;
  return <article className="coffee-card coffee-card-refined">
    <Main className="coffee-card-main" {...(to ? { to } : {})}>
    <div className="coffee-card-image">
      {src && !failed ? <img src={src} alt={coffee.name} loading="lazy" onError={() => setFailed(true)} />
        : <FaMugHot aria-label="Coffee image unavailable" />}
      <span className="coffee-card-image-tag"><FaMugHot aria-hidden="true" /> {coffee.types?.[0] || "Coffee"}</span>
      {(coffee.available === false || coffee.stock === 0) && <span className="coffee-card-sold-out">Sold out</span>}
    </div>
    <div className="coffee-card-body">
      <div className="coffee-card-title"><h3>{coffee.name}</h3><strong>{price(coffee.newPrice)}</strong></div>
      <div className="coffee-card-rating"><StarDisplay value={rating?.average || 0} />
        <span>{rating?.count ? `${rating.average.toFixed(1)} · ${rating.count} ${rating.count === 1 ? "review" : "reviews"}` : "No reviews yet"}</span></div>
      <p className="coffee-card-description">{coffee.description}</p>
      {to && <span className="coffee-card-view">Explore coffee <FaArrowUpRightFromSquare aria-hidden="true" /></span>}
    </div>
    </Main>
    {children && <div className="coffee-card-footer">{children}</div>}
  </article>;
}
