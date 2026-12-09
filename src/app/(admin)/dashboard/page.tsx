'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Banknote,
  CalendarCheck,
  CalendarDays,
  Flag,
  RefreshCw,
  Ticket,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { apiGet } from '@/lib/api';
import { fmtDate, fmtDateTime, fmtMoney, fmtTime } from '@/lib/format';
import type { Stats } from '@/lib/types';
import { Badge, Button, ErrorState, PageHeader, Skeleton, StatCard, TableWrap, cardCls, tdCls, thCls } from '@/components/ui';

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet<Stats>('/admin/stats');
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load dashboard statistics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div>
        <PageHeader title="Dashboard" subtitle="Platform overview" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="mt-6 h-64" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div>
        <PageHeader title="Dashboard" subtitle="Platform overview" />
        <ErrorState message={error || 'No statistics available.'} onRetry={() => void load()} />
      </div>
    );
  }

  const restaurantBars = [
    { label: 'Approved', value: stats.restaurants_approved, bar: 'bg-emerald-500' },
    { label: 'Pending review', value: stats.restaurants_pending, bar: 'bg-amber-500' },
    { label: 'Suspended', value: stats.restaurants_suspended, bar: 'bg-red-500' },
  ];
  const maxBar = Math.max(1, ...restaurantBars.map((r) => r.value));

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Live platform overview from the backend API."
        actions={
          <Button variant="secondary" size="sm" onClick={() => void load()}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Customers" value={stats.customers} icon={<Users className="h-5 w-5" />} />
        <StatCard label="Restaurant owners" value={stats.restaurant_owners} icon={<UtensilsCrossed className="h-5 w-5" />} />
        <StatCard label="Total restaurants" value={stats.restaurants_total} sub={`${stats.restaurants_pending} pending review`} icon={<UtensilsCrossed className="h-5 w-5" />} />
        <StatCard label="Confirmed ticket revenue" value={fmtMoney(stats.confirmed_ticket_revenue)} icon={<Banknote className="h-5 w-5" />} />
        <StatCard label="Reservations" value={stats.reservations_total} sub={`${stats.reservations_today} today · ${stats.reservations_pending} pending`} icon={<CalendarCheck className="h-5 w-5" />} />
        <StatCard label="Events" value={stats.events_total} sub={`${stats.events_upcoming} upcoming`} icon={<CalendarDays className="h-5 w-5" />} />
        <StatCard label="Ticket bookings" value={stats.event_bookings_total} icon={<Ticket className="h-5 w-5" />} />
        <StatCard label="Open reports" value={stats.reports_open} sub={`${stats.administrators} administrator(s)`} icon={<Flag className="h-5 w-5" />} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className={`${cardCls} p-5`}>
          <h2 className="text-sm font-semibold text-stone-900">Restaurants by status</h2>
          <p className="mt-1 text-xs text-stone-500">Out of {stats.restaurants_total} listings</p>
          <div className="mt-4 space-y-4">
            {restaurantBars.map((row) => (
              <div key={row.label}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="text-stone-600">{row.label}</span>
                  <span className="font-semibold text-stone-900">{row.value}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-stone-100">
                  <div className={`h-full rounded-full ${row.bar}`} style={{ width: `${Math.max(4, (row.value / maxBar) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 flex gap-2">
            <Link href="/restaurants?status=pending" className="text-sm font-semibold text-teal-700 hover:underline">
              Review pending restaurants →
            </Link>
          </div>
        </div>

        <div className={`${cardCls} p-5 xl:col-span-2`}>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-stone-900">Recent reservations</h2>
            <Link href="/reservations" className="text-xs font-semibold text-teal-700 hover:underline">
              View all
            </Link>
          </div>
          {stats.recent_reservations.length === 0 ? (
            <p className="py-8 text-center text-sm text-stone-500">No reservations yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-stone-100">
              {stats.recent_reservations.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <p className="text-sm font-semibold text-stone-900">{r.code} · {r.restaurant_name}</p>
                    <p className="text-xs text-stone-500">
                      {r.customer_name} · {fmtDate(r.reservation_date)} at {fmtTime(r.reservation_time)} · party of {r.party_size}
                    </p>
                  </div>
                  <Badge value={r.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-6">
        <TableWrap>
          <table className="w-full min-w-[640px]">
            <thead className="border-b border-stone-200 bg-stone-50">
              <tr>
                <th className={thCls}>Recent registrations</th>
                <th className={thCls}>Email</th>
                <th className={thCls}>Role</th>
                <th className={thCls}>Registered</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {stats.recent_registrations.length === 0 ? (
                <tr>
                  <td className={tdCls} colSpan={4}>
                    No recent registrations.
                  </td>
                </tr>
              ) : (
                stats.recent_registrations.map((u) => (
                  <tr key={u.id}>
                    <td className={tdCls}>{u.full_name}</td>
                    <td className={tdCls}>{u.email}</td>
                    <td className={tdCls}>
                      <Badge value={u.role} />
                    </td>
                    <td className={tdCls}>{fmtDateTime(u.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </TableWrap>
      </div>
    </div>
  );
}
