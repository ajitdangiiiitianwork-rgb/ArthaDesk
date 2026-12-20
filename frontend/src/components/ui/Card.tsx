import { useRef, useState, type MouseEvent, type ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
  onClick?: () => void;
}

export function Card({ children, className = "", interactive = false, onClick }: CardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [spotlight, setSpotlight] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!interactive || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setSpotlight({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  return (
    <div
      ref={ref}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => interactive && setSpotlight((s) => ({ ...s, active: false }))}
      className={`relative overflow-hidden bg-[var(--surface)] border border-[var(--border)] rounded-[12px] shadow-[var(--shadow-sm)] transition-colors ${
        interactive ? "hover:border-[var(--border-strong)]" : ""
      } ${onClick ? "cursor-pointer" : ""} ${className}`}
    >
      {interactive && spotlight.active && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{
            background: `radial-gradient(240px circle at ${spotlight.x}px ${spotlight.y}px, var(--accent-soft), transparent 70%)`,
          }}
        />
      )}
      <div className="relative">{children}</div>
    </div>
  );
}
