import * as Dialog from "@radix-ui/react-dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Keyboard, Plus, RotateCcw, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { getApiErrorMessage } from "../../api/client";
import { tradingApi } from "../../api/endpoints";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { ThemeSwitcher } from "../../components/ui/ThemeSwitcher";
import { useAuth } from "../../context/AuthContext";
import { formatDateTime, formatINR } from "../../utils/format";

export function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const [depositAmt, setDepositAmt] = useState("25000");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const queryClient = useQueryClient();

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["portfolio"] }),
      queryClient.invalidateQueries({ queryKey: ["orders"] }),
      queryClient.invalidateQueries({ queryKey: ["trades"] }),
      queryClient.invalidateQueries({ queryKey: ["events"] }),
      queryClient.invalidateQueries({ queryKey: ["replay"] }),
      refreshUser(),
    ]);
  };

  const depositMutation = useMutation({
    mutationFn: (amt: string) => tradingApi.deposit(amt),
    onSuccess: async (wallet) => {
      setError(null);
      setMessage(`Deposited virtual cash. Available balance is now ${formatINR(wallet.available_cash)}.`);
      await invalidateAll();
    },
    onError: (err) => {
      setMessage(null);
      setError(getApiErrorMessage(err));
    },
  });

  const resetMutation = useMutation({
    mutationFn: tradingApi.resetSandbox,
    onSuccess: async () => {
      setError(null);
      setResetOpen(false);
      setMessage("Sandbox account reset to ₹1,00,000.00. Past history remains in your Event Store.");
      await invalidateAll();
    },
    onError: (err) => {
      setResetOpen(false);
      setError(getApiErrorMessage(err));
    },
  });

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings & Sandbox Controls</h1>
        <p className="text-sm text-[var(--text-muted)] mt-0.5">
          Manage your profile, practice funds, appearance, and keyboard shortcuts.
        </p>
      </div>

      {message && (
        <div className="flex items-center gap-2 text-xs text-[var(--gain)] bg-[var(--gain-soft)] rounded-[10px] px-4 py-3">
          <CheckCircle2 size={15} aria-hidden="true" />
          <span>{message}</span>
        </div>
      )}
      {error && (
        <div className="text-xs text-[var(--loss)] bg-[var(--loss-soft)] rounded-[10px] px-4 py-3">
          {error}
        </div>
      )}

      {/* Profile Info */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Account Details</h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--accent)] bg-[var(--accent-soft)] px-2.5 py-1 rounded-full font-medium">
            <ShieldCheck size={13} aria-hidden="true" />
            Sandbox Trader
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Full Name</p>
            <p className="font-medium mt-0.5">{user?.full_name}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">Email</p>
            <p className="font-medium mt-0.5">{user?.email}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">Member Since</p>
            <p className="font-medium mt-0.5">{formatDateTime(user?.created_at)}</p>
          </div>
        </div>
      </Card>

      {/* Sandbox Cash & Reset */}
      <Card className="p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold">Sandbox Balance & Reset</h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Practice funds are backed by real double-entry events (`CASH_DEPOSITED`, `SANDBOX_RESET`).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-[10px] bg-[var(--surface-subtle)] border border-[var(--border)] p-4">
            <p className="text-xs text-[var(--text-muted)]">Available Cash</p>
            <p className="text-xl font-mono-num font-semibold mt-1">
              {formatINR(user?.wallet?.available_cash)}
            </p>
          </div>
          <div className="rounded-[10px] bg-[var(--surface-subtle)] border border-[var(--border)] p-4">
            <p className="text-xs text-[var(--text-muted)]">Locked in Limit Orders</p>
            <p className="text-xl font-mono-num font-semibold mt-1">
              {formatINR(user?.wallet?.locked_cash)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3 pt-1">
          <div className="flex-1 min-w-[180px] max-w-xs">
            <label htmlFor="deposit-amt" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
              Add Practice Cash (₹)
            </label>
            <input
              id="deposit-amt"
              type="number"
              min="1"
              step="100"
              value={depositAmt}
              onChange={(e) => setDepositAmt(e.target.value)}
              className="w-full h-10 px-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] text-sm font-mono-num"
            />
          </div>
          <Button
            loading={depositMutation.isPending}
            onClick={() => depositMutation.mutate(depositAmt)}
          >
            <Plus size={15} aria-hidden="true" />
            Deposit Virtual Cash
          </Button>
          <Button variant="danger" onClick={() => setResetOpen(true)}>
            <RotateCcw size={15} aria-hidden="true" />
            Reset Sandbox
          </Button>
        </div>
      </Card>

      {/* Theme & Shortcuts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold">Appearance</h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Choose Light, Dark, or follow your operating system.
            </p>
          </div>
          <ThemeSwitcher showLabel />
        </Card>

        <Card className="p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Keyboard size={16} className="text-[var(--accent)]" aria-hidden="true" />
            <h2 className="text-base font-semibold">Keyboard Shortcuts</h2>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)]">Open Command Palette</span>
              <kbd className="px-2 py-0.5 font-mono-num rounded border border-[var(--border)]">
                Ctrl / Cmd + K
              </kbd>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)]">Confirm Order (Hold)</span>
              <kbd className="px-2 py-0.5 font-mono-num rounded border border-[var(--border)]">
                Hold Space / Enter
              </kbd>
            </div>
          </div>
        </Card>
      </div>

      {/* Confirmation Dialog for Reset */}
      <Dialog.Root open={resetOpen} onOpenChange={setResetOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-32px)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-lg)] space-y-4">
            <Dialog.Title className="text-base font-semibold">
              Reset sandbox account?
            </Dialog.Title>
            <Dialog.Description className="text-xs text-[var(--text-muted)] leading-relaxed">
              This cancels any open Limit orders, clears your current share holdings, sets your balance back to ₹1,00,000.00, and records a permanent <code className="font-mono-num">SANDBOX_RESET</code> event in your audit log.
            </Dialog.Description>
            <div className="flex justify-end gap-2.5 pt-2">
              <Button variant="secondary" size="sm" onClick={() => setResetOpen(false)}>
                Keep Current Portfolio
              </Button>
              <Button
                variant="danger"
                size="sm"
                loading={resetMutation.isPending}
                onClick={() => resetMutation.mutate()}
              >
                Confirm Reset
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
