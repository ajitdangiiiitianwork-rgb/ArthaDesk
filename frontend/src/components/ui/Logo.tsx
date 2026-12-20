import type { SVGProps } from "react";

export function BrandLogo({ className = "h-7 w-7", ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        rx="8"
        fill="var(--accent)"
      />
      <path
        d="M9 21.5L13.5 14L17.5 17.5L23 10.5"
        stroke="var(--accent-foreground)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="23" cy="10.5" r="2" fill="var(--accent-foreground)" />
    </svg>
  );
}
