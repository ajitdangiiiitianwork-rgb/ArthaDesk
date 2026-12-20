import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { AppShell } from "./components/shell/AppShell";
import { CardSkeleton, Skeleton } from "./components/ui/Skeleton";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";

const LandingPage = lazy(() =>
  import("./pages/LandingPage").then((m) => ({ default: m.LandingPage }))
);
const LoginPage = lazy(() =>
  import("./pages/auth/LoginPage").then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import("./pages/auth/RegisterPage").then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import("./pages/auth/ForgotPasswordPage").then((m) => ({ default: m.ForgotPasswordPage }))
);

const DashboardPage = lazy(() =>
  import("./pages/app/DashboardPage").then((m) => ({ default: m.DashboardPage }))
);
const PortfolioPage = lazy(() =>
  import("./pages/app/PortfolioPage").then((m) => ({ default: m.PortfolioPage }))
);
const MarketsPage = lazy(() =>
  import("./pages/app/MarketsPage").then((m) => ({ default: m.MarketsPage }))
);
const StockDetailPage = lazy(() =>
  import("./pages/app/StockDetailPage").then((m) => ({ default: m.StockDetailPage }))
);
const TradePage = lazy(() =>
  import("./pages/app/TradePage").then((m) => ({ default: m.TradePage }))
);
const NewsPage = lazy(() =>
  import("./pages/app/NewsPage").then((m) => ({ default: m.NewsPage }))
);
const SettingsPage = lazy(() =>
  import("./pages/app/SettingsPage").then((m) => ({ default: m.SettingsPage }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 25_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function PageLoader() {
  return (
    <div className="space-y-6 py-4">
      <Skeleton className="h-8 w-48" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    </div>
  );
}

function FullscreenLoader() {
  return (
    <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-4">
        <Skeleton className="h-7 w-36 mx-auto" />
        <CardSkeleton />
      </div>
    </div>
  );
}

function ProtectedAppLayout() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <FullscreenLoader />;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return (
    <AppShell>
      <Suspense fallback={<PageLoader />}>
        <Outlet />
      </Suspense>
    </AppShell>
  );
}

function GuestOnlyRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <FullscreenLoader />;
  if (user) return <Navigate to="/app/dashboard" replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <MotionConfig reducedMotion="user">
          <AuthProvider>
            <BrowserRouter>
              <Suspense fallback={<FullscreenLoader />}>
                <Routes>
                  <Route path="/" element={<LandingPage />} />

                  <Route
                    path="/login"
                    element={
                      <GuestOnlyRoute>
                        <LoginPage />
                      </GuestOnlyRoute>
                    }
                  />
                  <Route
                    path="/register"
                    element={
                      <GuestOnlyRoute>
                        <RegisterPage />
                      </GuestOnlyRoute>
                    }
                  />
                  <Route
                    path="/forgot-password"
                    element={
                      <GuestOnlyRoute>
                        <ForgotPasswordPage />
                      </GuestOnlyRoute>
                    }
                  />

                  <Route path="/app" element={<ProtectedAppLayout />}>
                    <Route index element={<Navigate to="/app/dashboard" replace />} />
                    <Route path="dashboard" element={<DashboardPage />} />
                    <Route path="portfolio" element={<PortfolioPage />} />
                    <Route path="markets" element={<MarketsPage />} />
                    <Route path="stocks/:symbol" element={<StockDetailPage />} />
                    <Route path="trade" element={<TradePage />} />
                    <Route path="news" element={<NewsPage />} />
                    <Route path="settings" element={<SettingsPage />} />
                  </Route>

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </AuthProvider>
        </MotionConfig>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
