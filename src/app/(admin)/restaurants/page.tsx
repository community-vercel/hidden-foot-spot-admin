'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { RefreshCw, Search, Star } from 'lucide-react';
import { apiGet, apiPatch, apiRequest } from '@/lib/api';
import type { Pagination, RestaurantListItem } from '@/lib/types';
import { PAGE_LIMIT, RESTAURANT_STATUSES } from '@/lib/constants';
import { fmtDate, resolveImage, truncate } from '@/lib/format';
import { useToast } from '@/components/providers';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  PageHeader,
  PaginationBar,
  RatingStars,
  Select,
  Skeleton,
  TableWrap,
  tdCls,
  thCls,
} from '@/components/ui';

function RestaurantsInner() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get('status') || '';
  const { toast } = useToast();

  const [items, setItems] = useState<RestaurantListItem[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState(RESTAURANT_STATUSES.includes(initialStatus as never) ? initialStatus : '');
  const [search, setSearch] = useState('');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<RestaurantListItem[]>('/admin/restaurants', {
        query: {
          page,
          limit: PAGE_LIMIT,
          status: status || undefined,
          search: search || undefined,
          featured: featuredOnly ? 'true' : undefined,
        },
      });
      setItems(res.data);
      setPagination(res.meta?.pagination ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load restaurants.');
    } finally {
      setLoading(false);
    }
  }, [page, status, search, featuredOnly]);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleFeatured(item: RestaurantListItem) {
    setTogglingId(item.id);
    try {
      const updated = await apiPatch<RestaurantListItem>(`/admin/restaurants/${item.id}/feature`, {
        isFeatured: !item.is_featured,
      });
      setItems((prev) => prev.map((r) => (r.id === updated.id ? { ...r, is_featured: updated.is_featured } : r)));
      toast('success', updated.is_featured ? `${item.name} is now featured.` : `${item.name} removed from featured.`);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not update featured status.');
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Restaurants"
        subtitle="Moderate every listing — approve, reject, feature or remove restaurants."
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
            placeholder="Search by name, city, cuisine or dish…"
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
          {RESTAURANT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
        <label className="flex items-center gap-2 text-sm font-medium text-stone-700">
          <input
            type="checkbox"
            checked={featuredOnly}
            onChange={(e) => {
              setFeaturedOnly(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 rounded border-stone-300 accent-teal-700"
          />
          Featured only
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
        <EmptyState title="No restaurants found" message="Try a different status filter or search term." />
      ) : (
        <>
          <TableWrap>
            <table className="w-full min-w-[860px]">
              <thead className="border-b border-stone-200 bg-stone-50">
                <tr>
                  <th className={thCls}>Restaurant</th>
                  <th className={thCls}>Owner</th>
                  <th className={thCls}>Location</th>
                  <th className={thCls}>Cuisines</th>
                  <th className={thCls}>Rating</th>
                  <th className={thCls}>Status</th>
                  <th className={thCls}>Created</th>
                  <th className={thCls}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((r) => {
                  const img = resolveImage(r.cover_image_url);
                  return (
                    <tr key={r.id} className="hover:bg-stone-50">
                      <td className={tdCls}>
                        <Link href={`/restaurants/${r.id}`} className="flex items-center gap-3">
                          {img ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={img} alt="" className="h-11 w-14 shrink-0 rounded-lg object-cover" />
                          ) : (
                            <span className="flex h-11 w-14 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-xs font-bold text-stone-400">
                              HFS
                            </span>
                          )}
                          <span className="min-w-0">
                            <span className="block max-w-[240px] truncate font-semibold text-stone-900">{r.name}</span>
                            <span className="block max-w-[240px] truncate text-xs text-stone-500">
                              {truncate(r.description, 60)}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className={tdCls}>
                        <span className="block">{r.owner_name || '—'}</span>
                        <span className="block text-xs text-stone-500">{r.owner_email || ''}</span>
                      </td>
                      <td className={tdCls}>
                        {[r.city, r.country].filter(Boolean).join(', ') || '—'}
                      </td>
                      <td className={tdCls}>
                        <span className="flex max-w-[180px] flex-wrap gap-1">
                          {(r.cuisines || []).slice(0, 3).map((c) => (
                            <span key={c.id} className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-700">
                              {c.name}
                            </span>
                          ))}
                          {(r.cuisines || []).length > 3 ? (
                            <span className="text-[11px] text-stone-500">+{(r.cuisines || []).length - 3}</span>
                          ) : null}
                        </span>
                      </td>
                      <td className={tdCls}>
                        <RatingStars rating={r.google_rating} />
                      </td>
                      <td className={tdCls}>
                        <Badge value={r.status} />
                      </td>
                      <td className={tdCls}>{fmtDate(r.created_at)}</td>
                      <td className={tdCls}>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={togglingId === r.id}
                            onClick={() => void toggleFeatured(r)}
                            title={r.is_featured ? 'Remove from featured' : 'Feature on homepage'}
                            className={`rounded-lg p-2 transition ${r.is_featured ? 'bg-amber-100 text-amber-600' : 'text-stone-400 hover:bg-stone-100 hover:text-amber-600'}`}
                          >
                            <Star className={`h-4 w-4 ${r.is_featured ? 'fill-amber-500 text-amber-500' : ''}`} />
                          </button>
                          <Link
                            href={`/restaurants/${r.id}`}
                            className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                          >
                            Review
                          </Link>
                        </div>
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

export default function RestaurantsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64" />}>
      <RestaurantsInner />
    </Suspense>
  );
}
