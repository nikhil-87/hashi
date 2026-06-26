import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth-provider';
import { AppShell } from '@/components/shell/app-shell';
import { LoginPage } from '@/features/auth/login-page';
import { OAuthCallbackPage } from '@/features/auth/oauth-callback-page';
import { FeedPage } from '@/features/feed/feed-page';
import { NetworkPage } from '@/features/network-explorer/network-page';
import { CompaniesPage } from '@/features/companies/companies-page';
import { ReferralsPage } from '@/features/referrals/referrals-page';
import { FindReferralsPage } from '@/features/find-referrals/find-referrals-page';
import { OutreachPage } from '@/features/outreach/outreach-page';
import { AnalyticsPage } from '@/features/analytics/analytics-page';
import { ProfilePage } from '@/features/profile/profile-page';
import { SettingsPage } from '@/features/settings/settings-page';

function FullScreenLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <img src="/hashi.svg" alt="Hashi" className="h-10 w-10 animate-pulse" />
        <p className="text-sm text-muted">Loading Hashi…</p>
      </div>
    </div>
  );
}

export function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) return <FullScreenLoader />;

  return (
    <BrowserRouter>
      <Routes>
        {/* OAuth callback works regardless of auth state. */}
        <Route path="/auth/callback" element={<OAuthCallbackPage />} />
        {!user ? (
          <>
            <Route path="/login" element={<LoginPage />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </>
        ) : (
          <Route element={<AppShell />}>
            <Route index element={<FeedPage />} />
            <Route path="network" element={<NetworkPage />} />
            <Route path="find-referrals" element={<FindReferralsPage />} />
            <Route path="companies" element={<CompaniesPage />} />
            <Route path="referrals" element={<ReferralsPage />} />
            <Route path="outreach" element={<OutreachPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        )}
      </Routes>
    </BrowserRouter>
  );
}
