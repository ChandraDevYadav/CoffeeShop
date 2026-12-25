import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaArrowRight, FaNewspaper } from "react-icons/fa6";
import { api } from "../../api/client";
import { imageSource } from "../../utils/imageUtils";
import StoryAuthor from "../Public/StoryAuthor";
import { imageValues } from "../../utils/imageUtils";
import { FaMagnifyingGlass } from "react-icons/fa6";
import PhotoCarousel from "../Public/PhotoCarousel";
import { StarDisplay } from "../Public/StarRating";
import Pagination from "../Public/Pagination";
import { paginate } from "../../utils/pagination";

const BlogList = () => {
  const [blogs, setBlogs] = useState([]);
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [page, setPage] = useState(1);
  useEffect(() => {
    const controller = new AbortController();
    api.get("/api/blogs", { signal: controller.signal }).then(({ data }) => {
      setBlogs(Array.isArray(data) ? data : []); setStatus("ready");
    }).catch(() => { if (!controller.signal.aborted) setStatus("error"); });
    return () => controller.abort();
  }, [attempt]);
  const categories = [...new Set(blogs.map((blog) => blog.category).filter(Boolean))].sort();
  const visible = blogs.filter((blog) => (category === "All" || blog.category === category) &&
    [blog.title, blog.description, blog.author, blog.category, ...(blog.tags || [])]
      .join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const results = paginate(visible, page, 9);
  const changePage = next => {
    setPage(next);
    document.getElementById("journal-results")?.scrollIntoView({ block: "start" });
  };
  return <main>
    <header className="blog-intro">
      <div className="public-wrap blog-intro-inner">
        <div><Link to="/" className="public-back">← Home</Link>
          <p className="public-eyebrow">The Sip journal</p>
          <h1>Coffee stories</h1><p>News, brewing guides and moments from the café.</p></div>
        {status === "ready" && <span className="blog-count">{blogs.length} {blogs.length === 1 ? "story" : "stories"}</span>}
      </div>
    </header>
    <section className="public-wrap public-section">
      <div id="journal-results" className="public-section-heading"><div><p className="public-eyebrow">The journal</p><h2>Latest stories</h2></div></div>
      <div className="catalog-toolbar">
        <label className="catalog-search"><FaMagnifyingGlass aria-hidden="true" />
          <input aria-label="Search stories" placeholder="Search stories or authors" value={query}
            onChange={(event) => { setQuery(event.target.value); setPage(1); }} /></label>
        <div className="catalog-filters" aria-label="Filter stories by category">
          {["All", ...categories].map((item) => <button key={item} aria-pressed={category === item}
            onClick={() => { setCategory(item); setPage(1); }}>{item}</button>)}
        </div>
      </div>
      {status === "loading" ? <p className="public-empty">Loading stories…</p>
        : status === "error" ? <div className="public-empty">Unable to load stories. <button className="text-link"
          onClick={() => { setStatus("loading"); setAttempt(attempt + 1); }}>Retry</button></div>
        : !blogs.length ? <p className="public-empty">No stories have been published yet.</p>
        : !visible.length ? <p className="public-empty">No stories match your search.</p>
        : <div className="journal-grid story-grid">{results.items.map((blog, index) => {
          const photos = imageValues(blog.image);
          return <article className={`journal-card story-card ${index === 0 ? "story-featured" : ""}`} key={blog._id}>
            <div className="story-card-gallery">
              {photos.length ? <PhotoCarousel title={blog.title} images={photos.map((src) => imageSource("blogs", src))} />
                : <div className="journal-image"><FaNewspaper /></div>}
            </div>
            <div className="journal-body"><p className="public-eyebrow">{blog.category || "Café journal"}</p>
              <h3><Link to={`/blogs/${blog._id}`}>{blog.title}</Link></h3><p>{blog.description}</p>
              {blog.ratingSummary?.count > 0 && <p><StarDisplay value={blog.ratingSummary.average} />
                {" "}{blog.ratingSummary.average.toFixed(1)} / 5 ({blog.ratingSummary.count})</p>}
              <StoryAuthor blog={blog} />
              <Link to={`/blogs/${blog._id}`} className="text-link">Read story <FaArrowRight /></Link></div>
          </article>;
        })}</div>}
      {status === "ready" && <Pagination label="Story pagination" page={results.page} totalPages={results.totalPages} onPage={changePage} />}
    </section>
  </main>;
};

export default BlogList;
