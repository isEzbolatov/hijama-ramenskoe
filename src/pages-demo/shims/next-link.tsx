import type { AnchorHTMLAttributes, ReactNode } from "react";

interface ShimLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  children: ReactNode;
}

export default function NextLinkShim({ href, onClick, children, ...rest }: ShimLinkProps) {
  const isInternal = href.startsWith("/");
  const hashHref = isInternal ? `#${href}` : href;

  return (
    <a
      href={hashHref}
      onClick={(e) => {
        onClick?.(e);
        if (isInternal && !e.defaultPrevented) {
          e.preventDefault();
          window.location.hash = `#${href}`;
        }
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
