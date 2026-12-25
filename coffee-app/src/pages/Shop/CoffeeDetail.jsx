import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FaArrowLeft, FaCartShopping } from "react-icons/fa6";
import { api } from "../../api/client";
import { imageSource, imageValues } from "../../utils/imageUtils";
import PhotoCarousel from "../../components/Public/PhotoCarousel";
import { useCart } from "../../components/Cart/cartContext";
import { usePrice } from "../../components/Public/currencyContext";
import CoffeeReviews from "./CoffeeReviews";
import CoffeeActions from "../../components/Customer/CoffeeActions";
import RecommendedCoffees from "../../components/Customer/RecommendedCoffees";

const CoffeeDetail = () => {
  const { id } = useParams();
  const { add } = useCart();
  const price = usePrice();
  const [coffee, setCoffee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setCoffee(null); setAdded(false); setQuantity(1);
    api.get(`/api/coffees/${id}`, { signal: controller.signal }).then(({ data }) => setCoffee(data))
      .catch(() => {}).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id]);
  return <main className="public-wrap public-section shop-detail">
    <Link to="/shop" className="text-link"><FaArrowLeft /> Back to shop</Link>
    {loading ? <p className="public-empty">Loading coffee…</p> : !coffee ? <p className="public-empty">Coffee not found.</p> :
      <><div className="shop-detail-grid">
        <PhotoCarousel title={coffee.name} images={imageValues(coffee.images).map((src) => imageSource("coffees", src))} />
        <div className="public-form-card">
          <p className="public-eyebrow">{coffee.types?.join(" · ") || "Coffee"}</p>
          <h1>{coffee.name}</h1><p>{coffee.description}</p><strong className="shop-price">{price(coffee.newPrice)}</strong>
          {coffee.available === false || coffee.stock === 0 ? <p>Currently unavailable.</p> : <>
            <label className="shop-quantity">Quantity
              <input type="number" min="1" max="20" value={quantity}
                onChange={(event) => setQuantity(Math.max(1, Math.min(20, Number(event.target.value) || 1)))} />
            </label>
            <button className="public-button" onClick={() => { add(coffee, quantity); setAdded(true); }}><FaCartShopping /> Add to cart</button>
            {added && <p role="status" className="public-form-status">Added to cart. <Link to="/cart" className="text-link">View cart</Link></p>}
          </>}
          <CoffeeActions coffee={coffee} showQuickAdd={false} />
        </div>
      </div><CoffeeReviews key={id} id={id} /><RecommendedCoffees currentId={id} /></>}
  </main>;
};

export default CoffeeDetail;
