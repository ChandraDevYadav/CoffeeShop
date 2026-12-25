import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaArrowLeft, FaArrowRight, FaMugHot, FaPause, FaPlay } from "react-icons/fa6";

const slides = [
  { image: "/crousel1.jpg", title: "Coffee, crafted for your moment.", caption: "Discover the warmth of Sip Coffee." },
  { image: "/crousel2.jpg", title: "Find your favorite pour.", caption: "Explore our selection of café classics." },
  { image: "/crousel3.jpg", title: "A table awaits you.", caption: "Make time for a great cup and good company." },
];

const Carousel = () => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (paused || hovered || focused || reducedMotion) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % slides.length), 7000);
    return () => window.clearInterval(timer);
  }, [paused, hovered, focused, reducedMotion]);

  const move = (direction) => setIndex((current) => (current + direction + slides.length) % slides.length);
  const slide = slides[index];

  return (
    <section className="cafe-carousel" aria-label="Café highlights" aria-roledescription="carousel"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      <img key={slide.image} src={slide.image} alt="" className="cafe-slide-image" />
      <div className="cafe-slide-shade" />
      <div className="cafe-slide-copy" key={slide.title}>
        <span className="cafe-pill"><FaMugHot aria-hidden="true" /> Sip Coffee</span>
        <h1>{slide.title}</h1>
        <p>{slide.caption}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/booktable" className="cafe-cta">Book a table <FaArrowRight aria-hidden="true" /></Link>
          <Link to="/menu" className="cafe-cta cafe-cta-ghost">Explore menu</Link>
        </div>
      </div>
      <div className="cafe-slide-controls">
        <div className="flex items-center gap-2">
          {slides.map((item, i) => <button key={item.image} type="button" className="cafe-dot"
            aria-label={`Show slide ${i + 1}`} aria-current={i === index ? "true" : undefined} onClick={() => setIndex(i)} />)}
        </div>
        <div className="flex items-center gap-2">
          {!reducedMotion && <button type="button" className="cafe-control" aria-label={paused ? "Play slideshow" : "Pause slideshow"}
            onClick={() => setPaused(!paused)}>{paused ? <FaPlay /> : <FaPause />}</button>}
          <button type="button" className="cafe-control" aria-label="Previous slide" onClick={() => move(-1)}><FaArrowLeft /></button>
          <button type="button" className="cafe-control" aria-label="Next slide" onClick={() => move(1)}><FaArrowRight /></button>
        </div>
      </div>
    </section>
  );
};

export default Carousel;
