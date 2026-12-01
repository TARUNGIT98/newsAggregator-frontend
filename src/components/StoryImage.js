import React, { useState } from "react";
import { ImageIcon } from "./Icons";

/** The story's photo, or a soft green tile when there isn't one (or it fails to load). */
const StoryImage = ({ src, className = "", iconSize = 34, children }) => {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`relative bg-brand-soft text-brand flex items-center justify-center overflow-hidden ${className}`}>
      {src && !failed ? (
        <img src={src} alt="" loading="lazy" onError={() => setFailed(true)}
             className="absolute inset-0 w-full h-full object-cover" />
      ) : (
        <ImageIcon size={iconSize} />
      )}
      {children}
    </div>
  );
};

export default StoryImage;
