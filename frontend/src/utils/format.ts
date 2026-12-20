export function toNumber(value: string | number | null | undefined): number {
  if (value === null || value === undefined || value === "") return 0;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function formatINR(value: string | number | null | undefined, decimals = 2): string {
  const num = toNumber(value);
  const abs = Math.abs(num);
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(abs);
  return num < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

export function formatCompactINR(value: string | number | null | undefined): string {
  const num = toNumber(value);
  const abs = Math.abs(num);
  const prefix = num < 0 ? "-₹" : "₹";
  if (abs >= 1e7) return `${prefix}${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${prefix}${(abs / 1e5).toFixed(2)} L`;
  return formatINR(num);
}

export function formatSignedPct(value: number): string {
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${sign}${Math.abs(value).toFixed(2)}%`;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
  }).format(d);
}
