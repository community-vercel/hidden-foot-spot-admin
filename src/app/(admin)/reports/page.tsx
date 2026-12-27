'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Eye, RefreshCw, Search } from 'lucide-react';
import { apiGet, apiPatch, apiRequest } from '@/lib/api';
import type { Analytics, Pagination, Report } from '@/lib/types';
import { PAGE_LIMIT, REPORT_STATUSES } from '@/lib/constants';
import { errorMessage, fmtDateTime, num, shortId, truncate } from '@/lib/format';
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
  StatCard,
  TableWrap,
  Textarea,
  tdCls,
  thCls,
} from '@/components/ui';
import {
  CategoryBarChart,
  ChartCard,
  DonutChart,
  ReportsTrendChart,
} from '@/components/charts';

export default function ReportsPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<Report[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');

  const [detail, setDetail] = useState<Report | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editStatus, setEditStatus] = useState('open');
  const [editNote, setEditNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);

  const loadAnalytics = useCallback(async () => {
    try {
      setAnalytics(await apiGet<Analytics>('/admin/analytics'));
    } catch {
      // Chart data is optional; the report list still works without it.
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<Report[]>('/admin/reports', {
        query: { page, limit: PAGE_LIMIT, status: status || undefined },
      });
      setItems(res.data);
      setPagination(res.meta?.pagination ?? null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    void load();
    void loadAnalytics();
  }, [load, loadAnalytics]);

  async function openDetail(report: Report) {
    setDetail(report);
    setEditStatus(report.status);
    setEditNote(report.admin_note || '');
    setDetailOpen(true);
    setDetailLoading(true);
    try {
      const fresh = await apiGet<Report>(`/admin/reports/${report.id}`);
      setDetail(fresh);
      setEditStatus(fresh.status);
      setEditNote(fresh.admin_note || '');
    } catch (err) {
      toast('error', errorMessage(err));
    } finally {
      setDetailLoading(false);
    }
  }

  async function saveDetail() {
    if (!detail) return;
    setSaving(true);
    try {
      const updated = await apiPatch<Report>(`/admin/reports/${detail.id}`, {
        status: editStatus,
        adminNote: editNote.trim() ? editNote.trim() : undefined,
      });
      setDetail(updated);
      setItems((prev) => prev.map((r) => (r.id === updated.id ? { ...r, ...updated } : r)));
      toast('success', 'Report updated.');
      setDetailOpen(false);
    } catch (err) {
      toast('error', errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  function entityLink(report: Report) {
    if (!report.entity_id) return null;
    if (report.entity_type === 'restaurant') return `/restaurants/${report.entity_id}`;
    if (report.entity_type === 'event') return `/events/${report.entity_id}`;
    return null;
  }

  const countByStatus = (statusName: string) =>
    num(analytics?.reports_by_status.find((r) => r.status === statusName)?.count ?? 0);
  const totalReports = (analytics?.reports_by_status || []).reduce((sum, r) => sum + num(r.count), 0);
  const reportEntities = (analytics?.reports_by_entity || []).map((r) => ({
    entity_type: r.entity_type,
    count: r.count,
  }));
  const reportReasons = (analytics?.reports_by_reason || []).map((r) => ({ reason: r.reason, count: r.count }));

  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle="Issues flagged by customers. Open a report to review it and record your decision."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              void load();
              void loadAnalytics();
            }}
          >
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total reports" value={totalReports} />
        <StatCard label="Open" value={countByStatus('open')} />
        <StatCard label="Resolved" value={countByStatus('resolved')} />
        <StatCard label="Dismissed" value={countByStatus('dismissed')} />
      </div>

      {analytics ? (
        <>
          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
            <ChartCard title="Reports — last 30 days" subtitle="New reports per day" className="xl:col-span-2">
              <ReportsTrendChart data={analytics.daily} />
            </ChartCard>
            <ChartCard title="Reports by status" subtitle="Open, resolved and dismissed">
              <DonutChart data={analytics.reports_by_status} emptyText="No reports yet." />
            </ChartCard>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
            <ChartCard title="Reports by type" subtitle="What users report most">
              <CategoryBarChart data={reportEntities} nameKey="entity_type" emptyText="No reports yet." />
            </ChartCard>
            <ChartCard title="Top report reasons" subtitle="Most common report reasons">
              <CategoryBarChart data={reportReasons} nameKey="reason" color="#d97706" emptyText="No reports yet." />
            </ChartCard>
          </div>
        </>
      ) : null}

      <div className="mb-4 mt-6 max-w-xs">
        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          {REPORT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState title="No reports found" message="There are no reports with this status right now." />
      ) : (
        <>
          <TableWrap>
            <table className="w-full min-w-[820px]">
              <thead className="border-b border-stone-200 bg-stone-50">
                <tr>
                  <th className={thCls}>Reason</th>
                  <th className={thCls}>Target</th>
                  <th className={thCls}>Reported by</th>
                  <th className={thCls}>Status</th>
                  <th className={thCls}>Created</th>
                  <th className={thCls}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((r) => {
                  const link = entityLink(r);
                  return (
                    <tr key={r.id} className="hover:bg-stone-50">
                      <td className={tdCls}>
                        <span className="block max-w-[280px] truncate font-medium text-stone-900">{r.reason}</span>
                        <span className="block max-w-[280px] truncate text-xs text-stone-500">{truncate(r.description, 70)}</span>
                      </td>
                      <td className={tdCls}>
                        <Badge value={r.entity_type} />
                        <span className="mt-1 block font-mono text-xs text-stone-500">
                          {link ? (
                            <Link href={link} className="text-teal-700 hover:underline">
                              {shortId(r.entity_id)}
                            </Link>
                          ) : (
                            shortId(r.entity_id)
                          )}
                        </span>
                      </td>
                      <td className={tdCls}>
                        <span className="block">{r.reported_by_name || '—'}</span>
                        <span className="block text-xs text-stone-500">{r.reported_by_email || ''}</span>
                      </td>
                      <td className={tdCls}>
                        <Badge value={r.status} />
                      </td>
                      <td className={tdCls}>{fmtDateTime(r.created_at)}</td>
                      <td className={tdCls}>
                        <button
                          type="button"
                          onClick={() => void openDetail(r)}
                          title="Review report"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 shadow-sm hover:bg-stone-50"
                        >
                          <Eye className="h-4 w-4" /> Review
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
          <PaginationBar pagination={pagination} onPage={setPage} />
          <p className="mt-2 flex items-center gap-1.5 text-xs text-stone-400">
            <Search className="h-3.5 w-3.5" /> Tip: filter by “open” to work through the current queue.
          </p>
        </>
      )}

      <Modal open={detailOpen} title="Report details" onClose={() => setDetailOpen(false)} wide>
        {detailLoading ? (
          <Skeleton className="h-56" />
        ) : detail ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge value={detail.status} />
              <Badge value={detail.entity_type} />
              <span className="text-sm font-semibold text-stone-900">{detail.reason}</span>
            </div>
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Description</dt>
                <dd className="mt-0.5 whitespace-pre-line text-stone-700">{detail.description || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Reported by</dt>
                <dd className="mt-0.5">{detail.reported_by_name || '—'} · {detail.reported_by_email || ''}</dd>
                <dt className="mt-3 text-xs font-medium uppercase tracking-wide text-stone-500">Entity ID</dt>
                <dd className="mt-0.5 break-all font-mono text-xs">{detail.entity_id || '—'}</dd>
                <dt className="mt-3 text-xs font-medium uppercase tracking-wide text-stone-500">Created</dt>
                <dd className="mt-0.5">{fmtDateTime(detail.created_at)}</dd>
              </div>
            </dl>
            {entityLink(detail) ? (
              <Link href={entityLink(detail) as string} className="inline-block text-sm font-semibold text-teal-700 hover:underline">
                Open reported {detail.entity_type} →
              </Link>
            ) : null}
            <div className="space-y-3 border-t border-stone-100 pt-4">
              <Select label="Status" value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
                {REPORT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
              <Textarea label="Admin note" rows={3} value={editNote} onChange={(e) => setEditNote(e.target.value)} placeholder="What action was taken?" />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDetailOpen(false)} disabled={saving}>
                Close
              </Button>
              <Button loading={saving} onClick={() => void saveDetail()}>
                Save decision
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
