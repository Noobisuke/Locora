"use client";
import Image from "next/image";
import { useEffect, useState } from "react";

// Square, cropped (object-fit: cover) image with a letter fallback if the URL is missing or fails to load.
// Uses Next's image optimizer so 960px source photos are resized and served as small WebP files.
export default function SafeImage({
  src, alt, sizes = "(max-width: 560px) 46vw, 220px", priority = false, className = "",
}: {
  src?: string | null;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  // Reset the error state when a different image URL is passed in (e.g. switching gallery images).
  useEffect(() => { setFailed(false); }, [src]);
  const local = !!src && (src.startsWith("blob:") || src.startsWith("data:"));
  return (
    <div className={`imgbox${className ? ` ${className}` : ""}`}>
      {src && !failed ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          quality={70}
          priority={priority}
          unoptimized={local}
          style={{ objectFit: "cover" }}
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="ph" aria-label="No image">{alt.charAt(0).toUpperCase()}</span>
      )}
    </div>
  );
}
