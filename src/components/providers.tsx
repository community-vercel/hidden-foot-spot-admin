'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import {
  AUTH_CHANGED_EVENT,
  getStoredAuth,
  setStoredAuth,
  type StoredAuth,
} from '@/lib/api';
import { useRouter } from 'next/navigation';

interface AuthContextValue {
  user: StoredAuth['user'] | null;
  tokens: StoredAuth['tokens'] | null;
  ready: boolean;
  login: (auth: StoredAuth) => void;
  logout: () => void;
  setUser: (user: StoredAuth['user']) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within Providers');
  return ctx;
}

type ToastKind = 'success' | 'error' | 'info';

interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

const ToastContext = createContext<{ toast: (kind: ToastKind, message: string) => void }>({
  toast: () => undefined,
});

export function useToast() {
  return useContext(ToastContext);
}

export function Providers({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<StoredAuth | null>(null);
  const [ready, setReady] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);
  const router = useRouter();

  useEffect(() => {
    setAuth(getStoredAuth());
    setReady(true);
    const onChange = () => setAuth(getStoredAuth());
    window.addEventListener(AUTH_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(AUTH_CHANGED_EVENT, onChange);
  }, []);

  const toast = useCallback((kind: ToastKind, message: string) => {
    toastId.current += 1;
    const id = toastId.current;
    setToasts((prev) => [...prev.slice(-4), { id, kind, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5200);
  }, []);

  const login = useCallback((next: StoredAuth) => {
    setStoredAuth(next);
    setAuth(next);
  }, []);

  const logout = useCallback(() => {
    // Caller handles the API logout call; here we just clear local state.
    setAuth(null);
    router.replace('/login');
  }, [router]);

  const setUser = useCallback((user: StoredAuth['user']) => {
    setAuth((prev) => {
      if (!prev) return prev;
      const next = { ...prev, user };
      try {
        window.localStorage.setItem('hfs_admin_auth', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const authValue = useMemo<AuthContextValue>(
    () => ({
      user: auth?.user ?? null,
      tokens: auth?.tokens ?? null,
      ready,
      login,
      logout,
      setUser,
    }),
    [auth, ready, login, logout, setUser],
  );

  const toastValue = useMemo(() => ({ toast }), [toast]);

  return (
    <AuthContext.Provider value={authValue}>
      <ToastContext.Provider value={toastValue}>
        {children}
        <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[min(92vw,380px)] flex-col gap-2">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg ${
                t.kind === 'error'
                  ? 'border-red-200 bg-red-50 text-red-800'
                  : t.kind === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-sky-200 bg-sky-50 text-sky-900'
              }`}
            >
              {t.kind === 'error' ? (
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              ) : t.kind === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              ) : (
                <Info className="mt-0.5 h-5 w-5 shrink-0" />
              )}
              <p className="flex-1 text-sm font-medium leading-snug">{t.message}</p>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                className="opacity-60 hover:opacity-100"
                aria-label="Dismiss"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </ToastContext.Provider>
    </AuthContext.Provider>
  );
}
