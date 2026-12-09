'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, RefreshCw, Search } from 'lucide-react';
import { apiPatch, apiRequest } from '@/lib/api';
import type { EventItem, Pagination } from '@/lib/types';
import { EVENT_STATUSES, PAGE_LIMIT } from '@/lib/constants';
import { errorMessage, fmtDate, fmtMoney, fmtTime, resolveImage } from '@/lib/format';
import { useToast } from '@/components/providers';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  PageHeader,
  PaginationBar,
  Select,
  Skeleton,
  TableWrap,
  tdCls,
  thCls,
} from '@/components/ui';

export default function EventsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [items, setItems] = useState<EventItem[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [includePast, setIncludePast] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => window.clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<EventItem[]>('/admin/events', {
        query: {
          page,
          limit: PAGE_LIMIT,
          status: status || undefined,
          search: debouncedSearch || undefined,
          includePast: includePast ? 'true' : undefined,
        },
      });
      setItems(res.data);
      setPagination(res.meta?.pagination ?? null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, status, debouncedSearch, includePast]);

  useEffect(() => {
    void load();
  }, [load]);

  async function changeStatus(event: EventItem, nextStatus: string) {
    setBusyId(event.id);
    try {
      const updated = await apiPatch<EventItem>(`/admin/events/${event.id}/status`, { status: nextStatus });
      setItems((prev) => prev.map((e) => (e.id === updated.id ? { ...e, status: updated.status } : e)));
      toast('success', `“${event.title}” marked as ${nextStatus}.`);
    } catch (err) {
      toast('error', errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Events"
        subtitle="All restaurant events, including drafts and past events when enabled."
        actions={
          <Button variant="secondary" size="sm" onClick={() => void load()}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-1 gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm md:grid-cols-4">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search event title or restaurant…"
            className="w-full rounded-lg border border-stone-300 py-2 pl-10 pr-3 text-sm shadow-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/25"
          />
        </div>
        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          {EVENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
        <label className="flex items-center gap-2 text-sm font-medium text-stone-700">
          <input
            type="checkbox"
            checked={includePast}
            onChange={(e) => {
              setIncludePast(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 rounded border-stone-300 accent-teal-700"
          />
          Include past events
        </label>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState title="No events found" message="Try a different status, enable past events, or clear the search." />
      ) : (
        <>
          <TableWrap>
            <table className="w-full min-w-[880px]">
              <thead className="border-b border-stone-200 bg-stone-50">
                <tr>
                  <th className={thCls}>Event</th>
                  <th className={thCls}>Restaurant</th>
                  <th className={thCls}>Date & time</th>
                  <th className={thCls}>From</th>
                  <th className={thCls}>Tickets left</th>
                  <th className={thCls}>Status</th>
                  <th className={thCls}>Change status</th>
                  <th className={thCls}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((ev) => {
                  const img = resolveImage(ev.cover_image_url || ev.restaurant_cover_image_url);
                  return (
                    <tr key={ev.id} className="hover:bg-stone-50">
                      <td className={tdCls}>
                        <span className="flex items-center gap-3">
                          {img ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={img} alt="" className="h-11 w-14 shrink-0 rounded-lg object-cover" />
                          ) : (
                            <span className="flex h-11 w-14 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-xs font-bold text-stone-400">
                              HFS
                            </span>
                          )}
                          <span className="max-w-[220px]">
                            <Link href={`/events/${ev.id}`} className="block truncate font-semibold text-stone-900 hover:text-teal-800 hover:underline">
                              {ev.title}
                            </Link>
                            <span className="block truncate text-xs text-stone-500">{ev.slug}</span>
                          </span>
                        </span>
                      </td>
                      <td className={tdCls}>
                        {ev.restaurant_id ? (
                          <Link href={`/restaurants/${ev.restaurant_id}`} className="font-medium text-teal-800 hover:underline">
                            {ev.restaurant_name || 'View restaurant'}
                          </Link>
                        ) : (
                          ev.restaurant_name || '—'
                        )}
                        <span className="block text-xs text-stone-500">
                          {[ev.restaurant_city, ev.restaurant_country].filter(Boolean).join(', ')}
                        </span>
                      </td>
                      <td className={tdCls}>
                        {fmtDate(ev.event_date)} · {fmtTime(ev.start_time)}
                        {ev.end_time ? <span className="block text-xs text-stone-500">ends {fmtTime(ev.end_time)}</span> : null}
                      </td>
                      <td className={tdCls}>{fmtMoney(ev.min_price)}</td>
                      <td className={tdCls}>{ev.tickets_remaining ?? 0}</td>
                      <td className={tdCls}>
                        <Badge value={ev.status} />
                      </td>
                      <td className={tdCls}>
                        <select
                          value={ev.status}
                          disabled={busyId === ev.id}
                          onChange={(e) => void changeStatus(ev, e.target.value)}
                          className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs font-medium shadow-sm outline-none focus:border-teal-500 disabled:opacity-60"
                          aria-label={`Change status of ${ev.title}`}
                        >
                          {EVENT_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className={tdCls}>
                        <button
                          type="button"
                          onClick={() => router.push(`/events/${ev.id}`)}
                          title="View event"
                          className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
          <PaginationBar pagination={pagination} onPage={setPage} />
        </>
      )}
    </div>
  );
}
