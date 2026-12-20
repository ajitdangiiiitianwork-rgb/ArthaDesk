import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { RefreshCw, Search, Star, TrendingUp } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { stocksApi } from "../../api/endpoints";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { PriceChange } from "../../components/ui/PriceChange";
import { Skeleton } from "../../components/ui/Skeleton";
import { useWatchlist } from "../../hooks/useWatchlist";
import { formatCompactINR, formatDateTime, formatINR, toNumber } from "../../utils/format";

const SECTORS = ["All", "IT", "Banking", "Energy", "FMCG", "Telecom", "Infrastructure"];

export function MarketsPage() {
  const [search, setSearch] = useState("");
  const [sector, setSector] = useState("All");
  const { symbols: watchedSymbols, toggle, isWatched } = useWatchlist();
  const [pullY, setPullY] = useState(0);
  const touchStartY = useRef<number | null>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const stocksQuery = useQuery({
    queryKey: ["stocks", "all"],
    queryFn: () => stocksApi.list({ include_benchmark: true }),
    refetchInterval: 60_000,
  });

  const refreshMutation = useMutation({
    mutationFn: stocksApi.refreshPrices,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["stocks"] }),
        queryClient.invalidateQueries({ queryKey: ["portfolio"] }),
        queryClient.invalidateQueries({ queryKey: ["orders"] }),
      ]);
    },
  });

  const allStocks = stocksQuery.data ?? [];
  const nifty = allStocks.find((s) => s.symbol === "NIFTY50");
  const tradable = allStocks.filter((s) => !s.is_benchmark);

  const watchlistStocks = useMemo(
    () => tradable.filter((s) => watchedSymbols.includes(s.symbol)),
    [tradable, watchedSymbols]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tradable.filter((s) => {
      const matchSector = sector === "All" || s.sector.toLowerCase() === sector.toLowerCase();
      const matchQuery =
        !q || s.symbol.toLowerCase().includes(q) || s.company_name.toLowerCase().includes(q);
      return matchSector && matchQuery;
    });
  }, [tradable, sector, search]);

  const niftyCurr = toNumber(nifty?.current_price);
  const niftyPrev = toNumber(nifty?.previous_close);
  const niftyDiff = niftyCurr - niftyPrev;
  const niftyPct = niftyPrev > 0 ? (niftyDiff / niftyPrev) * 100 : 0;

  return (
    <div
      className="space-y-6"
      onTouchStart={(e) => {
        if (window.scrollY <= 4) {
          touchStartY.current = e.touches[0].clientY;
        }
      }}
      onTouchMove={(e) => {
        if (touchStartY.current === null) return;
        const delta = e.touches[0].clientY - touchStartY.current;
        if (delta > 0) {
          setPullY(Math.min(64, delta * 0.45));
        }
      }}
      onTouchEnd={() => {
        if (pullY >= 46 && !refreshMutation.isPending) {
          refreshMutation.mutate();
        }
        touchStartY.current = null;
        setPullY(0);
      }}
    >
      {pullY > 8 && (
        <div
          aria-live="polite"
          className="sm:hidden flex items-center justify-center gap-2 text-xs text-[var(--text-muted)] transition-all"
          style={{ height: `${Math.round(pullY)}px` }}
        >
          <RefreshCw size={13} className={pullY >= 46 ? "text-[var(--accent)]" : ""} aria-hidden="true" />
          <span>{pullY >= 46 ? "Release to refresh NSE prices" : "Pull to refresh"}</span>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Indian Markets (NSE)</h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Live prices via Yahoo Finance, Redis-cached and auto-checked against open limit orders.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          loading={refreshMutation.isPending}
          onClick={() => refreshMutation.mutate()}
        >
          <RefreshCw
            size={14}
            className={refreshMutation.isPending ? "animate-spin" : ""}
            aria-hidden="true"
          />
          {refreshMutation.isPending ? "Refreshing NSE..." : "Refresh Live Prices"}
        </Button>
      </div>

      {/* NIFTY 50 Benchmark Strip */}
      {nifty && (
        <Card className="p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[10px] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
              <TrendingUp size={18} aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm">NIFTY 50</span>
                <span className="text-[11px] px-2 py-0.5 rounded bg-[var(--surface-subtle)] text-[var(--text-muted)]">
                  Benchmark
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Last updated {formatDateTime(nifty.last_updated)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xl font-mono-num font-semibold">
              {niftyCurr > 0 ? formatCompactINR(niftyCurr) : "—"}
            </span>
            <PriceChange value={niftyDiff} percent={niftyPct} pill size="md" />
          </div>
        </Card>
      )}

      {/* Watchlist */}
      {watchlistStocks.length > 0 && (
        <div className="space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Your Watchlist
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {watchlistStocks.map((s) => {
              const curr = toNumber(s.current_price);
              const prev = toNumber(s.previous_close);
              const diff = curr - prev;
              const pct = prev > 0 ? (diff / prev) * 100 : 0;
              return (
                <div key={s.symbol} className="relative rounded-[14px] overflow-hidden">
                  <div className="sm:hidden absolute inset-0 flex items-center justify-end gap-2 px-3 bg-[var(--surface-subtle)] border border-[var(--border)] rounded-[14px]">
                    <Link
                      to={`/app/trade?symbol=${s.symbol}`}
                      className="px-2.5 py-1 rounded-[8px] bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium"
                    >
                      Trade
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggle(s.symbol)}
                      className="px-2.5 py-1 rounded-[8px] bg-[var(--loss-soft)] text-[var(--loss)] text-xs font-medium"
                    >
                      Remove
                    </button>
                  </div>
                  <motion.div
                    drag="x"
                    dragConstraints={{ left: -140, right: 0 }}
                    dragElastic={0.12}
                    className="relative"
                  >
                    <Card
                      interactive
                      onClick={() => navigate(`/app/stocks/${s.symbol}`)}
                      className="p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm">{s.symbol}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${s.symbol} from watchlist`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggle(s.symbol);
                          }}
                          className="text-[var(--accent)] hover:opacity-75 cursor-pointer"
                        >
                          <Star size={14} fill="currentColor" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="text-lg font-mono-num font-semibold">
                        {curr > 0 ? formatINR(curr) : "—"}
                      </div>
                      <PriceChange value={diff} percent={pct} />
                    </Card>
                  </motion.div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Search & Sector Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative w-full md:max-w-xs">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by symbol or company..."
            className="w-full h-10 pl-9 pr-3 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SECTORS.map((sec) => {
            const active = sector === sec;
            return (
              <button
                key={sec}
                type="button"
                onClick={() => setSector(sec)}
                className={`px-3 py-1.5 rounded-[9px] text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--accent)] text-[var(--accent-foreground)] border-transparent"
                    : "bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)] hover:text-[var(--text)]"
                }`}
              >
                {sec}
              </button>
            );
          })}
        </div>
      </div>

      {/* Stocks Table */}
      <Card className="overflow-hidden">
        {stocksQuery.isLoading ? (
          <div className="p-5 space-y-3">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--surface-subtle)] text-xs text-[var(--text-muted)] border-b border-[var(--border)]">
                <tr>
                  <th className="px-5 py-3 font-medium">Company</th>
                  <th className="px-4 py-3 font-medium">Sector</th>
                  <th className="px-4 py-3 font-medium text-right">Live Price</th>
                  <th className="px-4 py-3 font-medium text-right">Day Change</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filtered.map((s) => {
                  const curr = toNumber(s.current_price);
                  const prev = toNumber(s.previous_close);
                  const diff = curr - prev;
                  const pct = prev > 0 ? (diff / prev) * 100 : 0;
                  const watched = isWatched(s.symbol);
                  return (
                    <tr key={s.symbol} className="hover:bg-[var(--surface-subtle)]/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/app/stocks/${s.symbol}`}
                          className="font-semibold hover:text-[var(--accent)]"
                        >
                          {s.symbol}
                        </Link>
                        <div className="text-xs text-[var(--text-muted)]">{s.company_name}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[var(--text-muted)]">{s.sector}</td>
                      <td className="px-4 py-3.5 text-right font-mono-num font-medium">
                        {curr > 0 ? formatINR(curr) : "—"}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <PriceChange value={diff} percent={pct} pill />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            aria-label={watched ? `Remove ${s.symbol} from watchlist` : `Add ${s.symbol} to watchlist`}
                            onClick={() => toggle(s.symbol)}
                            className={`p-1.5 rounded-[8px] border border-[var(--border)] cursor-pointer ${
                              watched ? "text-[var(--accent)] bg-[var(--accent-soft)]" : "text-[var(--text-muted)]"
                            }`}
                          >
                            <Star size={14} fill={watched ? "currentColor" : "none"} aria-hidden="true" />
                          </button>
                          <Link to={`/app/stocks/${s.symbol}`}>
                            <Button variant="secondary" size="sm">View & Trade</Button>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
