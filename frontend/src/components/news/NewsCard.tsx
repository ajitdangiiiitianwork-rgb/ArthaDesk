import { ExternalLink, Newspaper } from "lucide-react";
import { useState } from "react";
import { formatDateTime } from "../../utils/format";
import { Card } from "../ui/Card";

interface NewsCardProps {
  title: string;
  summary: string | null;
  imageUrl: string | null;
  articleUrl: string;
  sourceName: string | null;
  publishedAt: string | null;
  symbol?: string;
}

export function NewsCard({
  title,
  summary,
  imageUrl,
  articleUrl,
  sourceName,
  publishedAt,
  symbol,
}: NewsCardProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <a
      href={articleUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="block group focus:outline-none"
    >
      <Card interactive className="h-full flex flex-col">
        <div className="aspect-[16/9] w-full overflow-hidden bg-[var(--surface-subtle)] border-b border-[var(--border)]">
          {imageUrl && !imgError ? (
            <img
              src={imageUrl}
              alt={title}
              loading="lazy"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center text-[var(--text-muted)] gap-1.5">
              <Newspaper size={22} aria-hidden="true" />
              <span className="text-[11px]">{sourceName || "Market Update"}</span>
            </div>
          )}
        </div>

        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
              <div className="flex items-center gap-2 min-w-0">
                {symbol && (
                  <span className="font-mono-num font-semibold px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)]">
                    {symbol}
                  </span>
                )}
                <span className="truncate">{sourceName || "Financial Desk"}</span>
              </div>
              <span className="shrink-0">{formatDateTime(publishedAt)}</span>
            </div>

            <h3 className="text-sm font-semibold leading-snug text-[var(--text)] group-hover:text-[var(--accent)] transition-colors line-clamp-2">
              {title}
            </h3>

            {summary && (
              <p className="text-xs text-[var(--text-muted)] leading-relaxed line-clamp-2">
                {summary}
              </p>
            )}
          </div>

          <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)]">
            Read full article
            <ExternalLink size={12} aria-hidden="true" />
          </span>
        </div>
      </Card>
    </a>
  );
}
