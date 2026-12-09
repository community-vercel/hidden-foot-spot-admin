'use client';

import { useCallback, useEffect, useState } from 'react';
import { CalendarCheck, Check, Eye, Phone, RefreshCw, Search, X } from 'lucide-react';
import { apiPatch, apiRequest } from '@/lib/api';
import type { Pagination, Reservation } from '@/lib/types';
import { PAGE_LIMIT, RESERVATION_STATUSES } from '@/lib/constants';
import { errorMessage, fmtDate, fmtDateTime, fmtTime, truncate } from '@/lib/format';
import { useToast } from '@/components/providers';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Modal,
  PageHeader,
  PaginationBar,
  Select,
  Skeleton,
  TableWrap,
  tdCls,
  thCls,
} from '@/components/ui';

type PendingAction = { reservation: Reservation; status: string; note: string } | null;

const NEXT_ACTIONS: Record<string, Array<{ status: string; label: string; danger?: boolean }>> = {
  pending: [
    { status: 'confirmed', label: 'Confirm' },
    { status: 'declined', label: 'Decline', danger: true },
    { status: 'cancelled', label: 'Cancel', danger: true },
  ],
  confirmed: [
    { status: 'completed', label: 'Complete' },
    { status: 'cancelled', label: 'Cancel', danger: true },
  ],
};

export default function ReservationsPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<Reservation[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [selected, setSelected] = useState<Reservation | null>(null);
  const [pending, setPending] = useState<PendingAction>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => window.clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<Reservation[]>('/admin/reservations', {
        query: {
          page,
          limit: PAGE_LIMIT,
          status: status || undefined,
          search: debouncedSearch || undefined,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
        },
      });
      setItems(res.data);
      setPagination(res.meta?.pagination ?? null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, status, debouncedSearch, dateFrom, dateTo]);

  useEffect(() => {
    void load();
  }, [load]);

  async function applyStatus() {
    if (!pending) return;
    setBusy(true);
    try {
      const updated = await apiPatch<Reservation>(`/admin/reservations/${pending.reservation.id}`, {
        status: pending.status,
        ownerNote: pending.note.trim() ? pending.note.trim() : undefined,
      });
      setItems((prev) => prev.map((r) => (r.id === updated.id ? { ...r, ...updated } : r)));
      if (selected?.id === updated.id) setSelected({ ...selected, ...updated });
      toast('success', `Reservation ${updated.code} marked as ${pending.status}.`);
      setPending(null);
    } catch (err) {
      toast('error', errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Reservations"
        subtitle="Every table booking on the platform. Confirm, decline or cancel from here."
        actions={
          <Button variant="secondary" size="sm" onClick={() => void load()}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-1 gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm md:grid-cols-5">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search code, restaurant, customer…"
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
          {RESERVATION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm shadow-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/25"
          aria-label="From date"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value);
            setPage(1);
          }}
          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm shadow-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/25"
          aria-label="To date"
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState title="No reservations found" message="Try different filters or a wider date range." />
      ) : (
        <>
          <TableWrap>
            <table className="w-full min-w-[920px]">
              <thead className="border-b border-stone-200 bg-stone-50">
                <tr>
                  <th className={thCls}>Booking</th>
                  <th className={thCls}>Restaurant</th>
                  <th className={thCls}>Customer</th>
                  <th className={thCls}>When</th>
                  <th className={thCls}>Party</th>
                  <th className={thCls}>Status</th>
                  <th className={thCls}>Note</th>
                  <th className={thCls}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((r) => (
                  <tr key={r.id} className="hover:bg-stone-50">
                    <td className={tdCls}>
                      <span className="font-semibold text-stone-900">{r.code}</span>
                      <span className="block text-xs text-stone-500">{fmtDateTime(r.created_at)}</span>
                    </td>
                    <td className={tdCls}>{r.restaurant_name || '—'}</td>
                    <td className={tdCls}>
                      <span className="block">{r.customer_name || '—'}</span>
                      <span className="block text-xs text-stone-500">{r.customer_email || ''}</span>
                    </td>
                    <td className={tdCls}>
                      {fmtDate(r.reservation_date)} · {fmtTime(r.reservation_time)}
                    </td>
                    <td className={tdCls}>{r.party_size}</td>
                    <td className={tdCls}>
                      <Badge value={r.status} />
                    </td>
                    <td className={tdCls}>
                      <span title={r.special_request || ''} className="block max-w-[180px] truncate text-stone-600">
                        {truncate(r.special_request, 42)}
                      </span>
                    </td>
                    <td className={tdCls}>
                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelected(r)}
                          title="View details"
                          className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {(NEXT_ACTIONS[r.status] || []).map((a) => (
                          <button
                            key={a.status}
                            type="button"
                            onClick={() => setPending({ reservation: r, status: a.status, note: r.owner_note || '' })}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                              a.danger
                                ? 'border border-red-200 bg-white text-red-700 hover:bg-red-50'
                                : 'bg-teal-700 text-white hover:bg-teal-800'
                            }`}
                          >
                            {a.danger ? <X className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                            {a.label}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
          <PaginationBar pagination={pagination} onPage={setPage} />
        </>
      )}

      <Modal open={Boolean(selected)} title={selected ? `Reservation ${selected.code}` : ''} onClose={() => setSelected(null)} wide>
        {selected ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge value={selected.status} />
              <span className="inline-flex items-center gap-1.5 text-sm text-stone-600">
                <CalendarCheck className="h-4 w-4" /> {fmtDate(selected.reservation_date)} at {fmtTime(selected.reservation_time)} · party of {selected.party_size}
              </span>
            </div>
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Restaurant</dt>
                <dd className="mt-0.5 font-medium">{selected.restaurant_name}</dd>
                <dd className="text-stone-600">
                  {[selected.restaurant_address_line, selected.restaurant_city, selected.restaurant_country].filter(Boolean).join(', ')}
                </dd>
                {selected.restaurant_phone ? (
                  <dd className="mt-0.5 flex items-center gap-1.5 text-stone-600">
                    <Phone className="h-3.5 w-3.5" /> {selected.restaurant_phone}
                  </dd>
                ) : null}
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Customer</dt>
                <dd className="mt-0.5 font-medium">{selected.customer_name}</dd>
                <dd className="text-stone-600">{selected.customer_email}</dd>
                {selected.customer_phone ? <dd className="mt-0.5 text-stone-600">{selected.customer_phone}</dd> : null}
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Special request</dt>
                <dd className="mt-0.5 text-stone-700">{selected.special_request || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Owner note</dt>
                <dd className="mt-0.5 text-stone-700">{selected.owner_note || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Created</dt>
                <dd className="mt-0.5">{fmtDateTime(selected.created_at)}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Updated</dt>
                <dd className="mt-0.5">{fmtDateTime(selected.updated_at)}</dd>
              </div>
            </dl>
            {(NEXT_ACTIONS[selected.status] || []).length > 0 ? (
              <div className="flex flex-wrap gap-2 border-t border-stone-100 pt-4">
                {(NEXT_ACTIONS[selected.status] || []).map((a) => (
                  <Button
                    key={a.status}
                    size="sm"
                    variant={a.danger ? 'dangerOutline' : 'primary'}
                    onClick={() => setPending({ reservation: selected, status: a.status, note: selected.owner_note || '' })}
                  >
                    {a.label}
                  </Button>
                ))}
              </div>
            ) : null}
            <div className="flex justify-end">
              <Button variant="secondary" onClick={() => setSelected(null)}>
                Close
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(pending)}
        title={pending ? `Mark reservation as ${pending.status}?` : ''}
        onClose={() => (busy ? null : setPending(null))}
      >
        {pending ? (
          <div className="space-y-4">
            <p className="text-sm text-stone-600">
              Booking <span className="font-semibold text-stone-900">{pending.reservation.code}</span> at{' '}
              <span className="font-semibold text-stone-900">{pending.reservation.restaurant_name}</span> will be marked{' '}
              <span className="font-semibold capitalize">{pending.status}</span>.
            </p>
            <div>
              <label htmlFor="res-note" className="mb-1.5 block text-sm font-medium text-stone-700">
                Admin note (optional)
              </label>
              <textarea
                id="res-note"
                rows={3}
                value={pending.note}
                onChange={(e) => setPending({ ...pending, note: e.target.value })}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm shadow-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/25"
                placeholder="Note visible in the reservation record…"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" disabled={busy} onClick={() => setPending(null)}>
                Cancel
              </Button>
              <Button variant={pending.status === 'confirmed' || pending.status === 'completed' ? 'primary' : 'danger'} loading={busy} onClick={() => void applyStatus()}>
                Mark as {pending.status}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
