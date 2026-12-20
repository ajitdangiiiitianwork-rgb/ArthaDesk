import { ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { BrandLogo } from "../ui/Logo";
import { ThemeSwitcher } from "../ui/ThemeSwitcher";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  asideTitle: string;
  asideDescription: string;
  asideBullets: { label: string; value: string }[];
}

export function AuthLayout({
  title,
  subtitle,
  children,
  asideTitle,
  asideDescription,
  asideBullets,
}: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)]">
      <header className="h-16 px-5 sm:px-8 flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]">
        <Link to="/" className="flex items-center gap-2.5">
          <BrandLogo className="h-7 w-7" />
          <span className="font-semibold text-base tracking-tight">ArthaDesk</span>
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] text-xs text-[var(--text-muted)]">
            <ShieldCheck size={13} className="text-[var(--accent)]" aria-hidden="true" />
            Sandbox · Practice money
          </span>
          <ThemeSwitcher />
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 max-w-6xl w-full mx-auto px-4 sm:px-8 py-10 lg:py-16 gap-10 items-center">
        <section className="lg:col-span-6 w-full max-w-md mx-auto">
          <div className="mb-7">
            <span className="inline-flex sm:hidden items-center gap-1.5 px-2.5 py-1 mb-4 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] text-xs text-[var(--text-muted)]">
              <ShieldCheck size={13} className="text-[var(--accent)]" aria-hidden="true" />
              Sandbox · Practice money
            </span>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">{subtitle}</p>
          </div>

          <div className="surface-card p-6 sm:p-7">{children}</div>
        </section>

        <aside
          aria-label="Sandbox account details"
          className="lg:col-span-6 surface-card p-7 sm:p-9 bg-[var(--surface-subtle)] space-y-6"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text)]">
            <span className="h-2 w-2 rounded-full bg-[var(--gain)]" aria-hidden="true" />
            NSE Practice Sandbox
          </div>

          <div className="space-y-2.5">
            <h2 className="text-xl font-semibold tracking-tight">{asideTitle}</h2>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">{asideDescription}</p>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {asideBullets.map((item) => (
              <div
                key={item.label}
                className="p-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)]"
              >
                <dt className="text-xs text-[var(--text-muted)]">{item.label}</dt>
                <dd className="mt-1 text-base font-semibold font-mono-num">{item.value}</dd>
              </div>
            ))}
          </dl>

          <p className="text-xs text-[var(--text-muted)] leading-relaxed border-t border-[var(--border)] pt-4">
            Every rupee movement—starting balance, deposits, limit locks, trades, and sandbox resets—is
            recorded in an append-only ledger so your wallet can always be independently verified.
          </p>
        </aside>
      </main>
    </div>
  );
}
