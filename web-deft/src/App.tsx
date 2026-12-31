import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { WorkspaceProvider } from '@/contexts/WorkspaceContext';
import { VinylPlayerProvider } from '@/audio';
import { AppShell } from '@/components/AppShell';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Skeleton } from '@/components/Skeleton';
import { UiPreferencesSync } from '@/components/UiPreferencesSync';
import { AuthPage } from '@/pages/AuthPage';
import { OverviewPage } from '@/pages/OverviewPage';

const TransactionsPage = lazy(() =>
  import('@/pages/TransactionsPage').then((m) => ({ default: m.TransactionsPage })),
);
const BudgetsPage = lazy(() =>
  import('@/pages/BudgetsPage').then((m) => ({ default: m.BudgetsPage })),
);
const AnalyticsPage = lazy(() =>
  import('@/pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })),
);
const GoalsPage = lazy(() =>
  import('@/pages/GoalsPage').then((m) => ({ default: m.GoalsPage })),
);
const NotificationsPage = lazy(() =>
  import('@/pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })),
);
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const ThemeStorePage = lazy(() =>
  import('@/pages/ThemeStorePage').then((m) => ({ default: m.ThemeStorePage })),
);
const AdminPage = lazy(() =>
  import('@/pages/AdminPage').then((m) => ({ default: m.AdminPage })),
);
const LegalPage = lazy(() =>
  import('@/pages/LegalPage').then((m) => ({ default: m.LegalPage })),
);

const PageFallback: React.FC = () => (
  <div className="space-y-4">
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Skeleton className="h-28 w-full rounded-2xl" />
      <Skeleton className="h-28 w-full rounded-2xl" />
      <Skeleton className="hidden h-28 w-full rounded-2xl lg:block" />
    </div>
    <Skeleton className="h-64 w-full rounded-2xl" />
  </div>
);

const ProtectedLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, initializing } = useAuth();

  if (initializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <div className="w-full max-w-xs space-y-3 rounded-2xl border border-hairline bg-surface p-5">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <AppShell>
      <Suspense fallback={<PageFallback />}>{children}</Suspense>
    </AppShell>
  );
};

export const App: React.FC = () => (
  <ErrorBoundary>
    <ThemeProvider>
      <ToastProvider>
        <VinylPlayerProvider>
          <AuthProvider>
            <UiPreferencesSync />
            <WorkspaceProvider>
              <BrowserRouter>
                <Routes>
                  <Route path="/login" element={<AuthPage mode="login" />} />
                  <Route path="/register" element={<AuthPage mode="register" />} />
                  <Route
                    path="/privacy"
                    element={
                      <Suspense fallback={<PageFallback />}>
                        <LegalPage docKey="privacy" />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/terms"
                    element={
                      <Suspense fallback={<PageFallback />}>
                        <LegalPage docKey="terms" />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/cookies"
                    element={
                      <Suspense fallback={<PageFallback />}>
                        <LegalPage docKey="cookies" />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/"
                    element={
                      <ProtectedLayout>
                        <OverviewPage />
                      </ProtectedLayout>
                    }
                  />
                  <Route
                    path="/transactions"
                    element={
                      <ProtectedLayout>
                        <TransactionsPage />
                      </ProtectedLayout>
                    }
                  />
                  <Route
                    path="/budgets"
                    element={
                      <ProtectedLayout>
                        <BudgetsPage />
                      </ProtectedLayout>
                    }
                  />
                  <Route
                    path="/analytics"
                    element={
                      <ProtectedLayout>
                        <AnalyticsPage />
                      </ProtectedLayout>
                    }
                  />
                  <Route
                    path="/goals"
                    element={
                      <ProtectedLayout>
                        <GoalsPage />
                      </ProtectedLayout>
                    }
                  />
                  <Route
                    path="/notifications"
                    element={
                      <ProtectedLayout>
                        <NotificationsPage />
                      </ProtectedLayout>
                    }
                  />
                  <Route
                    path="/settings"
                    element={
                      <ProtectedLayout>
                        <SettingsPage />
                      </ProtectedLayout>
                    }
                  />
                  <Route
                    path="/themes"
                    element={
                      <ProtectedLayout>
                        <ThemeStorePage />
                      </ProtectedLayout>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <ProtectedLayout>
                        <AdminPage />
                      </ProtectedLayout>
                    }
                  />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </BrowserRouter>
            </WorkspaceProvider>
          </AuthProvider>
        </VinylPlayerProvider>
      </ToastProvider>
    </ThemeProvider>
  </ErrorBoundary>
);

export default App;
