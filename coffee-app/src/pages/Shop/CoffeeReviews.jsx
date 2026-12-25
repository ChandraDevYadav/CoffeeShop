import { useEffect, useState } from "react";
import { api } from "../../api/client";
import { RatingSummary, StarDisplay, StarInput } from "../../components/Public/StarRating";
import Pagination from "../../components/Public/Pagination";

const CoffeeReviews = ({ id }) => {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [rating, setRating] = useState(0);
  const [name, setName] = useState("");
  const [comment, setComment] = useState("");
  const [status, setStatus] = useState("");
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);
  const signedIn = Boolean(sessionStorage.getItem("authToken"));
  useEffect(() => {
    const controller = new AbortController();
    api.get(`/api/reviews/coffee/${id}`, { params: { page }, signal: controller.signal })
      .then(({ data: result }) => { setData(result); setLoadError(false); })
      .catch(() => { if (!controller.signal.aborted) setLoadError(true); });
    return () => controller.abort();
  }, [id, page, refresh]);
  const submit = async event => {
    event.preventDefault(); setBusy(true); setStatus("");
    try {
      await api.post(`/api/reviews/coffee/${id}`, { name, rating, comment });
      setRating(0); setComment(""); setPage(1); setRefresh(value => value + 1);
      setStatus(signedIn ? "Your review was saved. Submitting again updates it." : "Your review was saved.");
    } catch (error) { setStatus(error.response?.data?.message || "Unable to save review."); }
    finally { setBusy(false); }
  };
  return <section className="public-form-card story-comments coffee-reviews">
    <h2>Customer ratings and comments</h2>
    <RatingSummary summary={data?.summary} />
    <form onSubmit={submit}>
      {!signedIn && <label>Your display name<input required maxLength={120} value={name} onChange={event => setName(event.target.value)} /></label>}
      <StarInput value={rating} onChange={setRating} />
      <label>Your comment<textarea required maxLength={2000} rows={4} value={comment} onChange={event => setComment(event.target.value)} /></label>
      <button className="public-button" disabled={busy}>{busy ? "Saving…" : "Save review"}</button>
    </form>
    {status && <p role="status" className="public-form-status">{status}</p>}
    {loadError ? <p role="alert">Unable to load reviews. <button type="button" className="text-link" onClick={() => setRefresh(value => value + 1)}>Retry</button></p>
      : !data ? <p>Loading reviews…</p> : !data.reviews.length ? <p>No reviews yet.</p> :
      data.reviews.map(review => <article className="story-comment" key={review._id}>
        <strong>{review.name}</strong> <StarDisplay value={review.rating} /> <span>{review.rating}/5</span>
        <p>{review.comment}</p>
      </article>)}
    {data && <Pagination label="Coffee review pagination" page={page} totalPages={Math.ceil(data.total / 20)} onPage={setPage} />}
  </section>;
};
export default CoffeeReviews;
