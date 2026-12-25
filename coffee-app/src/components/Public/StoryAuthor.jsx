 
import { useState } from "react";
import { imageSource } from "../../utils/imageUtils";

const StoryAuthor = ({ blog }) => {
  const [failed, setFailed] = useState(false);
  const name = blog.author || "Sip Coffee";
  const date = new Date(blog.date || blog.createdAt);
  return <div className="story-author">
    {blog.userImage && !failed ? <img src={imageSource("blogs", blog.userImage)} alt="" onError={() => setFailed(true)} />
      : <span className="story-author-fallback" aria-hidden="true">{name.trim().slice(0, 1).toUpperCase()}</span>}
    <span><strong>{name}</strong>{!Number.isNaN(date.getTime()) && <small>{date.toLocaleDateString(undefined, { dateStyle: "medium" })}</small>}</span>
  </div>;
};

export default StoryAuthor;
