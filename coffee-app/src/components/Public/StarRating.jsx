import { useId } from "react";
import { FaStar } from "react-icons/fa6";

export const StarDisplay = ({ value = 0 }) => <span className="rating-stars" aria-label={`${value} out of 5 stars`} role="img">
  {[1, 2, 3, 4, 5].map(star => <FaStar key={star} aria-hidden="true" className={star <= Math.round(value) ? "filled" : ""} />)}
</span>;

export const StarInput = ({ value, onChange }) => {
  const id = useId();
  return <fieldset className="rating-input"><legend>Star rating</legend>
    <div>{[1, 2, 3, 4, 5].map(star => <label key={star} className={star <= value ? "selected" : ""}>
      <input type="radio" name={id} value={star} checked={value === star} required onChange={() => onChange(star)} />
      <FaStar aria-hidden="true" /><span className="sr-only">{star} {star === 1 ? "star" : "stars"}</span>
    </label>)}</div>
  </fieldset>;
};

export const RatingSummary = ({ summary }) => {
  const count = summary?.count || 0;
  return <div className="rating-summary">
    <div><StarDisplay value={summary?.average || 0} /> <strong>{count ? summary.average.toFixed(1) : "—"} / 5</strong>
      <span> · {count} {count === 1 ? "rating" : "ratings"}</span></div>
    {count > 0 && <div className="rating-bars">{[5, 4, 3, 2, 1].map(star => <div key={star}>
      <span>{star} ★</span><span className="rating-track"><span style={{ width: `${(summary.distribution?.[star - 1] || 0) / count * 100}%` }} /></span>
      <span>{summary.distribution?.[star - 1] || 0}</span>
    </div>)}</div>}
  </div>;
};
