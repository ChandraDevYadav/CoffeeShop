import { useEffect, useState } from "react";
import { api } from "../../api/client";
import WorkspaceHero from "../../components/Workspace/WorkspaceHero";
import { StarDisplay } from "../../components/Public/StarRating";
import Pagination from "../../components/Public/Pagination";

const Reviews = () => {
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api.get("/api/reviews", { params: { page }, signal: controller.signal }).then(({ data: result }) => {
      const lastPage = Math.max(1, Math.ceil(result.total / 25));
      if (page > lastPage) setPage(lastPage);
      else setData(result);
    })
      .catch(() => { if (!controller.signal.aborted) setStatus("Unable to load reviews."); });
    return () => controller.abort();
  }, [page, refresh]);
  const remove = async id => {
    if (!window.confirm("Delete this review?")) return;
    setBusy(true); setStatus("");
    try {
      await api.delete("/api/reviews/" + id);
      setStatus("Review deleted."); setRefresh(value => value + 1);
    } catch { setStatus("Unable to delete review."); }
    finally { setBusy(false); }
  };
  return <main className="workspace"><div className="workspace-inner">
    <WorkspaceHero eyebrow="Sip Coffee · Feedback" title="Coffee reviews">Review customer ratings and comments.</WorkspaceHero>
    <section className="ws-panel mt-6 p-5">
      {status && <p role="status">{status}</p>}
      {!data ? <p>Loading reviews…</p> : !data.reviews.length ? <p>No reviews to display.</p> :
        data.reviews.map(review => <article className="order-record" key={review._id}>
          <h2>{review.coffeeId?.name || "Removed coffee"} · {review.name}</h2>
          <p><StarDisplay value={review.rating} /> {review.rating}/5</p><p>{review.comment}</p>
          <button className="ws-button ws-secondary" disabled={busy} onClick={() => remove(review._id)}>Delete review</button>
        </article>)}
      {data && <Pagination label="Review pagination" page={page} totalPages={Math.ceil(data.total / 25)} onPage={setPage} />}
    </section>
  </div></main>;
};
export default Reviews;
