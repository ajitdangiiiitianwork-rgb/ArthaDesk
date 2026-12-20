import * as Dialog from "@radix-ui/react-dialog";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  LayoutDashboard,
  Monitor,
  Moon,
  Newspaper,
  Repeat,
  Search,
  Settings,
  Sun,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { stocksApi } from "../../api/endpoints";
import { useTheme } from "../../context/ThemeContext";
import { formatINR } from "../../utils/format";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const NAV_ITEMS = [
  { label: "Dashboard", path: "/app/dashboard", icon: LayoutDashboard },
  { label: "Portfolio & Event Ledger", path: "/app/portfolio", icon: Briefcase },
  { label: "Markets & Watchlist", path: "/app/markets", icon: BarChart3 },
  { label: "Trade & Orders", path: "/app/trade", icon: Repeat },
  { label: "Market News", path: "/app/news", icon: Newspaper },
  { label: "Settings & Sandbox", path: "/app/settings", icon: Settings },
];

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const navigate = useNavigate();
  const { setMode } = useTheme();

  const { data: stocks = [] } = useQuery({
    queryKey: ["stocks", "all"],
    queryFn: () => stocksApi.list({ include_benchmark: true }),
    staleTime: 30_000,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActiveIndex(0);
    }
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedStocks = stocks
      .filter(
        (s) =>
          !q ||
          s.symbol.toLowerCase().includes(q) ||
          s.company_name.toLowerCase().includes(q) ||
          s.sector.toLowerCase().includes(q)
      )
      .slice(0, 6)
      .map((s) => ({
        id: `stock-${s.symbol}`,
        group: "Stocks",
        label: s.symbol,
        sub: `${s.company_name} · ${formatINR(s.current_price)}`,
        action: () => navigate(`/app/stocks/${s.symbol}`),
        icon: BarChart3,
      }));

    const matchedNav = NAV_ITEMS.filter(
      (n) => !q || n.label.toLowerCase().includes(q)
    ).map((n) => ({
      id: `nav-${n.path}`,
      group: "Navigation",
      label: n.label,
      sub: n.path,
      action: () => navigate(n.path),
      icon: n.icon,
    }));

    const themes = [
      { id: "theme-light", group: "Theme", label: "Switch to Light theme", sub: "Warm off-white", action: () => setMode("light"), icon: Sun },
      { id: "theme-dark", group: "Theme", label: "Switch to Dark theme", sub: "Soft charcoal", action: () => setMode("dark"), icon: Moon },
      { id: "theme-system", group: "Theme", label: "Use System theme", sub: "Follow OS setting", action: () => setMode("system"), icon: Monitor },
    ].filter((t) => !q || t.label.toLowerCase().includes(q));

    return [...matchedStocks, ...matchedNav, ...themes];
  }, [stocks, query, navigate, setMode]);

  const runItem = (index: number) => {
    const item = items[index];
    if (!item) return;
    item.action();
    onOpenChange(false);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]" />
        <Dialog.Content
          aria-label="Command palette"
          className="fixed left-1/2 top-[16vh] z-50 w-[calc(100%-24px)] max-w-lg -translate-x-1/2 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-lg)] overflow-hidden"
        >
          <Dialog.Title className="sr-only">Quick navigation and stock search</Dialog.Title>
          <div className="flex items-center gap-3 px-4 h-12 border-b border-[var(--border)]">
            <Search size={16} className="text-[var(--text-muted)] shrink-0" aria-hidden="true" />
            <input
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActiveIndex((i) => (items.length ? (i + 1) % items.length : 0));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActiveIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  runItem(activeIndex);
                }
              }}
              placeholder="Search TCS, RELIANCE, Portfolio, Theme..."
              className="w-full bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] outline-none"
            />
            <kbd className="hidden sm:inline-flex px-1.5 py-0.5 text-[10px] font-mono-num rounded border border-[var(--border)] text-[var(--text-muted)]">
              ESC
            </kbd>
          </div>

          <div className="max-h-80 overflow-y-auto p-2 space-y-1">
            {items.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--text-muted)]">
                No matching stocks or pages found.
              </p>
            ) : (
              items.map((item, idx) => {
                const Icon = item.icon;
                const active = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => runItem(idx)}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-[10px] text-left transition-colors cursor-pointer ${
                      active
                        ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon size={16} className="shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{item.label}</div>
                        <div className="text-xs text-[var(--text-muted)] truncate">{item.sub}</div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] shrink-0">
                      {item.group}
                      <ArrowRight size={12} aria-hidden="true" />
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
