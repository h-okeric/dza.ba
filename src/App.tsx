import * as React from 'react';
import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom';
import { GuestOnlyRoute } from '@/components/auth/GuestOnlyRoute';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { AppShell } from '@/components/layout/AppShell';
import { ThemeProvider } from '@/components/theme-provider';
import { AuthProvider } from '@/contexts/AuthContext';
import { SavedListingsProvider } from '@/contexts/SavedListingsContext';
import { UnreadMessagesProvider } from '@/contexts/UnreadMessagesContext';

const BrowsePage = React.lazy(() =>
  import('@/pages/BrowsePage').then((module) => ({ default: module.BrowsePage })),
);
const CreateListingPage = React.lazy(() =>
  import('@/pages/CreateListingPage').then((module) => ({
    default: module.CreateListingPage,
  })),
);
const DashboardPage = React.lazy(() =>
  import('@/pages/DashboardPage').then((module) => ({
    default: module.DashboardPage,
  })),
);
const EditListingPage = React.lazy(() =>
  import('@/pages/EditListingPage').then((module) => ({
    default: module.EditListingPage,
  })),
);
const ForgotPasswordPage = React.lazy(() =>
  import('@/pages/ForgotPasswordPage').then((module) => ({
    default: module.ForgotPasswordPage,
  })),
);
const HomePage = React.lazy(() =>
  import('@/pages/HomePage').then((module) => ({ default: module.HomePage })),
);
const ListingDetailPage = React.lazy(() =>
  import('@/pages/ListingDetailPage').then((module) => ({
    default: module.ListingDetailPage,
  })),
);
const LoginPage = React.lazy(() =>
  import('@/pages/LoginPage').then((module) => ({ default: module.LoginPage })),
);
const MessagesPage = React.lazy(() =>
  import('@/pages/MessagesPage').then((module) => ({
    default: module.MessagesPage,
  })),
);
const NotFoundPage = React.lazy(() =>
  import('@/pages/NotFoundPage').then((module) => ({
    default: module.NotFoundPage,
  })),
);
const OnboardingPage = React.lazy(() =>
  import('@/pages/OnboardingPage').then((module) => ({
    default: module.OnboardingPage,
  })),
);
const PublicProfilePage = React.lazy(() =>
  import('@/pages/PublicProfilePage').then((module) => ({
    default: module.PublicProfilePage,
  })),
);
const ResetPasswordPage = React.lazy(() =>
  import('@/pages/ResetPasswordPage').then((module) => ({
    default: module.ResetPasswordPage,
  })),
);
const SignupPage = React.lazy(() =>
  import('@/pages/SignupPage').then((module) => ({ default: module.SignupPage })),
);

function RouteLoadingFallback() {
  const { t } = useTranslation('common');

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4 py-12 text-foreground"
    >
      <Loader2 className="size-7 animate-spin text-primary" aria-hidden="true" />
      <p className="text-sm text-muted-foreground">{t('status.loading')}</p>
    </div>
  );
}

function SuspenseOutlet() {
  return (
    <React.Suspense fallback={<RouteLoadingFallback />}>
      <Outlet />
    </React.Suspense>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SavedListingsProvider>
          <UnreadMessagesProvider>
            <BrowserRouter>
              <Routes>
                <Route element={<AppShell />}>
                  <Route element={<SuspenseOutlet />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/browse" element={<BrowsePage />} />
                    <Route path="/listings/:id" element={<ListingDetailPage />} />
                    <Route path="/profiles/:id" element={<PublicProfilePage />} />
                    <Route
                      path="/dashboard"
                      element={
                        <ProtectedRoute>
                          <DashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/listings/:id/edit"
                      element={
                        <ProtectedRoute>
                          <EditListingPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/post"
                      element={
                        <ProtectedRoute>
                          <CreateListingPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/messages"
                      element={
                        <ProtectedRoute>
                          <MessagesPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/messages/new"
                      element={
                        <ProtectedRoute>
                          <MessagesPage isDraftRoute />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/messages/:conversationId"
                      element={
                        <ProtectedRoute>
                          <MessagesPage />
                        </ProtectedRoute>
                      }
                    />

                    <Route
                      path="/login"
                      element={
                        <GuestOnlyRoute>
                          <LoginPage />
                        </GuestOnlyRoute>
                      }
                    />
                    <Route path="/signup" element={<SignupPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/reset-password" element={<ResetPasswordPage />} />

                    <Route
                      path="/onboarding"
                      element={
                        <ProtectedRoute>
                          <OnboardingPage />
                        </ProtectedRoute>
                      }
                    />

                    <Route path="*" element={<NotFoundPage />} />
                  </Route>
                </Route>
              </Routes>
            </BrowserRouter>
          </UnreadMessagesProvider>
        </SavedListingsProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
