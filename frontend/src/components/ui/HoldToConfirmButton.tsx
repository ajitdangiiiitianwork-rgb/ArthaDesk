import { useEffect, useRef, useState } from "react";

interface HoldToConfirmButtonProps {
  label: string;
  holdingLabel?: string;
  onConfirm: () => void | Promise<void>;
  disabled?: boolean;
  loading?: boolean;
  tone?: "buy" | "sell";
  durationMs?: number;
}

export function HoldToConfirmButton({
  label,
  holdingLabel = "Keep holding to place order...",
  onConfirm,
  disabled = false,
  loading = false,
  tone = "buy",
  durationMs = 700,
}: HoldToConfirmButtonProps) {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const firedRef = useRef(false);

  const stop = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setHolding(false);
    setProgress(0);
    firedRef.current = false;
  };

  useEffect(() => stop, []);

  const startHold = () => {
    if (disabled || loading || holding) return;
    setHolding(true);
    firedRef.current = false;
    startRef.current = performance.now();

    const tick = (now: number) => {
      const pct = Math.min(((now - startRef.current) / durationMs) * 100, 100);
      setProgress(pct);
      if (pct >= 100 && !firedRef.current) {
        firedRef.current = true;
        stop();
        void onConfirm();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const baseBg =
    tone === "buy"
      ? "bg-[var(--gain)] text-white"
      : "bg-[var(--loss)] text-white";

  return (
    <button
      type="button"
      disabled={disabled || loading}
      onMouseDown={startHold}
      onMouseUp={stop}
      onMouseLeave={stop}
      onTouchStart={startHold}
      onTouchEnd={stop}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={stop}
      aria-label={`${label} (hold to confirm)`}
      className={`relative w-full h-11 rounded-[12px] overflow-hidden font-medium text-sm select-none transition-opacity cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${baseBg}`}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 bg-black/20 transition-none"
        style={{ width: `${progress}%` }}
      />
      <span className="relative z-10 flex items-center justify-center gap-2 px-4">
        {loading ? "Placing order..." : holding ? holdingLabel : `${label} (Hold)`}
      </span>
    </button>
  );
}
