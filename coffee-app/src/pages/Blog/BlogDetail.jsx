import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FaArrowLeft } from "react-icons/fa6";
import { api } from "../../api/client";
import { imageSource } from "../../utils/imageUtils";
import { imageValues } from "../../utils/imageUtils";
import PhotoCarousel from "../../components/Public/PhotoCarousel";
import StoryAuthor from "../../components/Public/StoryAuthor";
import SocialLinks from "../../components/Public/SocialLinks";
import Pagination from "../../components/Public/Pagination";
import { paginate } from "../../utils/pagination";
import { RatingSummary, StarDisplay, StarInput } from "../../components/Public/StarRating";

const BlogDetail = () => {
  const { id } = useParams();
  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState(0);
  const [name, setName] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [commentPage, setCommentPage] = useState(1);
  const comments = paginate(blog?.comments || [], commentPage, 10);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setBlog(null); setStatus(""); setCommentPage(1);
    api.get(`/api/blogs/${id}`, { signal: controller.signal }).then(({ data }) => setBlog(data))
      .catch(() => {}).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id]);
  const submit = async (event) => {
    event.preventDefault();
    if (!comment.trim() || !rating) return;
    setBusy(true); setStatus("");
    try {
      const { data } = await api.post(`/api/blogs/${id}/comments`, { comment: comment.trim(), user: name.trim() || "Anonymous", rating });
      setComment(""); setRating(0); setStatus(data.message || "Comment submitted for moderation.");
    } catch (error) { setStatus(error.response?.data?.message || "Unable to add your comment."); }
    finally { setBusy(false); }
  };
  if (loading) return <p className="public-wrap public-section">Loading story…</p>;
  if (!blog) return <div className="public-wrap public-section"><p>Story unavailable.</p><Link to="/blogs" className="text-link">Back to journal</Link></div>;
  return <main className="public-wrap story-detail">
    <Link to="/blogs" className="text-link"><FaArrowLeft /> Back to journal</Link>
    <p className="public-eyebrow">{blog.category || "Café journal"}</p>
    <h1>{blog.title}</h1>
    <StoryAuthor blog={blog} />
    <PhotoCarousel key={blog._id} images={imageValues(blog.image).map((src) => imageSource("blogs", src))}
      captions={imageValues(blog.image).map((src) => blog.imageCaptions?.find((item) => item.image === src)?.caption || "")}
      title="Story photos" />
    <p className="story-text">{blog.description}</p>
    <SocialLinks story />
    <section className="public-form-card story-comments">
      <h2>Ratings and comments</h2>
      <RatingSummary summary={blog.ratingSummary} />
      {blog.comments?.length ? comments.items.map((item, index) => <div className="story-comment" key={item._id || index}>
        <strong>{item.user || "Anonymous"}</strong> {item.rating && <><StarDisplay value={item.rating} /> {item.rating}/5</>}
        <p>{item.comment}</p></div>) : <p>No comments yet.</p>}
      <Pagination label="Story comment pagination" page={comments.page} totalPages={comments.totalPages} onPage={setCommentPage} />
      <form onSubmit={submit}>
        <label>Display name (optional)<input maxLength={120} value={name} onChange={event => setName(event.target.value)} /></label>
        <StarInput value={rating} onChange={setRating} />
        <label>Add a comment<textarea required maxLength={5000} rows="4" value={comment}
          onChange={(event) => setComment(event.target.value)} /></label>
        <button className="public-button" disabled={busy}>{busy ? "Posting…" : "Post comment"}</button>
      </form>
      {status && <p role="status" className="public-form-status">{status}</p>}
    </section>
  </main>;
};

export default BlogDetail;
