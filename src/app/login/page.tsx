'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Lock, Mail, UtensilsCrossed } from 'lucide-react';
import { useAuth, useToast } from '@/components/providers';
import { Button, Input } from '@/components/ui';
import { loginRequest, logoutRequest } from '@/lib/api';
import { errorMessage } from '@/lib/format';

export default function LoginPage() {
  const router = useRouter();
  const { user, ready, login } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (ready && user?.role === 'admin') {
      router.replace('/dashboard');
    }
  }, [ready, user, router]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const data = await loginRequest(email.trim(), password);
      if (data.user.role !== 'admin') {
        // Best effort revoke the just-issued tokens for this browser session.
        try {
          await logoutRequest();
        } catch {
          // ignore
        }
        throw new Error('This panel is for administrators only. Please sign in with an admin account.');
      }
      login({ user: data.user, tokens: data.tokens });
      toast('success', `Welcome back, ${data.user.full_name}.`);
      router.replace('/dashboard');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-stone-100 via-white to-stone-100">
      <div className="relative hidden w-[42%] flex-col justify-between overflow-hidden bg-gradient-to-br from-stone-900 via-stone-900 to-teal-950 p-10 text-white lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-teal-500/20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl"
        />
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-600">
            <UtensilsCrossed className="h-5 w-5" />
          </div>
          <div>
            <p className="font-bold">Hidden Food Spots</p>
            <p className="text-xs text-stone-400">Admin panel</p>
          </div>
        </div>
        <div>
          <h1 className="text-4xl font-bold leading-tight">Run the whole platform from one place.</h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-stone-300">
            Approve restaurants, moderate users and reservations, manage events and tickets, and keep every
            language up to date with Cloud Translation.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-3 text-center">
            {[
              ['11', 'Languages'],
              ['4', 'Roles protected'],
              ['100%', 'API integrated'],
            ].map(([v, l]) => (
              <div key={l} className="rounded-2xl bg-white/10 px-3 py-4 ring-1 ring-white/10 backdrop-blur">
                <p className="text-xl font-bold">{v}</p>
                <p className="mt-1 text-[11px] uppercase tracking-wide text-stone-400">{l}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-stone-500">Connected to the Hidden Food Spots backend API.</p>
      </div>

      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-900 text-white">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold text-stone-900">Hidden Food Spots</p>
              <p className="text-xs text-stone-500">Admin panel</p>
            </div>
          </div>

          <div className="rounded-[28px] border border-stone-200 bg-white p-6 shadow-xl shadow-stone-900/5 sm:p-8">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 ring-1 ring-teal-100">
              <Lock className="h-5 w-5" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-stone-900">Sign in</h2>
            <p className="mt-1 text-sm text-stone-500">Use your administrator account to continue.</p>

            {error ? (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}

            <form onSubmit={(e) => void onSubmit(e)} className="mt-6 space-y-4">
              <div>
                <label htmlFor="email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-500">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@hiddenfoodspots.com"
                    className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pl-10 pr-3 text-sm shadow-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/25"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="password" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-500">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    id="password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pl-10 pr-3 text-sm shadow-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/25"
                  />
                </div>
              </div>
              <Button type="submit" loading={busy} className="h-11 w-full text-sm font-semibold">
                Sign in to dashboard
              </Button>
            </form>
          </div>
          <p className="mt-4 text-center text-xs text-stone-400">
            Access is restricted to accounts with the <span className="font-semibold">admin</span> role.
          </p>
        </div>
      </div>
    </div>
  );
}
