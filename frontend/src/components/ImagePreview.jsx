import React from 'react';

export default function ImagePreview({ src, label }) {
  return (
    <figure className="image-preview">
      <img src={src} alt={label} />
      <figcaption>{label}</figcaption>
    </figure>
  );
}
