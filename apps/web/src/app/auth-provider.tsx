import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { User } from '@hashi/shared-types';
import { api, tokenStore } from '@/lib/api';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  /** Single sign-in: real LinkedIn OAuth when configured, else simulated. */
  signInWithLinkedIn: () => Promise<void>;
  /** Apply tokens captured from the OAuth callback URL fragment. */
  applyTokens: (access: string, refresh: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface SignInResponse {
  mode: 'oauth' | 'session';
  url?: string;
  accessToken?: string;
  refreshToken?: string;
  user?: User;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tokenStore.access) {
      setLoading(false);
      return;
    }
    api
      .get<User>('/auth/me')
      .then(setUser)
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  async function signInWithLinkedIn() {
    const res = await api.post<SignInResponse>('/identity/linkedin/signin');
    if (res.mode === 'oauth' && res.url) {
      // Redirect to the real LinkedIn consent screen.
      window.location.href = res.url;
      return;
    }
    if (res.accessToken && res.refreshToken && res.user) {
      tokenStore.set(res.accessToken, res.refreshToken);
      setUser(res.user);
    }
  }

  async function applyTokens(access: string, refresh: string) {
    tokenStore.set(access, refresh);
    const me = await api.get<User>('/auth/me');
    setUser(me);
  }

  function logout() {
    tokenStore.clear();
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, signInWithLinkedIn, applyTokens, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
