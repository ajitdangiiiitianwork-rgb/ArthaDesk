import { Eye, EyeOff } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getApiErrorMessage } from "../../api/client";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { Button } from "../../components/ui/Button";
import { useAuth } from "../../context/AuthContext";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError("Enter your full name (at least 2 characters).");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
      });
      navigate("/app/dashboard", { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not create your sandbox account."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Create your sandbox account"
      subtitle="Start with ₹1,00,000 in virtual money—no bank link, no real capital required."
      asideTitle="How your sandbox account works"
      asideDescription="As soon as you register, ArthaDesk initializes a practice wallet with ₹1,00,000.00 virtual INR. Buy or sell NSE stocks at live prices, test limit orders, and reset anytime in Settings."
      asideBullets={[
        { label: "Initial Virtual Grant", value: "₹1,00,000.00" },
        { label: "Real Capital Risk", value: "₹0.00" },
        { label: "Sandbox Top-ups", value: "Anytime" },
        { label: "Wallet Reset", value: "1-click restore" },
      ]}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="reg-name" className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
            Full name
          </label>
          <input
            id="reg-name"
            type="text"
            autoComplete="name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ajit Dangi"
            className="w-full h-10 px-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div>
          <label htmlFor="reg-email" className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
            Email address
          </label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full h-10 px-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div>
          <label htmlFor="reg-password" className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
            Password
          </label>
          <div className="relative">
            <input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full h-10 pl-3 pr-10 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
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
          <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
            Minimum 6 characters. Practice accounts are isolated from real brokerage systems.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3 rounded-[10px] bg-[var(--loss-soft)] text-[var(--loss)] text-xs font-medium"
          >
            {error}
          </div>
        )}

        <Button type="submit" size="lg" loading={submitting} className="w-full">
          {submitting ? "Creating sandbox..." : "Open sandbox with ₹1,00,000"}
        </Button>

        <p className="text-xs text-center text-[var(--text-muted)] pt-2">
          Already have an account?{" "}
          <Link to="/login" className="text-[var(--accent)] font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
