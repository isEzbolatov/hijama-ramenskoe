import Image from "next/image";

interface BrandLogoProps {
  alt?: string;
  sizeClass?: string;
  ringClass?: string;
}

export function BrandLogo({
  alt = "Логотип кабинета оздоровления",
  sizeClass = "h-10 w-10",
  ringClass = "ring-1 ring-[#334014]/20"
}: BrandLogoProps) {
  return (
    <span
      className={`relative inline-block shrink-0 overflow-hidden rounded-full bg-white ${sizeClass} ${ringClass}`}
    >
      <Image
        src="/visuals/brand-logo.jpg"
        alt={alt}
        fill
        sizes="48px"
        className="object-cover"
      />
    </span>
  );
}
