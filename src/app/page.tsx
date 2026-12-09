'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers';
import { Spinner } from '@/components/ui';

export default function RootPage() {
  const router = useRouter();
  const { user, ready } = useAuth();

  useEffect(() => {
    if (!ready) return;
    if (user?.role === 'admin') {
      router.replace('/dashboard');
    } else {
      router.replace('/login');
    }
  }, [ready, user, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-100">
      <div className="flex items-center gap-3 text-stone-600">
        <Spinner /> <span className="text-sm font-medium">Loading Hidden Food Spots Admin…</span>
      </div>
    </div>
  );
}
