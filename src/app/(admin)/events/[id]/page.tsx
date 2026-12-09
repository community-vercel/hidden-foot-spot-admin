'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, CalendarDays, Globe, MapPin, Ticket } from 'lucide-react';
import { apiGet, apiPatch } from '@/lib/api';
import type { EventDetail } from '@/lib/types';
import { EVENT_STATUSES } from '@/lib/constants';
import { errorMessage, fmtDate, fmtDateTime, fmtMoney, fmtTime, resolveImage, truncate } from '@/lib/format';
import { useToast } from '@/components/providers';
import {
  Badge,
  Button,
  ErrorState,
  Skeleton,
  TableWrap,
  cardCls,
  tdCls,
  thCls,
} from '@/components/ui';

export default function EventDetailPage() {
  const params = useParams();
  const id = String(params.id || '');
  const { toast } = useToast();
  const [data, setData] = useState<EventDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const detail = await apiGet<EventDetail>(`/admin/events/${id}`);
      setData(detail);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) void load();
  }, [id, load]);

  async function changeStatus(nextStatus: string) {
    if (!data) return;
    setBusy(true);
    try {
      const updated = await apiPatch<EventDetail>(`/admin/events/${data.id}/status`, { status: nextStatus });
      setData((prev) => (prev ? { ...prev, status: updated.status } : prev));
      toast('success', `Event marked as ${nextStatus}.`);
    } catch (err) {
      toast('error', errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div>
        <BackLink />
        <ErrorState message={error || 'Event not found.'} onRetry={() => void load()} />
      </div>
    );
  }

  const cover = resolveImage(data.cover_image_url || data.restaurant_cover_image_url);

  return (
    <div>
      <BackLink />
      <div className={`${cardCls} overflow-hidden`}>
        <div className="relative h-52 bg-stone-200 sm:h-64">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-stone-400">No cover image</div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-5 pt-16 text-white">
            <p className="text-sm text-white/85">
              {data.restaurant_name ? (
                <Link href={`/restaurants/${data.restaurant_id}`} className="font-semibold hover:underline">
                  {data.restaurant_name}
                </Link>
              ) : null}
            </p>
            <h1 className="mt-1 text-2xl font-bold">{data.title}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/85">
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="h-4 w-4" /> {fmtDate(data.event_date)} · {fmtTime(data.start_time)}
                {data.end_time ? ` – ${fmtTime(data.end_time)}` : ''}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4" /> {[data.restaurant_city, data.restaurant_country].filter(Boolean).join(', ') || 'Location n/a'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 px-5 py-4">
          <Badge value={data.status} />
          <span className="text-sm text-stone-600">
            {data.booking_count} booking{data.booking_count === 1 ? '' : 's'} · {data.tickets_remaining ?? 0} tickets remaining · from{' '}
            {fmtMoney(data.min_price)}
          </span>
          <span className="flex-1" />
          <label className="text-sm font-medium text-stone-700" htmlFor="event-status">
            Status
          </label>
          <select
            id="event-status"
            value={data.status}
            disabled={busy}
            onChange={(e) => void changeStatus(e.target.value)}
            className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm font-medium shadow-sm outline-none focus:border-teal-500 disabled:opacity-60"
          >
            {EVENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <Link
            href={`/translations?entityType=event&entityId=${data.id}`}
            className="inline-flex items-center rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-sm hover:bg-stone-50"
          >
            <Globe className="mr-1.5 h-4 w-4" /> Translations
          </Link>
          <Link
            href="/bookings"
            className="inline-flex items-center rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
          >
            <Ticket className="mr-1.5 h-4 w-4" /> View ticket bookings
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 p-5 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <h2 className="text-base font-semibold text-stone-900">About this event</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-stone-700">
              {data.description || 'No description provided.'}
            </p>

            <h2 className="mt-8 text-base font-semibold text-stone-900">Ticket types</h2>
            {(data.ticket_types || []).length === 0 ? (
              <p className="mt-2 text-sm text-stone-500">No ticket types are configured for this event yet.</p>
            ) : (
              <div className="mt-3">
                <TableWrap>
                  <table className="w-full min-w-[560px]">
                    <thead className="border-b border-stone-200 bg-stone-50">
                      <tr>
                        <th className={thCls}>Ticket</th>
                        <th className={thCls}>Price</th>
                        <th className={thCls}>Sold</th>
                        <th className={thCls}>Remaining</th>
                        <th className={thCls}>Active</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {data.ticket_types.map((t) => (
                        <tr key={t.id}>
                          <td className={tdCls}>
                            <span className="font-medium text-stone-900">{t.name}</span>
                            {t.description ? (
                              <span className="block max-w-xs truncate text-xs text-stone-500">{truncate(t.description, 80)}</span>
                            ) : null}
                          </td>
                          <td className={tdCls}>{fmtMoney(t.price, t.currency)}</td>
                          <td className={tdCls}>{t.quantity_sold}</td>
                          <td className={tdCls}>
                            {t.quantity_remaining} <span className="text-xs text-stone-400">/ {t.quantity_total}</span>
                          </td>
                          <td className={tdCls}>{t.is_active ? <Badge value="published">Active</Badge> : <Badge value="draft">Inactive</Badge>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              </div>
            )}
          </div>

          <aside className="space-y-5">
            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
              <h3 className="text-sm font-semibold text-stone-900">Details</h3>
              <dl className="mt-3 space-y-2.5 text-sm">
                <Info label="Slug" value={data.slug} />
                <Info label="Event date" value={`${fmtDate(data.event_date)} · ${fmtTime(data.start_time)}${data.end_time ? ` – ${fmtTime(data.end_time)}` : ''}`} />
                <Info label="Price range" value={`${fmtMoney(data.min_price)} – ${fmtMoney(data.max_price)}`} />
                <Info label="Bookings" value={String(data.booking_count)} />
                <Info label="Published at" value={data.published_at ? fmtDateTime(data.published_at) : '—'} />
                <Info label="Created" value={fmtDateTime(data.created_at)} />
                <Info label="Updated" value={fmtDateTime(data.updated_at)} />
              </dl>
            </div>
            <div className="rounded-2xl border border-stone-200 p-4">
              <h3 className="text-sm font-semibold text-stone-900">Venue</h3>
              {data.restaurant_name ? (
                <p className="mt-2 text-sm">
                  <Link href={`/restaurants/${data.restaurant_id}`} className="font-semibold text-teal-800 hover:underline">
                    {data.restaurant_name}
                  </Link>
                </p>
              ) : null}
              <p className="mt-1 text-sm text-stone-600">{[data.restaurant_city, data.restaurant_country].filter(Boolean).join(', ') || '—'}</p>
              {data.restaurant_google_maps_url ? (
                <a href={data.restaurant_google_maps_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-medium text-teal-700 hover:underline">
                  Open in Google Maps
                </a>
              ) : null}
              <div className="mt-4 border-t border-stone-100 pt-3">
                <Button size="sm" variant="secondary" onClick={() => void load()}>
                  Reload event
                </Button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/events" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800 hover:underline">
      <ArrowLeft className="h-4 w-4" /> Back to events
    </Link>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</dt>
      <dd className="mt-0.5 break-words text-stone-800">{value}</dd>
    </div>
  );
}
