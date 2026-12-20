import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { formatINR, formatSignedPct } from "../../utils/format";

interface PriceChangeProps {
  value: number;
  percent?: number;
  showRupees?: boolean;
  size?: "sm" | "md";
  pill?: boolean;
}

export function PriceChange({
  value,
  percent,
  showRupees = false,
  size = "sm",
  pill = false,
}: PriceChangeProps) {
  const isPositive = value > 0;
  const isNegative = value < 0;

  const colorClass = isPositive
    ? "text-[var(--gain)]"
    : isNegative
      ? "text-[var(--loss)]"
      : "text-[var(--text-muted)]";

  const pillClass = pill
    ? isPositive
      ? "bg-[var(--gain-soft)] px-2 py-0.5 rounded-[8px]"
      : isNegative
        ? "bg-[var(--loss-soft)] px-2 py-0.5 rounded-[8px]"
        : "bg-[var(--surface-subtle)] px-2 py-0.5 rounded-[8px]"
    : "";

  const Icon = isPositive ? ArrowUpRight : isNegative ? ArrowDownRight : Minus;
  const iconSize = size === "sm" ? 13 : 15;
  const textSize = size === "sm" ? "text-xs" : "text-sm";

  return (
    <span
      className={`inline-flex items-center gap-1 font-mono-num font-medium ${textSize} ${colorClass} ${pillClass}`}
    >
      <Icon size={iconSize} aria-hidden="true" />
      {showRupees && (
        <span>
          {isPositive ? "+" : ""}
          {formatINR(value)}
        </span>
      )}
      {percent !== undefined && (
        <span>{showRupees ? `(${formatSignedPct(percent)})` : formatSignedPct(percent)}</span>
      )}
    </span>
  );
}
