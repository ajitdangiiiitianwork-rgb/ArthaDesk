import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, History, RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { tradingApi } from "../../api/endpoints";
import { AnimatedNumber } from "../../components/ui/AnimatedNumber";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { InfoTooltip } from "../../components/ui/InfoTooltip";
import { PriceChange } from "../../components/ui/PriceChange";
import { CardSkeleton, Skeleton } from "../../components/ui/Skeleton";
import { formatDateTime, formatINR, toNumber } from "../../utils/format";

const ALLOCATION_COLORS = [
  "var(--accent)",
  "var(--gain)",
  "#7C6F9F",
  "#B5824A",
  "#5B6773",
];

export function PortfolioPage() {
  const portfolioQuery = useQuery({
    queryKey: ["portfolio"],
    queryFn: tradingApi.portfolio,
  });

  const replayQuery = useQuery({
    queryKey: ["replay"],
    queryFn: tradingApi.replayWallet,
  });

  const eventsQuery = useQuery({
    queryKey: ["events"],
    queryFn: tradingApi.events,
  });

  const p = portfolioQuery.data;
  const replay = replayQuery.data;
  const events = eventsQuery.data ?? [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Portfolio & Wealth Ledger</h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Live holdings, allocation, realized vs. unrealized P&L, and event-store verification.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            portfolioQuery.refetch();
            replayQuery.refetch();
            eventsQuery.refetch();
          }}
        >
          <RefreshCw size={14} aria-hidden="true" />
          Verify & Refresh
        </Button>
      </div>

      {/* Summary Grid */}
      {portfolioQuery.isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : p ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-5 space-y-2">
            <span className="text-xs text-[var(--text-muted)]">Invested Capital</span>
            <div className="text-2xl font-semibold">
              <AnimatedNumber value={toNumber(p.total_invested)} />
            </div>
            <p className="text-xs text-[var(--text-muted)] font-mono-num">
              Current: {formatINR(p.total_holdings_value)}
            </p>
          </Card>

          <Card className="p-5 space-y-2">
            <span className="text-xs text-[var(--text-muted)] inline-flex items-center gap-1.5">
              Unrealized P&L
              <InfoTooltip text="Paper gain or loss on shares you still own right now." />
            </span>
            <div className="text-2xl font-semibold">
              <AnimatedNumber value={toNumber(p.unrealized_pnl)} />
            </div>
            <PriceChange
              value={toNumber(p.unrealized_pnl)}
              percent={
                toNumber(p.total_invested) > 0
                  ? (toNumber(p.unrealized_pnl) / toNumber(p.total_invested)) * 100
                  : 0
              }
              pill
            />
          </Card>

          <Card className="p-5 space-y-2">
            <span className="text-xs text-[var(--text-muted)] inline-flex items-center gap-1.5">
              Realized P&L
              <InfoTooltip text="Profit or loss locked in from completed SELL trades, net of brokerage fees." />
            </span>
            <div className="text-2xl font-semibold">
              <AnimatedNumber value={toNumber(p.realized_pnl)} />
            </div>
            <p className="text-xs text-[var(--text-muted)] font-mono-num">
              Win rate: {p.win_rate_pct}% ({p.total_sell_trades} sells)
            </p>
          </Card>

          <Card className="p-5 space-y-2">
            <span className="text-xs text-[var(--text-muted)]">Best / Worst Pick</span>
            <div className="text-base font-semibold font-mono-num">
              {p.best_holding ? `${p.best_holding} / ${p.worst_holding}` : "—"}
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Cash buffer: {formatINR(p.total_cash)}
            </p>
          </Card>
        </div>
      ) : null}

      {/* Allocation Bar + Risk Alerts */}
      {p && p.holdings.length > 0 && (
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold inline-flex items-center gap-1.5">
              Stock Allocation
              <InfoTooltip text="Percentage of your stock portfolio held in each company. Keeping any single stock under 35% reduces concentration risk." />
            </h2>
            <span className="text-xs text-[var(--text-muted)] font-mono-num">
              {p.holdings.length} position{p.holdings.length > 1 ? "s" : ""}
            </span>
          </div>

          <div className="h-3 w-full rounded-full overflow-hidden flex bg-[var(--surface-subtle)]">
            {p.holdings.map((h, i) => (
              <div
                key={h.symbol}
                title={`${h.symbol}: ${h.weight_pct}%`}
                style={{
                  width: `${Math.max(toNumber(h.weight_pct), 2)}%`,
                  backgroundColor: ALLOCATION_COLORS[i % ALLOCATION_COLORS.length],
                }}
                className="h-full border-r border-[var(--surface)] last:border-r-0"
              />
            ))}
          </div>

          <div className="flex flex-wrap gap-4 text-xs">
            {p.holdings.map((h, i) => (
              <div key={h.symbol} className="inline-flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: ALLOCATION_COLORS[i % ALLOCATION_COLORS.length] }}
                />
                <span className="font-medium">{h.symbol}</span>
                <span className="font-mono-num text-[var(--text-muted)]">{h.weight_pct}%</span>
              </div>
            ))}
          </div>

          {p.risk_alerts.length > 0 && (
            <div className="pt-3 border-t border-[var(--border)] flex items-start gap-2.5 text-xs text-[var(--loss)]">
              <ShieldAlert size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                {p.risk_alerts.map((a) => (
                  <p key={a}>{a}</p>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Holdings Table */}
      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
          <h2 className="text-base font-semibold">Holdings Breakdown</h2>
          <Link to="/app/trade" className="text-xs font-medium text-[var(--accent)] hover:underline">
            Trade shares
          </Link>
        </div>

        {!p || p.holdings.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--text-muted)]">
            You do not own any shares right now.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--surface-subtle)] text-xs text-[var(--text-muted)] border-b border-[var(--border)]">
                <tr>
                  <th className="px-5 py-3 font-medium">Company</th>
                  <th className="px-4 py-3 font-medium text-right">Qty (Free / Locked)</th>
                  <th className="px-4 py-3 font-medium text-right">Avg Buy</th>
                  <th className="px-4 py-3 font-medium text-right">Live Price</th>
                  <th className="px-4 py-3 font-medium text-right">Current Value</th>
                  <th className="px-5 py-3 font-medium text-right">Unrealized P&L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {p.holdings.map((h) => (
                  <tr key={h.symbol} className="hover:bg-[var(--surface-subtle)]/60 transition-colors">
                    <td className="px-5 py-3.5">
                      <Link to={`/app/stocks/${h.symbol}`} className="font-semibold hover:text-[var(--accent)]">
                        {h.symbol}
                      </Link>
                      <div className="text-xs text-[var(--text-muted)]">{h.sector}</div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono-num">
                      {h.total_qty}{" "}
                      <span className="text-xs text-[var(--text-muted)]">
                        ({h.available_qty}/{h.locked_qty})
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono-num">
                      {formatINR(h.avg_buy_price)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono-num">
                      {formatINR(h.current_price)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono-num font-medium">
                      {formatINR(h.current_value)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <PriceChange
                        value={toNumber(h.unrealized_pnl)}
                        percent={toNumber(h.unrealized_pnl_pct)}
                        showRupees
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Event Sourcing Audit + Immutable Passbook */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold inline-flex items-center gap-2">
              <ShieldCheck size={17} className="text-[var(--accent)]" aria-hidden="true" />
              Event Replay Audit
            </h2>
            {replay && (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  replay.in_sync
                    ? "bg-[var(--gain-soft)] text-[var(--gain)]"
                    : "bg-[var(--loss-soft)] text-[var(--loss)]"
                }`}
              >
                <CheckCircle2 size={12} aria-hidden="true" />
                {replay.in_sync ? "In Sync" : "Mismatch"}
              </span>
            )}
          </div>

          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            Reconstructs your wallet balance strictly from immutable ledger events and verifies it matches your live balance down to the paisa.
          </p>

          {replayQuery.isLoading ? (
            <Skeleton className="h-24" />
          ) : replay ? (
            <div className="rounded-[10px] bg-[var(--surface-subtle)] border border-[var(--border)] p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Wallet events replayed</span>
                <span className="font-mono-num font-semibold">{replay.events_replayed}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Replayed available</span>
                <span className="font-mono-num">{formatINR(replay.replayed_available_cash)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Projected available</span>
                <span className="font-mono-num">{formatINR(replay.projected_available_cash)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Replayed locked</span>
                <span className="font-mono-num">{formatINR(replay.replayed_locked_cash)}</span>
              </div>
            </div>
          ) : null}
        </Card>

        <Card className="lg:col-span-7 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold inline-flex items-center gap-2">
              <History size={17} className="text-[var(--accent)]" aria-hidden="true" />
              Immutable Event Passbook
            </h2>
            <span className="text-xs text-[var(--text-muted)] font-mono-num">
              Latest {events.length} events
            </span>
          </div>

          {eventsQuery.isLoading ? (
            <Skeleton className="h-40" />
          ) : events.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">No events recorded yet.</p>
          ) : (
            <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border)] pr-1">
              {events.map((ev) => (
                <div key={ev.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num font-semibold text-[var(--accent)]">
                        {ev.event_type}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        #{ev.id} · {ev.aggregate_type}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] font-mono-num truncate mt-0.5">
                      {JSON.stringify(ev.payload)}
                    </p>
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                    {formatDateTime(ev.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
