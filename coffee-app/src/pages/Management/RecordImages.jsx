 
import { useEffect, useRef, useState } from "react";
import { FaImage, FaXmark } from "react-icons/fa6";
import { imageSource } from "../../utils/imageUtils";

export function ImageThumbnails({ images, collection, label, onPreview }) {
  if (!images.length) return null;
  return <div className="record-image-grid">
    {images.map((value, index) => <Thumbnail key={`${value}-${index}`}
      src={imageSource(collection, value)} label={`${label} ${index + 1}`} onPreview={onPreview} />)}
  </div>;
}

function Thumbnail({ src, label, onPreview }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [src]);
  if (failed || !src) return <span className="record-image-missing" title={label}>
    <FaImage aria-hidden="true" /> <span>Unavailable</span>
  </span>;
  return <button type="button" className="record-image-thumb" aria-label={`Enlarge ${label}`}
    onClick={() => onPreview({ src, label })}>
    <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} />
  </button>;
}

export function ImageDialog({ preview, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (preview && !dialog.open) dialog.showModal();
    if (!preview && dialog.open) dialog.close();
  }, [preview]);
  return <dialog ref={ref} className="record-image-dialog" onClose={onClose}
    onClick={(event) => { if (event.target === event.currentTarget) ref.current.close(); }}>
    {preview && <div>
      <div className="flex items-center justify-between gap-4">
        <p className="font-semibold">{preview.label}</p>
        <button type="button" className="ws-button ws-secondary" aria-label="Close image preview"
          onClick={() => ref.current.close()}><FaXmark aria-hidden="true" /></button>
      </div>
      <img src={preview.src} alt={preview.label} />
    </div>}
  </dialog>;
}
