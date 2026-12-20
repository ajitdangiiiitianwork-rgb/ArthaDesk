import { useEffect, useRef, useState } from "react";
import { formatINR } from "../../utils/format";

interface AnimatedNumberProps {
  value: number;
  className?: string;
  flashOnChange?: boolean;
}

export function AnimatedNumber({
  value,
  className = "",
  flashOnChange = true,
}: AnimatedNumberProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const [flash, setFlash] = useState<"up" | "down" | null>(null);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    const end = value;
    if (start === end) return;

    if (flashOnChange) {
      setFlash(end > start ? "up" : "down");
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      setDisplayValue(end);
      prevRef.current = end;
      const t = setTimeout(() => setFlash(null), 400);
      return () => clearTimeout(t);
    }

    let rafId = 0;
    const duration = 260;
    const startTime = performance.now();

    const step = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(start + (end - start) * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        prevRef.current = end;
      }
    };

    rafId = requestAnimationFrame(step);
    const flashTimer = setTimeout(() => setFlash(null), 550);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(flashTimer);
    };
  }, [value, flashOnChange]);

  const flashClass =
    flash === "up"
      ? "text-[var(--gain)]"
      : flash === "down"
        ? "text-[var(--loss)]"
        : "";

  return (
    <span className={`font-mono-num transition-colors duration-300 ${flashClass} ${className}`}>
      {formatINR(displayValue)}
    </span>
  );
}
