import { useState } from 'react';
import { motion } from 'framer-motion';
import { Linkedin, PlayCircle } from 'lucide-react';
import { useAuth } from '@/app/auth-provider';
import { useTheme } from '@/app/theme-provider';
import { useLinkedInStatus } from '@/lib/queries';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export function LoginPage() {
  const { signInWithLinkedIn } = useAuth();
  const { theme, toggle } = useTheme();
  const { data: status, isLoading } = useLinkedInStatus();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const realOAuth = status?.oauthEnabled === true;

  async function handleSignIn() {
    setError('');
    setBusy(true);
    try {
      await signInWithLinkedIn();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <button
        onClick={toggle}
        className="absolute top-4 right-4 text-sm text-muted hover:text-foreground"
      >
        {theme === 'dark' ? 'Light' : 'Dark'} mode
      </button>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="flex flex-col items-center mb-6">
          <img src="/hashi.svg" alt="Hashi" className="h-12 w-12 mb-3" />
          <h1 className="text-2xl font-bold">Hashi</h1>
          <p className="text-sm text-muted text-center mt-1">
            Bridging Talent and Opportunity Through Network Intelligence
          </p>
        </div>

        <Card>
          <CardContent className="pt-6 space-y-4">
            {realOAuth ? (
              <>
                <p className="text-sm text-muted text-center">
                  Sign in with LinkedIn to import your profile and start
                  discovering your strongest referral paths.
                </p>
                <Button
                  className="w-full"
                  onClick={handleSignIn}
                  disabled={busy || isLoading}
                >
                  <Linkedin className="h-4 w-4" />
                  {busy ? 'Redirecting…' : 'Continue with LinkedIn'}
                </Button>
                <p className="text-xs text-muted-2 text-center">
                  We import your name, email, and photo from LinkedIn. Your
                  network is added via CSV import (LinkedIn has no connections
                  API).
                </p>
              </>
            ) : (
              <>
                <div className="rounded-lg border border-default bg-surface-2 p-3 text-xs text-muted-2">
                  Real LinkedIn sign-in isn't configured on this deployment, so
                  you'll explore Hashi with a sample profile and network.
                  Authentication is not real here.
                </div>
                <Button
                  className="w-full"
                  onClick={handleSignIn}
                  disabled={busy || isLoading}
                >
                  <PlayCircle className="h-4 w-4" />
                  {busy ? 'Loading…' : 'Explore the demo'}
                </Button>
                <p className="text-xs text-muted-2 text-center">
                  To enable real "Continue with LinkedIn", set{' '}
                  <code className="text-foreground">LINKEDIN_CLIENT_ID</code> and{' '}
                  <code className="text-foreground">LINKEDIN_CLIENT_SECRET</code>{' '}
                  (see docs/deployment/03-linkedin-login-setup.md).
                </p>
              </>
            )}
            {error && (
              <p className="text-sm text-danger text-center">{error}</p>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

