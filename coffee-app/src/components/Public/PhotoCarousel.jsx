 
import { useEffect, useRef, useState } from "react";
import { FaChevronLeft, FaChevronRight, FaExpand, FaImage, FaXmark } from "react-icons/fa6";

const PhotoCarousel = ({ images = [], captions = [], title = "Photo gallery", initialIndex = 0 }) => {
  const [index, setIndex] = useState(initialIndex);
  const [expanded, setExpanded] = useState(false);
  const [failed, setFailed] = useState([]);
  const dialog = useRef(null);
  const touchStart = useRef(null);
  const current = Math.min(index, Math.max(0, images.length - 1));
  const move = (amount) => setIndex((value) => (value + amount + images.length) % images.length);
  useEffect(() => {
    if (!dialog.current) return;
    if (expanded && !dialog.current.open) dialog.current.showModal();
    if (!expanded && dialog.current.open) dialog.current.close();
  }, [expanded]);
  const keys = (event) => {
    if (images.length < 2) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault(); event.stopPropagation(); move(event.key === "ArrowLeft" ? -1 : 1);
    }
  };
  const photo = (large = false) => failed.includes(images[current])
    ? <span className="photo-unavailable"><FaImage /> Image unavailable</span>
    : <img key={images[current]} src={images[current]} alt={captions[current] || `${title} — image ${current + 1}`}
        className={large ? "photo-full" : "photo-main"}
        onError={() => setFailed((previous) => [...previous, images[current]])} />;
  if (!images.length) return null;
  return <section className="photo-carousel" aria-label={title} aria-roledescription="carousel" onKeyDown={keys}>
    <div className="photo-stage"
      onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }}
      onTouchEnd={(event) => {
        if (touchStart.current === null || images.length < 2) return;
        const distance = event.changedTouches[0].clientX - touchStart.current;
        if (Math.abs(distance) > 45) move(distance < 0 ? 1 : -1);
        touchStart.current = null;
      }}>
      {!failed.includes(images[current]) && <img className="photo-backdrop" src={images[current]} alt="" aria-hidden="true" />}
      {photo()}
      <button className="photo-expand" aria-label="View full size" onClick={() => setExpanded(true)}><FaExpand /></button>
      {images.length > 1 && <>
        <button className="photo-prev" aria-label="Previous image" onClick={() => move(-1)}><FaChevronLeft /></button>
        <button className="photo-next" aria-label="Next image" onClick={() => move(1)}><FaChevronRight /></button>
      </>}
      <span className="photo-count" aria-live="polite">{current + 1} / {images.length}</span>
    </div>
    {captions[current] && <p className="photo-caption" aria-live="polite">{captions[current]}</p>}
    {images.length > 1 && <div className="photo-thumbs" aria-label="Choose image">
      {images.map((src, i) => <button key={`${src}-${i}`} aria-label={`Show image ${i + 1}`}
        aria-pressed={i === current} onClick={() => setIndex(i)}>
        <img src={src} alt="" loading="lazy" /></button>)}
    </div>}
    <dialog ref={dialog} className="photo-dialog" onClose={() => setExpanded(false)} onKeyDown={keys}
      onClick={(event) => { if (event.target === event.currentTarget) setExpanded(false); }}>
      <button className="photo-close" aria-label="Close full size" onClick={() => setExpanded(false)}><FaXmark /></button>
      {photo(true)}
      {images.length > 1 && <>
        <button className="photo-prev" aria-label="Previous full-size image" onClick={() => move(-1)}><FaChevronLeft /></button>
        <button className="photo-next" aria-label="Next full-size image" onClick={() => move(1)}><FaChevronRight /></button>
      </>}
      <span className="photo-count">{current + 1} / {images.length}</span>
    </dialog>
  </section>;
};

export default PhotoCarousel;
