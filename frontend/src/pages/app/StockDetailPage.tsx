import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Newspaper, RefreshCw, Star } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { stocksApi, tradingApi } from "../../api/endpoints";
import { NewsCard } from "../../components/news/NewsCard";
import { OrderTicket } from "../../components/trading/OrderTicket";
import { StockChart } from "../../components/trading/StockChart";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { PriceChange } from "../../components/ui/PriceChange";
import { CardSkeleton, Skeleton } from "../../components/ui/Skeleton";
import { useAuth } from "../../context/AuthContext";
import { useWatchlist } from "../../hooks/useWatchlist";
import type { HistoryRange } from "../../types/api";
import { formatDateTime, formatINR, toNumber } from "../../utils/format";

export function StockDetailPage() {
  const { symbol = "TCS" } = useParams();
  const cleanSymbol = symbol.toUpperCase();
  const [range, setRange] = useState<HistoryRange>("1M");
  const { isWatched, toggle } = useWatchlist();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const detailQuery = useQuery({
    queryKey: ["stock", cleanSymbol],
    queryFn: () => stocksApi.detail(cleanSymbol),
  });

  const historyQuery = useQuery({
    queryKey: ["stock-history", cleanSymbol, range],
    queryFn: () => stocksApi.history(cleanSymbol, range),
  });

  const stocksQuery = useQuery({
    queryKey: ["stocks", "all"],
    queryFn: () => stocksApi.list({ include_benchmark: true }),
  });

  const portfolioQuery = useQuery({
    queryKey: ["portfolio"],
    queryFn: tradingApi.portfolio,
  });

  const refreshNewsMutation = useMutation({
    mutationFn: () => stocksApi.refreshNews(cleanSymbol),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock", cleanSymbol] });
      queryClient.invalidateQueries({ queryKey: ["news"] });
    },
  });

  const detail = detailQuery.data;
  const stock = detail?.stock;
  const curr = toNumber(stock?.current_price);
  const prev = toNumber(stock?.previous_close);
  const diff = curr - prev;
  const pct = prev > 0 ? (diff / prev) * 100 : 0;

  const chartPoints =
    historyQuery.data && historyQuery.data.length > 0
      ? historyQuery.data
      : detail?.prices ?? [];

  const watched = isWatched(cleanSymbol);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/app/markets"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Back to Markets
        </Link>
      </div>

      {detailQuery.isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            <CardSkeleton />
            <Skeleton className="h-72" />
          </div>
          <div className="lg:col-span-4">
            <CardSkeleton />
          </div>
        </div>
      ) : !stock ? (
        <Card className="p-8 text-center space-y-3">
          <p className="text-base font-semibold">Company not found</p>
          <Link to="/app/markets">
            <Button variant="secondary" size="sm">Return to Markets</Button>
          </Link>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Price Hero + Interactive Chart */}
            <div className="lg:col-span-8 space-y-6">
              <Card className="p-6 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h1 className="text-2xl font-semibold tracking-tight">{stock.symbol}</h1>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text-muted)]">
                        {stock.sector}
                      </span>
                    </div>
                    <p className="text-sm text-[var(--text-muted)] mt-0.5">{stock.company_name}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggle(cleanSymbol)}
                    className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-[10px] border text-xs font-medium cursor-pointer transition-colors ${
                      watched
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    <Star size={14} fill={watched ? "currentColor" : "none"} aria-hidden="true" />
                    {watched ? "In Watchlist" : "Watch"}
                  </button>
                </div>

                <div className="flex flex-wrap items-baseline gap-4">
                  <span className="text-3xl font-mono-num font-semibold">
                    {curr > 0 ? formatINR(curr) : "—"}
                  </span>
                  <PriceChange value={diff} percent={pct} showRupees pill size="md" />
                  <span className="text-xs text-[var(--text-muted)]">
                    Updated {formatDateTime(stock.last_updated)}
                  </span>
                </div>

                <StockChart
                  points={chartPoints}
                  range={range}
                  onRangeChange={setRange}
                  loading={historyQuery.isLoading}
                  positive={diff >= 0}
                />
              </Card>
            </div>

            {/* Right Sticky Order Ticket */}
            <div className="lg:col-span-4 lg:sticky lg:top-22">
              {stock.is_benchmark ? (
                <Card className="p-5 space-y-2">
                  <h2 className="text-base font-semibold">Benchmark Index</h2>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    {stock.symbol} is tracked as an Indian market benchmark so you can measure your portfolio returns against the broader market.
                  </p>
                </Card>
              ) : (
                <OrderTicket
                  stocks={stocksQuery.data ?? [stock]}
                  selectedSymbol={stock.symbol}
                  availableCash={toNumber(user?.wallet?.available_cash)}
                  holdings={portfolioQuery.data?.holdings ?? []}
                />
              )}
            </div>
          </div>

          {/* Dedicated Company News Section With Photos */}
          <section className="space-y-4 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Newspaper size={17} className="text-[var(--accent)]" aria-hidden="true" />
                <div>
                  <h2 className="text-base font-semibold">{stock.symbol} News & Articles</h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Latest coverage for {stock.company_name}
                  </p>
                </div>
              </div>

              <Button
                variant="secondary"
                size="sm"
                loading={refreshNewsMutation.isPending}
                onClick={() => refreshNewsMutation.mutate()}
              >
                <RefreshCw
                  size={13}
                  className={refreshNewsMutation.isPending ? "animate-spin" : ""}
                  aria-hidden="true"
                />
                Refresh {stock.symbol} News
              </Button>
            </div>

            {detail?.news && detail.news.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {detail.news.map((art) => (
                  <NewsCard
                    key={art.id}
                    symbol={stock.symbol}
                    title={art.title}
                    summary={art.summary}
                    imageUrl={art.image_url}
                    articleUrl={art.article_url}
                    sourceName={art.source_name}
                    publishedAt={art.published_at}
                  />
                ))}
              </div>
            ) : (
              <Card className="p-6 text-center space-y-2">
                <p className="text-sm font-medium">No articles cached for {stock.symbol} yet</p>
                <p className="text-xs text-[var(--text-muted)]">
                  Click "Refresh {stock.symbol} News" above to fetch live headlines and photos.
                </p>
              </Card>
            )}
          </section>
        </>
      )}
    </div>
  );
}
