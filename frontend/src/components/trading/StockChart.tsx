import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { HistoryRange, StockPricePoint } from "../../types/api";
import { formatDateTime, formatINR, formatShortDate, toNumber } from "../../utils/format";
import { Skeleton } from "../ui/Skeleton";

interface StockChartProps {
  points: StockPricePoint[];
  range: HistoryRange;
  onRangeChange: (next: HistoryRange) => void;
  loading?: boolean;
  positive?: boolean;
}

const RANGES: HistoryRange[] = ["1D", "1W", "1M", "1Y", "ALL"];

export function StockChart({
  points,
  range,
  onRangeChange,
  loading = false,
  positive = true,
}: StockChartProps) {
  const [hovered, setHovered] = useState<{ price: number; label: string } | null>(null);

  const chartData = useMemo(
    () =>
      points.map((p) => ({
        price: toNumber(p.price),
        recordedAt: p.recorded_at,
        shortDate: formatShortDate(p.recorded_at),
      })),
    [points]
  );

  const strokeColor = positive ? "var(--gain)" : "var(--loss)";
  const gradientId = positive ? "arthaGainGrad" : "arthaLossGrad";

  const latestPoint = chartData.length > 0 ? chartData[chartData.length - 1] : null;
  const activePrice = hovered ? hovered.price : latestPoint?.price ?? 0;
  const activeDate = hovered
    ? hovered.label
    : latestPoint
      ? formatDateTime(latestPoint.recordedAt)
      : "No recorded points";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-[var(--text-muted)]">
            {hovered ? "Selected point" : "Latest point"} · {activeDate}
          </p>
          <p className="text-lg font-mono-num font-semibold mt-0.5">
            {activePrice > 0 ? formatINR(activePrice) : "—"}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Chart time range"
          className="inline-flex items-center p-1 rounded-[10px] bg-[var(--surface-subtle)] border border-[var(--border)]"
        >
          {RANGES.map((r) => {
            const active = range === r;
            return (
              <button
                key={r}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => onRangeChange(r)}
                className={`px-2.5 py-1 text-xs font-mono-num font-medium rounded-[7px] transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--surface)] text-[var(--accent)] shadow-xs"
                    : "text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {r}
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-64 w-full">
        {loading ? (
          <Skeleton className="h-full w-full rounded-[12px]" />
        ) : chartData.length === 0 ? (
          <div className="h-full rounded-[12px] border border-dashed border-[var(--border)] flex flex-col items-center justify-center text-center px-4">
            <p className="text-sm font-medium">No price history yet</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Refresh prices from Markets to record live NSE data points.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              onMouseMove={(state) => {
                const rawIdx = state?.activeTooltipIndex;
                const idx = typeof rawIdx === "number" ? rawIdx : Number(rawIdx);
                const point = Number.isInteger(idx) && idx >= 0 ? chartData[idx] : undefined;
                if (point) {
                  setHovered({
                    price: point.price,
                    label: formatDateTime(point.recordedAt),
                  });
                }
              }}
              onMouseLeave={() => setHovered(null)}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={strokeColor} stopOpacity={0.22} />
                  <stop offset="95%" stopColor={strokeColor} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="shortDate"
                axisLine={false}
                tickLine={false}
                minTickGap={28}
                tick={{ fontSize: 11, fill: "var(--text-muted)" }}
              />
              <YAxis
                domain={["auto", "auto"]}
                axisLine={false}
                tickLine={false}
                width={64}
                tickFormatter={(v) => `₹${Math.round(Number(v))}`}
                tick={{ fontSize: 11, fill: "var(--text-muted)" }}
              />
              <Tooltip
                cursor={{ stroke: "var(--border-strong)", strokeDasharray: "3 3" }}
                content={() => null}
              />
              <Area
                type="monotone"
                dataKey="price"
                stroke={strokeColor}
                strokeWidth={2}
                fill={`url(#${gradientId})`}
                animationDuration={300}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
