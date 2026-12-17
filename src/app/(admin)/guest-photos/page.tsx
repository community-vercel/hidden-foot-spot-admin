'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, RefreshCw, X } from 'lucide-react';
import { apiGet, apiPatch } from '@/lib/api';
import type { ModerationPhoto } from '@/lib/types';
import { resolveImage } from '@/lib/format';
import { useToast } from '@/components/providers';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  PageHeader,
  Select,
  Skeleton,
} from '@/components/ui';

export default function GuestPhotosPage() {
  const { toast } = useToast();
  const [status, setStatus] = useState('pending');
  const [photos, setPhotos] = useState<ModerationPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet<ModerationPhoto[]>('/admin/photos', {
        status: status || undefined,
        source: 'guest',
        page: 1,
        limit: 50,
      });
      setPhotos(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load guest photos.');
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  async function moderate(photo: ModerationPhoto, nextStatus: 'approved' | 'rejected') {
    setBusyId(photo.id);
    try {
      await apiPatch(`/admin/photos/${photo.id}/moderate`, { status: nextStatus });
      toast('success', nextStatus === 'approved' ? 'Photo approved and published.' : 'Photo rejected.');
      await load();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not moderate photo.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Guest photos"
        subtitle="Review guest-submitted photos. Pending photos are not published until you approve them."
        actions={
          <>
            <Select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="">All statuses</option>
            </Select>
            <Button variant="secondary" onClick={() => void load()}>
              <RefreshCw className="h-4 w-4" /> Refresh
            </Button>
          </>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : photos.length === 0 ? (
        <EmptyState title="No guest photos here" message="New guest submissions will appear in this queue." />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((photo) => {
            const src = resolveImage(photo.url);
            const busy = busyId === photo.id;
            return (
              <div key={photo.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
                {src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={src} alt={photo.caption || ''} className="h-44 w-full object-cover" />
                ) : (
                  <div className="flex h-44 items-center justify-center bg-stone-100 text-sm text-stone-400">
                    No image
                  </div>
                )}
                <div className="space-y-2 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-stone-900">
                      {photo.restaurant_name || 'Restaurant'}
                    </span>
                    <Badge value={photo.moderation_status} />
                  </div>
                  {photo.caption ? <p className="text-xs text-stone-500">{photo.caption}</p> : null}
                  <p className="text-xs text-stone-500">
                    Submitted by {photo.submitted_by_name || photo.submitted_by_email || 'Guest'}
                  </p>
                  {photo.moderation_note ? (
                    <p className="text-xs text-stone-600">Note: {photo.moderation_note}</p>
                  ) : null}
                  {photo.moderation_status !== 'approved' ? (
                    <div className="flex gap-2 pt-2">
                      <Button size="sm" loading={busy} onClick={() => void moderate(photo, 'approved')}>
                        <Check className="h-4 w-4" /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="dangerOutline"
                        loading={busy}
                        onClick={() => void moderate(photo, 'rejected')}
                      >
                        <X className="h-4 w-4" /> Reject
                      </Button>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
