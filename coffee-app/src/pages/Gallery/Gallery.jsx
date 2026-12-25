import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import { imageSource, imageValues } from "../../utils/imageUtils";
import PageIntro from "../../components/Public/PageIntro";
import PhotoCarousel from "../../components/Public/PhotoCarousel";
import Pagination from "../../components/Public/Pagination";
import ExploreCards from "../../components/Public/ExploreCards";
import { paginate } from "../../utils/pagination";

const localPhotos = ["co1.jpg", "co2.jpg", "co3.jpg", "co4.jpg", "co5.jpg", "co6.jpg", "co7.jpg",
  "crousel1.jpg", "crousel2.jpg", "crousel3.jpg"].map((file, index) =>
  ({ src: `/${file}`, label: `Café photo ${index + 1}` }));

const Gallery = () => {
  const [photos, setPhotos] = useState(localPhotos);
  const [selected, setSelected] = useState(0);
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState("All photos");
  const [page, setPage] = useState(1);
  const filtered = photos.map((photo, index) => ({ ...photo, index })).filter(photo =>
    filter === "All photos" || (filter === "Story photos" ? Boolean(photo.path) : !photo.path));
  const results = paginate(filtered, page, 12);
  const stage = useRef(null);
  useEffect(() => {
    const controller = new AbortController();
    api.get("/api/blogs", { signal: controller.signal }).then(({ data }) => {
      const uploaded = (Array.isArray(data) ? data : []).flatMap((blog) => imageValues(blog.image).map((src) =>
        ({ src: imageSource("blogs", src), label: blog.title, path: `/blogs/${blog._id}` })));
      setPhotos([...localPhotos, ...uploaded]);
    }).catch(() => { if (!controller.signal.aborted) setNotice("Uploaded story photos are temporarily unavailable."); });
    return () => controller.abort();
  }, []);
  const select = (index) => {
    setSelected(index);
    stage.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
  };
  return <main className="editorial-page">
    <PageIntro eyebrow="Around the café" title="Photo gallery">Explore café moments and photos from our stories.</PageIntro>
    <section className="public-wrap public-section">
      <div ref={stage} className="gallery-stage">
        <PhotoCarousel key={selected} images={photos.map((photo) => photo.src)} title="Café gallery" initialIndex={selected} />
      </div>
      {notice && <p role="status" className="catalog-note">{notice}</p>}
      <div className="public-section-heading"><div><p className="public-eyebrow">Browse the collection</p><h2>Gallery highlights</h2></div>
        <span className="editorial-number">{filtered.length} photos</span></div>
      <div className="catalog-filters gallery-filters" aria-label="Filter gallery photos">
        {["All photos", "Café photos", "Story photos"].map(item => <button key={item} aria-pressed={filter === item}
          onClick={() => { setFilter(item); setPage(1); }}>{item}</button>)}
      </div>
      {!filtered.length && <p className="public-empty">No photos in this collection yet.</p>}
      <div className="gallery-grid">{results.items.map((photo) => <article key={`${photo.src}-${photo.index}`} className="gallery-editorial-card">
        <button onClick={() => select(photo.index)} aria-label={`View ${photo.label}`}>
          <img src={photo.src} alt={photo.label} loading="lazy" /></button>
        <p>{photo.label}</p>
        {photo.path && <Link className="text-link" to={photo.path}>Read story</Link>}
      </article>)}</div>
      <Pagination label="Gallery pagination" page={results.page} totalPages={results.totalPages} onPage={setPage} />
      <ExploreCards paths={["/blogs", "/team", "/menu"]} />
    </section>
  </main>;
};

export default Gallery;
