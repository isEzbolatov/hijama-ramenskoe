/* eslint-disable @next/next/no-img-element */
import type { ImgHTMLAttributes } from "react";

interface ShimImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> {
  src: string;
  alt: string;
  fill?: boolean;
  priority?: boolean;
  sizes?: string;
}

function resolveAssetSrc(src: string): string {
  if (/^https?:\/\//i.test(src) || src.startsWith("data:")) return src;
  const base =
    (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? "/";
  const cleanBase = base.endsWith("/") ? base : `${base}/`;
  return `${cleanBase}${src.replace(/^\/+/, "")}`;
}

export default function NextImageShim({
  src,
  alt,
  fill,
  priority,
  sizes,
  className = "",
  style,
  ...rest
}: ShimImageProps) {
  const fillStyle = fill
    ? { position: "absolute" as const, inset: 0, width: "100%", height: "100%", ...style }
    : style;

  return (
    <img
      src={resolveAssetSrc(src)}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      sizes={sizes}
      className={className}
      style={fillStyle}
      {...rest}
    />
  );
}
