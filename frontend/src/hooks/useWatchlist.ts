import { useCallback, useState } from "react";

const WATCHLIST_KEY = "arthadesk_watchlist";
const DEFAULT_WATCHLIST = ["RELIANCE", "TCS", "HDFCBANK", "INFY"];

function readWatchlist(): string[] {
  try {
    const raw = localStorage.getItem(WATCHLIST_KEY);
    if (!raw) return DEFAULT_WATCHLIST;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_WATCHLIST;
  } catch {
    return DEFAULT_WATCHLIST;
  }
}

export function useWatchlist() {
  const [symbols, setSymbols] = useState<string[]>(readWatchlist);

  const persist = (next: string[]) => {
    setSymbols(next);
    try {
      localStorage.setItem(WATCHLIST_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const toggle = useCallback((symbol: string) => {
    const upper = symbol.toUpperCase();
    setSymbols((prev) => {
      const next = prev.includes(upper) ? prev.filter((s) => s !== upper) : [...prev, upper];
      try {
        localStorage.setItem(WATCHLIST_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const remove = useCallback((symbol: string) => {
    const upper = symbol.toUpperCase();
    persist(symbols.filter((s) => s !== upper));
  }, [symbols]);

  const isWatched = useCallback((symbol: string) => symbols.includes(symbol.toUpperCase()), [symbols]);

  return { symbols, toggle, remove, isWatched };
}
