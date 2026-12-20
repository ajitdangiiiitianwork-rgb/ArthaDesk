import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  BarChart3,
  Briefcase,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Newspaper,
  Repeat,
  Search,
  Settings,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { formatINR } from "../../utils/format";
import { AnimatedNumber } from "../ui/AnimatedNumber";
import { BrandLogo } from "../ui/Logo";
import { ThemeSwitcher } from "../ui/ThemeSwitcher";
import { CommandPalette } from "./CommandPalette";

const NAV_LINKS = [
  { to: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/app/portfolio", label: "Portfolio", icon: Briefcase },
  { to: "/app/markets", label: "Markets", icon: BarChart3 },
  { to: "/app/trade", label: "Trade", icon: Repeat },
  { to: "/app/news", label: "News", icon: Newspaper },
  { to: "/app/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [cmdOpen, setCmdOpen] = useState(false);
  const navigate = useNavigate();

  const availableCash = Number(user?.wallet?.available_cash ?? 0);

  return (
    <div className="min-h-screen flex bg-[var(--bg)] text-[var(--text)]">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[var(--border)] bg-[var(--surface)]">
        <div className="h-16 px-5 flex items-center justify-between border-b border-[var(--border)]">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandLogo className="h-7 w-7" />
            <span className="font-semibold text-base tracking-tight">ArthaDesk</span>
          </Link>
        </div>

        <div className="px-3 pt-4 pb-2">
          <div className="flex items-center gap-2 px-3 py-2 rounded-[10px] bg-[var(--surface-subtle)] border border-[var(--border)] text-xs text-[var(--text-muted)]">
            <ShieldCheck size={14} className="text-[var(--accent)] shrink-0" aria-hidden="true" />
            <span>Sandbox · Virtual INR</span>
          </div>
        </div>

        <nav aria-label="Main navigation" className="flex-1 px-3 py-2 space-y-1">
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                  }`
                }
              >
                <Icon size={17} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[var(--border)] text-xs text-[var(--text-muted)] space-y-1">
          <div className="flex items-center justify-between">
            <span>Quick search</span>
            <kbd className="px-1.5 py-0.5 font-mono-num rounded border border-[var(--border)]">
              Ctrl K
            </kbd>
          </div>
          <p className="text-[11px] leading-snug">
            All trades use simulated money backed by an event-sourced ledger.
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-60 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Link to="/app/dashboard" className="lg:hidden flex items-center gap-2 shrink-0">
              <BrandLogo className="h-7 w-7" />
            </Link>

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="flex items-center justify-between gap-3 w-full max-w-sm h-9 px-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--text-muted)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Search size={14} aria-hidden="true" />
                <span className="truncate">Search stocks or jump to screen...</span>
              </span>
              <kbd className="hidden sm:inline-flex px-1.5 py-0.5 text-[10px] font-mono-num rounded border border-[var(--border)]">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/app/portfolio"
              title={`Locked cash: ${formatINR(user?.wallet?.locked_cash ?? 0)}`}
              className="hidden sm:inline-flex items-center gap-2 h-9 px-3 rounded-[10px] border border-[var(--border)] bg-[var(--surface-subtle)] text-xs"
            >
              <span className="text-[var(--text-muted)]">Sandbox Cash</span>
              <AnimatedNumber
                value={availableCash}
                className="font-semibold text-[var(--text)]"
              />
            </Link>

            <ThemeSwitcher />

            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  aria-label="Account menu"
                  className="inline-flex items-center gap-2 h-9 pl-2 pr-2.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] text-xs font-medium hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                >
                  <span className="h-6 w-6 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center font-semibold">
                    {user?.full_name?.[0]?.toUpperCase() || "A"}
                  </span>
                  <span className="hidden md:inline max-w-[110px] truncate">
                    {user?.full_name || "Trader"}
                  </span>
                  <ChevronDown size={13} className="text-[var(--text-muted)]" aria-hidden="true" />
                </button>
              </DropdownMenu.Trigger>

              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={8}
                  className="z-50 min-w-[200px] rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-[var(--shadow-lg)]"
                >
                  <div className="px-2.5 py-2 border-b border-[var(--border)] mb-1">
                    <p className="text-xs font-semibold truncate">{user?.full_name}</p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">{user?.email}</p>
                  </div>
                  <DropdownMenu.Item
                    onSelect={() => navigate("/app/settings")}
                    className="flex items-center gap-2 px-2.5 py-2 text-xs rounded-[8px] cursor-pointer outline-none hover:bg-[var(--surface-subtle)] focus:bg-[var(--surface-subtle)]"
                  >
                    <UserIcon size={14} aria-hidden="true" />
                    Profile & Sandbox
                  </DropdownMenu.Item>
                  <DropdownMenu.Item
                    onSelect={() => navigate("/app/portfolio")}
                    className="flex items-center gap-2 px-2.5 py-2 text-xs rounded-[8px] cursor-pointer outline-none hover:bg-[var(--surface-subtle)] focus:bg-[var(--surface-subtle)]"
                  >
                    <Briefcase size={14} aria-hidden="true" />
                    Portfolio & Event Ledger
                  </DropdownMenu.Item>
                  <DropdownMenu.Separator className="my-1 h-px bg-[var(--border)]" />
                  <DropdownMenu.Item
                    onSelect={() => {
                      logout();
                      navigate("/login");
                    }}
                    className="flex items-center gap-2 px-2.5 py-2 text-xs rounded-[8px] text-[var(--loss)] cursor-pointer outline-none hover:bg-[var(--loss-soft)] focus:bg-[var(--loss-soft)]"
                  >
                    <LogOut size={14} aria-hidden="true" />
                    Sign out
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm flex items-center justify-around px-1"
      >
        {NAV_LINKS.slice(0, 5).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-[8px] text-[10px] font-medium ${
                  isActive ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
                }`
              }
            >
              <Icon size={18} aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} />
    </div>
  );
}
