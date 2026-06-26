import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/auth-provider';

/**
 * Catches the real LinkedIn OAuth redirect. The backend appends tokens to the
 * URL fragment (#access=…&refresh=…); we apply them and enter the app.
 */
export function OAuthCallbackPage() {
  const { applyTokens } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    const frag = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const access = frag.get('access');
    const refresh = frag.get('refresh');
    if (!access || !refresh) {
      setError('Sign-in did not complete. Please try again.');
      return;
    }
    applyTokens(access, refresh)
      .then(() => navigate('/', { replace: true }))
      .catch(() => setError('Could not finish sign-in. Please try again.'));
  }, [applyTokens, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <img src="/hashi.svg" alt="Hashi" className="h-10 w-10 animate-pulse" />
        <p className="text-sm text-muted">
          {error || 'Finishing sign-in…'}
        </p>
        {error && (
          <button
            className="text-sm text-primary"
            onClick={() => navigate('/login', { replace: true })}
          >
            Back to sign in
          </button>
        )}
      </div>
    </div>
  );
}
