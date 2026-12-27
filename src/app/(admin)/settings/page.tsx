'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, Loader2, RefreshCw, Save } from 'lucide-react';
import { apiGet, apiPatch, apiPost, logoutRequest } from '@/lib/api';
import type { ApiUser, Language } from '@/lib/types';
import { errorMessage, initials } from '@/lib/format';
import { useAuth, useToast } from '@/components/providers';
import {
  Button,
  ImageUpload,
  Input,
  PageHeader,
  Select,
  Skeleton,
  Textarea,
  cardCls,
} from '@/components/ui';

export default function SettingsPage() {
  const router = useRouter();
  const { user, setUser, logout } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [profile, setProfile] = useState<ApiUser | null>(null);
  const [languages, setLanguages] = useState<Language[]>([]);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('en');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [me, langs] = await Promise.all([
        apiGet<{ user: ApiUser }>('/auth/me'),
        apiGet<Language[]>('/admin/languages').catch(() => [] as Language[]),
      ]);
      setProfile(me.user);
      setFullName(me.user.full_name || '');
      setEmail(me.user.email || '');
      setPhone(me.user.phone || '');
      setAvatarUrl(me.user.avatar_url || '');
      setPreferredLanguage(me.user.preferred_language || 'en');
      setLanguages(langs.filter((l) => l.is_active));
    } catch (err) {
      setLoadError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function onSaveProfile(event: FormEvent) {
    event.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiPatch<{ user: ApiUser }>('/auth/me', {
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
        avatarUrl: avatarUrl.trim() || undefined,
        preferredLanguage,
      });
      setProfile(res.user);
      setUser(res.user);
      toast('success', 'Profile saved.');
    } catch (err) {
      toast('error', errorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  }

  async function onChangePassword(event: FormEvent) {
    event.preventDefault();
    if (newPassword.length < 8) {
      toast('error', 'New password must be at least 8 characters.');
      return;
    }
    setChangingPassword(true);
    try {
      await apiPost('/auth/change-password', { currentPassword, newPassword });
      toast('success', 'Password changed. Please sign in again — all sessions were revoked.');
      await logoutRequest().catch(() => undefined);
      logout();
      router.replace('/login');
      router.refresh();
    } catch (err) {
      toast('error', errorMessage(err));
    } finally {
      setChangingPassword(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-80" />
        <Skeleton className="h-56" />
      </div>
    );
  }

  if (loadError || !profile) {
    return (
      <div>
        <PageHeader title="Settings" subtitle="Your administrator account." />
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800">
          <p className="text-sm">{loadError || 'Could not load your profile.'}</p>
          <Button size="sm" variant="dangerOutline" className="mt-3" onClick={() => void load()}>
            <RefreshCw className="h-4 w-4" /> Retry
          </Button>
        </div>
      </div>
    );
  }

  const languageOptions = languages.length > 0 ? languages : null;

  return (
    <div>
      <PageHeader title="Settings" subtitle="Your administrator account and security." />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <form onSubmit={(e) => void onSaveProfile(e)} className={`${cardCls} p-4 sm:p-5 lg:col-span-3`}>
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-teal-700 text-lg font-bold text-white">
              {initials(profile.full_name)}
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-stone-900">Profile</h2>
              <p className="truncate text-sm capitalize text-stone-500">
                {profile.role} · {profile.status}
                {user && user.email !== profile.email ? ` · signed in as ${user.email}` : ''}
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <Input label="Full name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Email" type="email" value={email} disabled hint="Email cannot be changed here." onChange={() => undefined} />
              <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+84 …" />
            </div>
            <ImageUpload label="Avatar (optional)" value={avatarUrl} onChange={setAvatarUrl} previewClassName="h-20 w-20 rounded-full" hint="PNG, JPG or WebP." />
            {languageOptions ? (
              <Select label="Preferred language" value={preferredLanguage} onChange={(e) => setPreferredLanguage(e.target.value)}>
                {languageOptions.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name} ({l.code})
                  </option>
                ))}
              </Select>
            ) : (
              <Input label="Preferred language" value={preferredLanguage} onChange={(e) => setPreferredLanguage(e.target.value)} hint="Language code, e.g. en or vi." />
            )}
          </div>

          <div className="mt-6 flex justify-end border-t border-stone-100 pt-4">
            <Button type="submit" className="w-full sm:w-auto" loading={savingProfile}>
              {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save profile
            </Button>
          </div>
        </form>

        <div className="space-y-6 lg:col-span-2">
          <form onSubmit={(e) => void onChangePassword(e)} className={`${cardCls} p-4 sm:p-5`}>
            <h2 className="flex items-center gap-2 text-base font-semibold text-stone-900">
              <KeyRound className="h-4 w-4 text-teal-700" /> Change password
            </h2>
            <p className="mt-1 text-sm text-stone-500">
              Changing your password revokes every active session, including this one. You will be signed out immediately afterwards.
            </p>
            <div className="mt-4 space-y-4">
              <Input
                label="Current password"
                type="password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
              <Input
                label="New password"
                type="password"
                required
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                hint="8–72 characters."
              />
            </div>
            <div className="mt-5 flex justify-end border-t border-stone-100 pt-4">
              <Button type="submit" variant="danger" className="w-full sm:w-auto" loading={changingPassword}>
                Change password &amp; sign out
              </Button>
            </div>
          </form>

          <div className={`${cardCls} p-4 sm:p-5`}>
            <h3 className="text-sm font-semibold text-stone-900">Session</h3>
            <p className="mt-1 text-sm leading-relaxed text-stone-600">
              Access tokens refresh automatically while you work. If a refresh fails you will be returned to sign-in.
            </p>
            <div className="mt-3">
              <Textarea label="Diagnostics (read-only)" rows={3} value={`Signed in as: ${profile.email}\nRole: ${profile.role}\nStatus: ${profile.status}`} readOnly disabled />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
