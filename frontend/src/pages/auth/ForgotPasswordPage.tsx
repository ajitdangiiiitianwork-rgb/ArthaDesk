import { Check, Copy, Eye, EyeOff } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getApiErrorMessage } from "../../api/client";
import { authApi } from "../../api/endpoints";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { Button } from "../../components/ui/Button";

export function ForgotPasswordPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [devToken, setDevToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleRequestToken(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!email.trim() || !email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.forgotPassword(email.trim());
      setInfoMessage(res.message);
      if (res.dev_reset_token) {
        setDevToken(res.dev_reset_token);
        setToken(res.dev_reset_token);
      }
      setStep("reset");
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to process password reset request."));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetPassword(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!token.trim()) {
      setError("Enter the reset token.");
      return;
    }
    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      await authApi.resetPassword(token.trim(), newPassword);
      setStep("done");
    } catch (err) {
      setError(getApiErrorMessage(err, "Invalid or expired reset token."));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyToken() {
    if (!devToken) return;
    try {
      await navigator.clipboard.writeText(devToken);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts; field is already pre-filled.
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Request a single-use recovery token to regain access to your sandbox portfolio."
      asideTitle="Tokenized recovery, no wallet loss"
      asideDescription="Resetting your password updates only your authentication credentials. Your sandbox holdings, open limit orders, and event-sourced ledger remain untouched."
      asideBullets={[
        { label: "Token Validity", value: "30 minutes" },
        { label: "Token Use", value: "Single-use" },
        { label: "Ledger State", value: "Preserved" },
        { label: "Delivery", value: "Dev token / Email" },
      ]}
    >
      {step === "request" && (
        <form onSubmit={handleRequestToken} noValidate className="space-y-4">
          <div>
            <label htmlFor="fp-email" className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
              Registered email address
            </label>
            <input
              id="fp-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-10 px-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-[10px] bg-[var(--loss-soft)] text-[var(--loss)] text-xs font-medium">
              {error}
            </div>
          )}

          <Button type="submit" size="lg" loading={submitting} className="w-full">
            {submitting ? "Generating token..." : "Request reset token"}
          </Button>

          <p className="text-xs text-center text-[var(--text-muted)] pt-2">
            Remembered your password?{" "}
            <Link to="/login" className="text-[var(--accent)] font-medium hover:underline">
              Back to sign in
            </Link>
          </p>
        </form>
      )}

      {step === "reset" && (
        <form onSubmit={handleResetPassword} noValidate className="space-y-4">
          {infoMessage && (
            <div className="p-3 rounded-[10px] bg-[var(--surface-subtle)] border border-[var(--border)] text-xs text-[var(--text-muted)]">
              {infoMessage}
            </div>
          )}

          {devToken && (
            <div className="p-3 rounded-[10px] border border-[var(--accent)] bg-[var(--accent-soft)] space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-[var(--accent)]">
                <span>Local development reset token (auto-filled)</span>
                <button
                  type="button"
                  onClick={handleCopyToken}
                  className="inline-flex items-center gap-1 hover:underline cursor-pointer"
                >
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <p className="font-mono-num text-[11px] break-all text-[var(--text)]">{devToken}</p>
            </div>
          )}

          <div>
            <label htmlFor="fp-token" className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
              Reset token
            </label>
            <input
              id="fp-token"
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste your reset token"
              className="w-full h-10 px-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] text-sm font-mono-num text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div>
            <label htmlFor="fp-new-password" className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
              New password
            </label>
            <div className="relative">
              <input
                id="fp-new-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full h-10 pl-3 pr-10 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-[10px] bg-[var(--loss-soft)] text-[var(--loss)] text-xs font-medium">
              {error}
            </div>
          )}

          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={() => setStep("request")}>
              Back
            </Button>
            <Button type="submit" loading={submitting} className="flex-1">
              {submitting ? "Updating..." : "Set new password"}
            </Button>
          </div>
        </form>
      )}

      {step === "done" && (
        <div className="space-y-4 text-center py-2">
          <div className="mx-auto h-10 w-10 rounded-full bg-[var(--gain-soft)] text-[var(--gain)] flex items-center justify-center">
            <Check size={18} />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold">Password updated</h2>
            <p className="text-xs text-[var(--text-muted)]">
              You can now sign in with your new password.
            </p>
          </div>
          <Button className="w-full" onClick={() => navigate("/login")}>
            Continue to sign in
          </Button>
        </div>
      )}
    </AuthLayout>
  );
}
