import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { stocksApi } from "../../api/endpoints";
import { NewsCard } from "../../components/news/NewsCard";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { CardSkeleton } from "../../components/ui/Skeleton";

export function NewsPage() {
  const [selectedSymbol, setSelectedSymbol] = useState<string>("");
  const queryClient = useQueryClient();

  const stocksQuery = useQuery({
    queryKey: ["stocks", "all"],
    queryFn: () => stocksApi.list({ include_benchmark: false }),
  });

  const newsQuery = useQuery({
    queryKey: ["news", "feed", selectedSymbol || "ALL"],
    queryFn: () => stocksApi.newsFeed(selectedSymbol || undefined),
  });

  const refreshMutation = useMutation({
    mutationFn: () => stocksApi.refreshNews(selectedSymbol || undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["news"] });
      queryClient.invalidateQueries({ queryKey: ["stock"] });
    },
  });

  const stocks = stocksQuery.data ?? [];
  const articles = newsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Market & Company News</h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Curated financial headlines paired with each NSE company page.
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
          {refreshMutation.isPending
            ? "Fetching News..."
            : selectedSymbol
              ? `Refresh ${selectedSymbol}`
              : "Refresh All News"}
        </Button>
      </div>

      {/* Company Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setSelectedSymbol("")}
          className={`px-3 py-1.5 rounded-[9px] text-xs font-medium border cursor-pointer transition-colors ${
            selectedSymbol === ""
              ? "bg-[var(--accent)] text-[var(--accent-foreground)] border-transparent"
              : "bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)] hover:text-[var(--text)]"
          }`}
        >
          All Companies
        </button>
        {stocks.map((s) => {
          const active = selectedSymbol === s.symbol;
          return (
            <button
              key={s.symbol}
              type="button"
              onClick={() => setSelectedSymbol(s.symbol)}
              className={`px-3 py-1.5 rounded-[9px] text-xs font-mono-num font-medium border cursor-pointer transition-colors ${
                active
                  ? "bg-[var(--accent)] text-[var(--accent-foreground)] border-transparent"
                  : "bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)] hover:text-[var(--text)]"
              }`}
            >
              {s.symbol}
            </button>
          );
        })}
      </div>

      {newsQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : articles.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <p className="text-sm font-medium">No headlines cached for this selection yet</p>
          <p className="text-xs text-[var(--text-muted)]">
            Click the refresh button above to fetch live articles and photos.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {articles.map((item) => (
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
    </div>
  );
}
