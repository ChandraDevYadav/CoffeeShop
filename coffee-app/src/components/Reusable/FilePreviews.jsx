 
import { useEffect, useState } from "react";

const FilePreviews = ({ files, label = "Image preview" }) => {
  const [urls, setUrls] = useState([]);
  useEffect(() => {
    const selected = Array.isArray(files) ? files : files ? [files] : [];
    const previews = selected.map((file) => URL.createObjectURL(file));
    setUrls(previews);
    return () => previews.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);
  if (!urls.length) return null;
  return <div className="record-image-grid my-3" aria-label={label}>
    {urls.map((url, index) => <img key={url} src={url} alt={`${label} ${index + 1}`}
      className="file-preview-image" />)}
  </div>;
};

export default FilePreviews;
