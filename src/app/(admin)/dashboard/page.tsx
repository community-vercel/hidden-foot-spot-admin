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
import type { Analytics, Stats } from '@/lib/types';
import { Badge, Button, ErrorState, PageHeader, Skeleton, StatCard, TableWrap, cardCls, tdCls, thCls } from '@/components/ui';
import {
  ActivityChart,
  CategoryBarChart,
  ChartCard,
  DonutChart,
  ReportsTrendChart,
  RevenueChart,
} from '@/components/charts';

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsData, analyticsData] = await Promise.all([
        apiGet<Stats>('/admin/stats'),
        apiGet<Analytics>('/admin/analytics'),
      ]);
      setStats(statsData);
      setAnalytics(analyticsData);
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
        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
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

  const restaurantStatus = [
    { status: 'approved', label: 'Approved', count: stats.restaurants_approved },
    { status: 'pending', label: 'Pending review', count: stats.restaurants_pending },
    { status: 'suspended', label: 'Suspended', count: stats.restaurants_suspended },
  ];
  const reportStatus = (analytics?.reports_by_status || []).map((r) => ({ status: r.status, count: r.count }));
  const reportEntities = (analytics?.reports_by_entity || []).map((r) => ({ entity_type: r.entity_type, count: r.count }));
  const reportReasons = (analytics?.reports_by_reason || []).map((r) => ({ reason: r.reason, count: r.count }));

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

      {analytics ? (
        <>
          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
            <ChartCard
              title="Activity — last 30 days"
              subtitle="New reservations and ticket bookings per day"
              className="xl:col-span-2"
            >
              <ActivityChart data={analytics.daily} />
            </ChartCard>

            <ChartCard
              title="Reports by status"
              subtitle="Open, resolved and dismissed reports"
              action={
                <Link href="/reports" className="text-xs font-semibold text-teal-700 hover:underline">
                  View reports
                </Link>
              }
            >
              <DonutChart data={reportStatus} emptyText="No reports yet." />
            </ChartCard>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
            <ChartCard
              title="Confirmed ticket revenue — last 30 days"
              subtitle="Daily confirmed booking revenue"
              className="xl:col-span-2"
            >
              <RevenueChart data={analytics.daily} mode="daily" />
            </ChartCard>

            <ChartCard title="Reports by type" subtitle="What users report most">
              <CategoryBarChart data={reportEntities} nameKey="entity_type" emptyText="No reports yet." />
            </ChartCard>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
            <ChartCard
              title="Restaurants by status"
              subtitle={`Out of ${stats.restaurants_total} listings`}
              action={
                <Link href="/restaurants?status=pending" className="text-xs font-semibold text-teal-700 hover:underline">
                  Review pending
                </Link>
              }
            >
              <DonutChart data={restaurantStatus} />
            </ChartCard>

            <ChartCard title="Top report reasons" subtitle="Most common report reasons">
              <CategoryBarChart data={reportReasons} nameKey="reason" color="#d97706" emptyText="No reports yet." />
            </ChartCard>

            <ChartCard title="Revenue — last 6 months" subtitle="Confirmed ticket revenue by month">
              <RevenueChart data={analytics.monthly_revenue} mode="monthly" />
            </ChartCard>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
            <ChartCard title="Reports — last 30 days" subtitle="New reports per day" className="xl:col-span-2">
              <ReportsTrendChart data={analytics.daily} />
            </ChartCard>
            <ChartCard title="Reservations by status" subtitle="All time">
              <DonutChart
                data={analytics.reservations_by_status}
                labelKey="status"
                emptyText="No reservations yet."
              />
            </ChartCard>
          </div>
        </>
      ) : null}

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className={`${cardCls} p-5 xl:col-span-3`}>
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
