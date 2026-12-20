import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Database,
  Lock,
  Newspaper,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BrandLogo } from "../components/ui/Logo";
import { ThemeSwitcher } from "../components/ui/ThemeSwitcher";
import { useAuth } from "../context/AuthContext";
import { formatINR } from "../utils/format";

const SECTIONS = [
  { id: "sandbox", label: "Sandbox" },
  { id: "portfolio", label: "Portfolio" },
  { id: "markets", label: "Markets" },
  { id: "trading", label: "Trading" },
  { id: "news", label: "News" },
  { id: "trust", label: "Trust" },
] as const;

const PREVIEW_SERIES: Record<
  string,
  {
    name: string;
    sector: string;
    price: number;
    changePct: number;
    points: { t: string; p: number }[];
  }
> = {
  TCS: {
    name: "Tata Consultancy Services",
    sector: "Information Technology",
    price: 3942.5,
    changePct: 1.42,
    points: [
      { t: "09:15", p: 3888 },
      { t: "10:30", p: 3901 },
      { t: "11:45", p: 3895 },
      { t: "13:00", p: 3918 },
      { t: "14:15", p: 3930 },
      { t: "15:30", p: 3942.5 },
    ],
  },
  HDFCBANK: {
    name: "HDFC Bank Ltd.",
    sector: "Financial Services",
    price: 1718.2,
    changePct: 0.86,
    points: [
      { t: "09:15", p: 1703 },
      { t: "10:30", p: 1707 },
      { t: "11:45", p: 1701 },
      { t: "13:00", p: 1711 },
      { t: "14:15", p: 1714 },
      { t: "15:30", p: 1718.2 },
    ],
  },
  INFY: {
    name: "Infosys Ltd.",
    sector: "Information Technology",
    price: 1864.4,
    changePct: -0.45,
    points: [
      { t: "09:15", p: 1873 },
      { t: "10:30", p: 1876 },
      { t: "11:45", p: 1869 },
      { t: "13:00", p: 1861 },
      { t: "14:15", p: 1866 },
      { t: "15:30", p: 1864.4 },
    ],
  },
};

export function LandingPage() {
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 });

  const [activeSection, setActiveSection] = useState<string>("sandbox");
  const [demoSymbol, setDemoSymbol] = useState<keyof typeof PREVIEW_SERIES>("TCS");
  const [demoSide, setDemoSide] = useState<"BUY" | "SELL">("BUY");
  const [demoQty, setDemoQty] = useState<number>(5);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: 0.05 }
    );

    for (const sec of SECTIONS) {
      const el = document.getElementById(sec.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  function scrollToSection(id: string) {
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 76;
    window.scrollTo({
      top,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }

  const revealProps = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 16 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.18 },
        transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const },
      };

  const activeDemo = PREVIEW_SERIES[demoSymbol];
  const estimatedGross = activeDemo.price * demoQty;
  const estimatedFee = estimatedGross * 0.0005;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Scroll progress bar */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: prefersReducedMotion ? scrollYProgress : scaleX }}
        className="fixed top-0 left-0 right-0 h-[2px] bg-[var(--accent)] origin-left z-50"
      />

      {/* Sticky Minimal Navbar */}
      <header className="sticky top-0 z-40 h-16 border-b border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
            }}
            className="flex items-center gap-2.5 shrink-0"
          >
            <BrandLogo className="h-7 w-7" />
            <span className="font-semibold text-base tracking-tight">ArthaDesk</span>
          </a>

          <nav aria-label="Landing page sections" className="hidden md:flex items-center gap-1">
            {SECTIONS.map((sec) => {
              const isActive = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => scrollToSection(sec.id)}
                  className={`px-3 py-1.5 rounded-[8px] text-xs font-medium transition-colors cursor-pointer ${
                    isActive
                      ? "text-[var(--accent)] bg-[var(--accent-soft)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {sec.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeSwitcher />
            {user ? (
              <Link
                to="/app/dashboard"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[10px] bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-xs font-medium transition-colors"
              >
                Open workspace
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden sm:inline-flex items-center h-9 px-3 rounded-[10px] text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[10px] bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-xs font-medium transition-colors"
                >
                  Start practicing
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* 1. Hero Section */}
        <section id="hero" className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-16 sm:pt-20 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text-muted)]">
                <ShieldCheck size={14} className="text-[var(--accent)]" aria-hidden="true" />
                Sandbox practice · Real NSE quotes · Zero real money
              </div>

              <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.12]">
                Practice NSE stock investing with virtual capital and a verifiable ledger.
              </h1>

              <p className="text-base text-[var(--text-muted)] leading-relaxed max-w-xl">
                ArthaDesk gives you ₹1,00,000 in practice funds to place market and limit orders, track
                unrealized and realized returns, and read company news before risking a single real rupee.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to={user ? "/app/dashboard" : "/register"}
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-[12px] bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-medium transition-colors"
                >
                  {user ? "Go to my portfolio" : "Open ₹1,00,000 sandbox"}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => scrollToSection("sandbox")}
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-sm font-medium text-[var(--text)] transition-colors cursor-pointer"
                >
                  See how it works
                </button>
              </div>

              <dl className="grid grid-cols-3 gap-4 pt-4 border-t border-[var(--border)] max-w-md">
                <div>
                  <dt className="text-xs text-[var(--text-muted)]">Starting balance</dt>
                  <dd className="mt-1 text-base font-semibold font-mono-num">₹1,00,000</dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--text-muted)]">Order types</dt>
                  <dd className="mt-1 text-base font-semibold">Market & Limit</dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--text-muted)]">Audit check</dt>
                  <dd className="mt-1 text-base font-semibold">Event replay</dd>
                </div>
              </dl>
            </div>

            {/* Interactive Product Preview */}
            <div className="lg:col-span-6">
              <div className="surface-card p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider font-medium text-[var(--text-muted)]">
                      Interactive Preview · NSE Quote
                    </span>
                    <div className="mt-1 flex items-baseline gap-2.5">
                      <span className="text-lg font-semibold">{demoSymbol}</span>
                      <span className="text-xs text-[var(--text-muted)]">{activeDemo.name}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 rounded-[10px] border border-[var(--border)] bg-[var(--surface-subtle)] p-1">
                    {(Object.keys(PREVIEW_SERIES) as Array<keyof typeof PREVIEW_SERIES>).map((sym) => (
                      <button
                        key={sym}
                        type="button"
                        onClick={() => setDemoSymbol(sym)}
                        className={`px-2.5 py-1 rounded-[7px] text-xs font-medium transition-colors cursor-pointer ${
                          demoSymbol === sym
                            ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
                            : "text-[var(--text-muted)] hover:text-[var(--text)]"
                        }`}
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-semibold font-mono-num">
                    {formatINR(activeDemo.price)}
                  </span>
                  <span
                    className={`text-xs font-medium font-mono-num px-2 py-0.5 rounded-md ${
                      activeDemo.changePct >= 0
                        ? "bg-[var(--gain-soft)] text-[var(--gain)]"
                        : "bg-[var(--loss-soft)] text-[var(--loss)]"
                    }`}
                  >
                    {activeDemo.changePct >= 0 ? "+" : ""}
                    {activeDemo.changePct.toFixed(2)}% today
                  </span>
                </div>

                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={activeDemo.points} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="landingPreviewFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.18} />
                          <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="t" tick={{ fontSize: 11, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} />
                      <YAxis domain={["dataMin - 8", "dataMax + 8"]} hide />
                      <RechartsTooltip
                        contentStyle={{
                          background: "var(--surface)",
                          border: "1px solid var(--border)",
                          borderRadius: "10px",
                          fontSize: "12px",
                          color: "var(--text)",
                        }}
                        formatter={(val) => [formatINR(Number(val)), demoSymbol]}
                      />
                      <Area
                        type="monotone"
                        dataKey="p"
                        stroke="var(--accent)"
                        strokeWidth={2}
                        fill="url(#landingPreviewFill)"
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[var(--border)] text-xs">
                  <div className="p-3 rounded-[10px] bg-[var(--surface-subtle)]">
                    <span className="text-[var(--text-muted)]">Practice Buying Power</span>
                    <div className="mt-1 font-semibold font-mono-num">₹1,00,000.00</div>
                  </div>
                  <div className="p-3 rounded-[10px] bg-[var(--surface-subtle)]">
                    <span className="text-[var(--text-muted)]">Est. Order (10 shares)</span>
                    <div className="mt-1 font-semibold font-mono-num">
                      {formatINR(activeDemo.price * 10)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. How the Sandbox Works */}
        <section id="sandbox" className="border-t border-[var(--border)] bg-[var(--surface-subtle)]/55 py-16 sm:py-22">
          <motion.div {...revealProps} className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl space-y-2">
              <span className="text-xs font-medium uppercase tracking-wider text-[var(--accent)]">
                How the sandbox works
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                Learn order mechanics before risking real savings.
              </h2>
              <p className="text-sm text-[var(--text-muted)]">
                Every new account starts with ₹1,00,000 virtual INR. Deposit more practice funds or
                reset back to ₹1,00,000 whenever you want a clean slate.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="surface-card p-6 space-y-3">
                <span className="font-mono-num text-xs text-[var(--text-muted)]">01</span>
                <h3 className="text-base font-semibold">Funded at sign up</h3>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                  Receive ₹1,00,000.00 immediately in your sandbox wallet with zero KYC friction or bank
                  transfers.
                </p>
              </div>
              <div className="surface-card p-6 space-y-3">
                <span className="font-mono-num text-xs text-[var(--text-muted)]">02</span>
                <h3 className="text-base font-semibold">Cash & share locking</h3>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                  Open limit buys reserve required cash + fee; open limit sells lock shares so you never
                  accidentally oversell.
                </p>
              </div>
              <div className="surface-card p-6 space-y-3">
                <span className="font-mono-num text-xs text-[var(--text-muted)]">03</span>
                <h3 className="text-base font-semibold">Instant 1-click reset</h3>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                  Done testing a strategy? Reset your sandbox back to ₹1,00,000 from Settings while
                  preserving a complete audit trail.
                </p>
              </div>
            </div>
          </motion.div>
        </section>

        {/* 3. Portfolio Analytics (Bento split) */}
        <section id="portfolio" className="py-16 sm:py-22 max-w-6xl mx-auto px-4 sm:px-6">
          <motion.div
            {...revealProps}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
          >
            <div className="lg:col-span-5 space-y-4">
              <span className="text-xs font-medium uppercase tracking-wider text-[var(--accent)]">
                Portfolio
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                See invested cost, live value, and realized P&L in one view.
              </h2>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                Track weighted average buy price per NSE stock, locked vs available quantities, sector
                allocation, and overall return against your total net worth.
              </p>
              <ul className="space-y-2.5 pt-2 text-sm text-[var(--text-muted)]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-[var(--gain)] shrink-0" aria-hidden="true" />
                  Weighted average cost basis & fee-aware realized P&L
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-[var(--gain)] shrink-0" aria-hidden="true" />
                  Clear separation of available cash vs limit-locked cash
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-[var(--gain)] shrink-0" aria-hidden="true" />
                  Plain-English tooltips for every financial term
                </li>
              </ul>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="surface-card p-5 space-y-1">
                <span className="text-xs text-[var(--text-muted)]">Total Portfolio Value</span>
                <div className="text-2xl font-semibold font-mono-num">₹1,14,820.40</div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--gain)] font-mono-num">
                  +₹14,820.40 (+14.82%)
                </span>
              </div>
              <div className="surface-card p-5 space-y-1">
                <span className="text-xs text-[var(--text-muted)]">Available Buying Power</span>
                <div className="text-2xl font-semibold font-mono-num">₹38,410.00</div>
                <span className="text-xs text-[var(--text-muted)] font-mono-num">
                  Locked in open orders: ₹7,800.00
                </span>
              </div>
              <div className="sm:col-span-2 surface-card p-5 space-y-3">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span>Sample Holdings Breakdown</span>
                  <span>Allocation</span>
                </div>
                {[
                  { sym: "TCS", qty: "10 shares", val: "₹39,425.00", pnl: "+6.40%", pos: true },
                  { sym: "HDFCBANK", qty: "15 shares", val: "₹25,773.00", pnl: "+3.15%", pos: true },
                  { sym: "INFY", qty: "6 shares", val: "₹11,212.40", pnl: "-0.80%", pos: false },
                ].map((row) => (
                  <div
                    key={row.sym}
                    className="flex items-center justify-between py-2 border-t border-[var(--border)] text-sm"
                  >
                    <div>
                      <span className="font-medium">{row.sym}</span>
                      <span className="ml-2 text-xs text-[var(--text-muted)]">{row.qty}</span>
                    </div>
                    <div className="text-right">
                      <div className="font-mono-num font-medium">{row.val}</div>
                      <div
                        className={`text-xs font-mono-num ${
                          row.pos ? "text-[var(--gain)]" : "text-[var(--loss)]"
                        }`}
                      >
                        {row.pnl}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </section>

        {/* 4. Prices & Watchlist */}
        <section id="markets" className="border-t border-[var(--border)] bg-[var(--surface-subtle)]/55 py-16 sm:py-22">
          <motion.div {...revealProps} className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <span className="text-xs font-medium uppercase tracking-wider text-[var(--accent)]">
                  Markets & Watchlist
                </span>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                  Search NSE stocks, filter by sector, and inspect multi-range charts.
                </h2>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Switch effortlessly across 1D, 1W, 1M, 1Y, and All ranges with Redis-cached quotes.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { sym: "RELIANCE", sec: "Energy", price: "₹1,294.80", chg: "+1.18%", pos: true },
                { sym: "TCS", sec: "IT Services", price: "₹3,942.50", chg: "+1.42%", pos: true },
                { sym: "ICICIBANK", sec: "Banking", price: "₹1,286.10", chg: "+0.64%", pos: true },
                { sym: "NIFTY 50", sec: "Benchmark", price: "24,185.25", chg: "-0.22%", pos: false },
              ].map((item) => (
                <div key={item.sym} className="surface-card p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{item.sym}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text-muted)]">
                      {item.sec}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between pt-2">
                    <span className="font-mono-num text-lg font-semibold">{item.price}</span>
                    <span
                      className={`font-mono-num text-xs font-medium ${
                        item.pos ? "text-[var(--gain)]" : "text-[var(--loss)]"
                      }`}
                    >
                      {item.chg}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </section>

        {/* 5. Trading (Interactive order preview + explanation) */}
        <section id="trading" className="py-16 sm:py-22 max-w-6xl mx-auto px-4 sm:px-6">
          <motion.div
            {...revealProps}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
          >
            <div className="lg:col-span-6 order-2 lg:order-1 surface-card p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <span className="text-sm font-semibold">Order Ticket Preview · {demoSymbol}</span>
                <span className="text-[11px] text-[var(--text-muted)]">Sandbox Mode</span>
              </div>

              <div className="grid grid-cols-2 gap-2 p-1 rounded-[10px] bg-[var(--surface-subtle)] border border-[var(--border)]">
                {(["BUY", "SELL"] as const).map((side) => (
                  <button
                    key={side}
                    type="button"
                    onClick={() => setDemoSide(side)}
                    className={`h-9 rounded-[8px] text-xs font-semibold transition-colors cursor-pointer ${
                      demoSide === side
                        ? side === "BUY"
                          ? "bg-[var(--gain)] text-white"
                          : "bg-[var(--loss)] text-white"
                        : "text-[var(--text-muted)]"
                    }`}
                  >
                    {side}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between gap-4">
                <label htmlFor="landing-qty" className="text-xs font-medium text-[var(--text-muted)]">
                  Shares quantity
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDemoQty((q) => Math.max(1, q - 1))}
                    className="h-8 w-8 rounded-[8px] border border-[var(--border)] bg-[var(--surface-subtle)] text-sm font-medium cursor-pointer"
                  >
                    -
                  </button>
                  <input
                    id="landing-qty"
                    type="number"
                    min={1}
                    max={100}
                    value={demoQty}
                    onChange={(e) => setDemoQty(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
                    className="w-16 h-8 text-center rounded-[8px] border border-[var(--border)] bg-[var(--bg)] text-sm font-mono-num"
                  />
                  <button
                    type="button"
                    onClick={() => setDemoQty((q) => Math.min(100, q + 1))}
                    className="h-8 w-8 rounded-[8px] border border-[var(--border)] bg-[var(--surface-subtle)] text-sm font-medium cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-[10px] bg-[var(--surface-subtle)] space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Estimated order value</span>
                  <span className="font-mono-num font-medium">{formatINR(estimatedGross)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Simulated brokerage (0.05%)</span>
                  <span className="font-mono-num">{formatINR(estimatedFee)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[var(--border)] font-medium text-[var(--text)]">
                  <span>{demoSide === "BUY" ? "Total debit" : "Estimated credit"}</span>
                  <span className="font-mono-num">
                    {formatINR(demoSide === "BUY" ? estimatedGross + estimatedFee : estimatedGross - estimatedFee)}
                  </span>
                </div>
              </div>

              <Link
                to={user ? `/app/trade?symbol=${demoSymbol}` : "/register"}
                className="flex items-center justify-center gap-2 h-10 w-full rounded-[10px] bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-xs font-medium transition-colors"
              >
                {user ? `Place ${demoSide} order in workspace` : "Create account to practice trading"}
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2 space-y-4">
              <span className="text-xs font-medium uppercase tracking-wider text-[var(--accent)]">
                Trading
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                Clear previews before every fill. Hold-to-confirm when it counts.
              </h2>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                See exact order cost, 0.05% fee, and remaining buying power before submitting. Place
                Market orders for immediate execution or Limit orders that auto-trigger whenever price
                crosses your target, refunding any spare locked cash automatically.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="p-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
                  <SlidersHorizontal size={16} className="text-[var(--accent)] mb-2" aria-hidden="true" />
                  <h3 className="text-sm font-semibold">Limit price protection</h3>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Limit buys fill at market price if it dips below your target and refund spare
                    change to available cash.
                  </p>
                </div>
                <div className="p-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
                  <TrendingUp size={16} className="text-[var(--accent)] mb-2" aria-hidden="true" />
                  <h3 className="text-sm font-semibold">Hold-to-confirm guard</h3>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Press and hold for 0.6s to confirm orders—preventing accidental misclicks on mobile
                    and desktop.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* 6. Stock News */}
        <section id="news" className="border-t border-[var(--border)] bg-[var(--surface-subtle)]/55 py-16 sm:py-22">
          <motion.div {...revealProps} className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="max-w-2xl space-y-2">
              <span className="text-xs font-medium uppercase tracking-wider text-[var(--accent)]">
                Company News
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                Read company headlines right beside the stock chart.
              </h2>
              <p className="text-sm text-[var(--text-muted)]">
                Browse the market-wide feed or filter articles per NSE company before placing a trade.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                {
                  sym: "TCS",
                  source: "Market Feed",
                  headline: "Company-specific news cards paired with source links and thumbnails",
                  desc: "Inspect news inside every Stock Detail page or filter across the Markets feed.",
                },
                {
                  sym: "INFY",
                  source: "Background Sync",
                  headline: "Automated Celery workers refresh quotes and articles on schedule",
                  desc: "Trigger an on-demand sync anytime or rely on background workers in production.",
                },
                {
                  sym: "HDFCBANK",
                  source: "Context First",
                  headline: "Compare earnings sentiment alongside historical price ranges",
                  desc: "Toggle 1D, 1W, 1M, 1Y, and All timelines while reviewing recent company coverage.",
                },
              ].map((card) => (
                <div key={card.sym} className="surface-card p-6 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                      <span className="font-mono-num font-medium text-[var(--accent)]">{card.sym}</span>
                      <span>{card.source}</span>
                    </div>
                    <h3 className="text-base font-semibold leading-snug">{card.headline}</h3>
                    <p className="text-sm text-[var(--text-muted)] leading-relaxed">{card.desc}</p>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] pt-2 border-t border-[var(--border)]">
                    <Newspaper size={14} aria-hidden="true" />
                    <span>Available inside Stock Detail & News</span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </section>

        {/* 7. Trust & Event Sourcing Architecture */}
        <section id="trust" className="py-16 sm:py-22 max-w-6xl mx-auto px-4 sm:px-6">
          <motion.div {...revealProps} className="surface-card p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="text-xs font-medium uppercase tracking-wider text-[var(--accent)]">
                Trust & Engineering
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                Backed by an append-only event ledger, not mutable guesswork.
              </h2>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                Financial systems require auditability. Every deposit, order lock, limit refund, trade
                fill, and sandbox reset writes an immutable row to the events table. You can run a full
                event replay inside Settings to verify your projected balance matches every single event.
              </p>
            </div>
            <div className="lg:col-span-5 grid grid-cols-1 gap-3">
              <div className="p-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface-subtle)] flex items-start gap-3">
                <Database size={18} className="text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="text-sm font-semibold">Deterministic Wallet Replay</div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Recompute available cash from event #1 on demand and verify in-sync status.
                  </p>
                </div>
              </div>
              <div className="p-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface-subtle)] flex items-start gap-3">
                <Lock size={18} className="text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="text-sm font-semibold">Row-Locked Atomic Orders</div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    PostgreSQL row locks guard cash and holdings against double-spend race conditions.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* 8. Get Started CTA */}
        <section id="get-started" className="border-t border-[var(--border)] py-16 sm:py-20">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-5">
            <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight">
              Ready to test your market thesis risk-free?
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-muted)]">
              Create your practice account in seconds and start with ₹1,00,000 in simulated capital.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                to={user ? "/app/dashboard" : "/register"}
                className="inline-flex items-center gap-2 h-11 px-6 rounded-[12px] bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-medium transition-colors"
              >
                {user ? "Open Dashboard" : "Create Sandbox Account"}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              {!user && (
                <Link
                  to="/login"
                  className="inline-flex items-center h-11 px-5 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-sm font-medium"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] bg-[var(--surface)] py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-2">
            <BrandLogo className="h-5 w-5" />
            <span className="font-medium text-[var(--text)]">ArthaDesk</span>
            <span>· Educational NSE Trading Sandbox</span>
          </div>
          <p>All balances and orders are simulated practice money, not investment advice.</p>
        </div>
      </footer>
    </div>
  );
}
