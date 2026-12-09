'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers';
import { Shell } from '@/components/shell';
import { Spinner } from '@/components/ui';

export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { user, ready } = useAuth();

  useEffect(() => {
    if (!ready) return;
    if (!user || user.role !== 'admin') {
      router.replace('/login');
    }
  }, [ready, user, router]);

  if (!ready || !user || user.role !== 'admin') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-100">
        <div className="flex items-center gap-3 text-stone-600">
          <Spinner /> <span className="text-sm font-medium">Checking your session…</span>
        </div>
      </div>
    );
  }

  return <Shell>{children}</Shell>;
}
