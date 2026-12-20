import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Briefcase, Newspaper, Plus, RefreshCw, ShieldAlert, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { stocksApi, tradingApi } from "../../api/endpoints";
import { NewsCard } from "../../components/news/NewsCard";
import { AnimatedNumber } from "../../components/ui/AnimatedNumber";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { InfoTooltip } from "../../components/ui/InfoTooltip";
import { PriceChange } from "../../components/ui/PriceChange";
import { CardSkeleton, Skeleton } from "../../components/ui/Skeleton";
import { formatCompactINR, formatINR, toNumber } from "../../utils/format";

export function DashboardPage() {
  const portfolioQuery = useQuery({
    queryKey: ["portfolio"],
    queryFn: tradingApi.portfolio,
  });

  const stocksQuery = useQuery({
    queryKey: ["stocks", "all"],
    queryFn: () => stocksApi.list({ include_benchmark: true }),
  });

  const newsQuery = useQuery({
    queryKey: ["news", "feed"],
    queryFn: () => stocksApi.newsFeed(),
  });

  const portfolio = portfolioQuery.data;
  const stocks = stocksQuery.data ?? [];
  const news = (newsQuery.data ?? []).slice(0, 3);

  const nifty = stocks.find((s) => s.symbol === "NIFTY50");
  const niftyPrice = toNumber(nifty?.current_price);
  const niftyPrev = toNumber(nifty?.previous_close);
  const niftyDiff = niftyPrice - niftyPrev;
  const niftyPct = niftyPrev > 0 ? (niftyDiff / niftyPrev) * 100 : 0;

  const totalNetWorth = toNumber(portfolio?.total_net_worth);
  const totalPnl = toNumber(portfolio?.total_pnl);
  const totalInvested = toNumber(portfolio?.total_invested);
  const totalPnlPct = totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Track your sandbox portfolio against live Indian equities.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link to="/app/settings">
            <Button variant="secondary" size="sm">
              <Plus size={14} aria-hidden="true" />
              Add Sandbox Cash
            </Button>
          </Link>
          <Link to="/app/trade">
            <Button size="sm">
              Place Order
              <ArrowRight size={14} aria-hidden="true" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Hero Metrics Bento */}
      {portfolioQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : portfolioQuery.isError ? (
        <Card className="p-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium">Unable to load portfolio summary</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Check that your backend API is running on port 8000.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => portfolioQuery.refetch()}>
            <RefreshCw size={14} aria-hidden="true" />
            Retry
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-5 md:col-span-1 space-y-3">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                Total Net Worth
                <InfoTooltip text="Available cash + locked cash + current market value of all your stock holdings." />
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-medium">
                Sandbox
              </span>
            </div>
            <div className="text-3xl font-semibold tracking-tight">
              <AnimatedNumber value={totalNetWorth} />
            </div>
            <div className="flex items-center gap-2">
              <PriceChange value={totalPnl} percent={totalPnlPct} showRupees pill />
              <span className="text-xs text-[var(--text-muted)]">overall P&L</span>
            </div>
          </Card>

          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                Buying Power
                <InfoTooltip text="Cash immediately available for new Market or Limit Buy orders. Locked cash sits inside open Limit Buy orders." />
              </span>
              <Briefcase size={15} aria-hidden="true" />
            </div>
            <div className="text-2xl font-semibold">
              <AnimatedNumber value={toNumber(portfolio?.available_cash)} />
            </div>
            <p className="text-xs text-[var(--text-muted)] font-mono-num">
              Locked in open orders: {formatINR(portfolio?.locked_cash)}
            </p>
          </Card>

          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>NIFTY 50 Benchmark</span>
              <TrendingUp size={15} aria-hidden="true" />
            </div>
            <div className="text-2xl font-mono-num font-semibold">
              {niftyPrice > 0 ? formatCompactINR(niftyPrice) : "Not loaded"}
            </div>
            <div className="flex items-center justify-between text-xs">
              <PriceChange value={niftyDiff} percent={niftyPct} pill />
              <span className="text-[var(--text-muted)] font-mono-num">
                Win rate: {portfolio?.win_rate_pct}%
              </span>
            </div>
          </Card>
        </div>
      )}

      {/* Risk Alerts Banner (if any) */}
      {portfolio && portfolio.risk_alerts.length > 0 && (
        <Card className="p-4 border-[var(--border-strong)] bg-[var(--surface-subtle)]">
          <div className="flex items-start gap-3">
            <ShieldAlert size={18} className="text-[var(--loss)] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Portfolio Risk Guardrails
              </p>
              <ul className="space-y-1 text-xs text-[var(--text)]">
                {portfolio.risk_alerts.map((alert) => (
                  <li key={alert}>{alert}</li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      )}

      {/* Split Layout: Holdings Preview + Quick Market Movers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold">Active Holdings</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Invested {formatINR(portfolio?.total_invested)} · Current{" "}
                {formatINR(portfolio?.total_holdings_value)}
              </p>
            </div>
            <Link
              to="/app/portfolio"
              className="text-xs font-medium text-[var(--accent)] hover:underline inline-flex items-center gap-1"
            >
              Full portfolio <ArrowRight size={12} aria-hidden="true" />
            </Link>
          </div>

          {!portfolio || portfolio.holdings.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-[var(--border)] rounded-[12px] space-y-2">
              <p className="text-sm font-medium">No stocks in your portfolio yet</p>
              <p className="text-xs text-[var(--text-muted)]">
                Explore NSE companies and place your first sandbox trade.
              </p>
              <div className="pt-2">
                <Link to="/app/markets">
                  <Button variant="secondary" size="sm">Browse Markets</Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {portfolio.holdings.slice(0, 5).map((h) => {
                const pnl = toNumber(h.unrealized_pnl);
                const pct = toNumber(h.unrealized_pnl_pct);
                return (
                  <Link
                    key={h.symbol}
                    to={`/app/stocks/${h.symbol}`}
                    className="py-3 flex items-center justify-between gap-4 hover:bg-[var(--surface-subtle)] -mx-2 px-2 rounded-[8px] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{h.symbol}</span>
                        <span className="text-[11px] text-[var(--text-muted)] font-mono-num">
                          {h.total_qty} sh
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] truncate">
                        Avg {formatINR(h.avg_buy_price)} · Weight {h.weight_pct}%
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-mono-num font-medium">
                        {formatINR(h.current_value)}
                      </div>
                      <PriceChange value={pnl} percent={pct} showRupees />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">NSE Market Snapshot</h2>
            <Link
              to="/app/markets"
              className="text-xs font-medium text-[var(--accent)] hover:underline inline-flex items-center gap-1"
            >
              All stocks <ArrowRight size={12} aria-hidden="true" />
            </Link>
          </div>

          {stocksQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {stocks
                .filter((s) => !s.is_benchmark)
                .slice(0, 5)
                .map((s) => {
                  const curr = toNumber(s.current_price);
                  const prev = toNumber(s.previous_close);
                  const diff = curr - prev;
                  const pct = prev > 0 ? (diff / prev) * 100 : 0;
                  return (
                    <Link
                      key={s.symbol}
                      to={`/app/stocks/${s.symbol}`}
                      className="py-2.5 flex items-center justify-between gap-3 hover:bg-[var(--surface-subtle)] -mx-2 px-2 rounded-[8px] transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold">{s.symbol}</div>
                        <div className="text-xs text-[var(--text-muted)] truncate">{s.sector}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-mono-num font-medium">
                          {curr > 0 ? formatINR(curr) : "—"}
                        </div>
                        <PriceChange value={diff} percent={pct} />
                      </div>
                    </Link>
                  );
                })}
            </div>
          )}
        </Card>
      </div>

      {/* Latest Market News */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Newspaper size={17} className="text-[var(--accent)]" aria-hidden="true" />
            <h2 className="text-base font-semibold">Latest Market Headlines</h2>
          </div>
          <Link
            to="/app/news"
            className="text-xs font-medium text-[var(--accent)] hover:underline inline-flex items-center gap-1"
          >
            All news <ArrowRight size={12} aria-hidden="true" />
          </Link>
        </div>

        {newsQuery.isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : news.length === 0 ? (
          <Card className="p-6 text-center space-y-2">
            <p className="text-sm font-medium">No articles cached yet</p>
            <p className="text-xs text-[var(--text-muted)]">
              Open the News tab to fetch live headlines and photos for your tracked companies.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {news.map((item) => (
              <NewsCard
                key={item.id}
                symbol={item.symbol}
                title={item.title}
                summary={item.summary}
                imageUrl={item.image_url}
                articleUrl={item.article_url}
                sourceName={item.source_name}
                publishedAt={item.published_at}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
