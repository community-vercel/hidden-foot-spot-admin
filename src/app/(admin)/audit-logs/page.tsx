'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ScrollText } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import type { AuditLog, Pagination } from '@/lib/types';
import { PAGE_LIMIT } from '@/lib/constants';
import { errorMessage, fmtDateTime, shortId, truncate } from '@/lib/format';
import { useToast } from '@/components/providers';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Modal,
  PageHeader,
  PaginationBar,
  Skeleton,
  TableWrap,
  tdCls,
  thCls,
} from '@/components/ui';

export default function AuditLogsPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<AuditLog[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AuditLog | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<AuditLog[]>('/admin/audit-logs', {
        query: { page, limit: PAGE_LIMIT },
      });
      setItems(res.data);
      setPagination(res.meta?.pagination ?? null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void load();
  }, [load]);

  function metaSummary(log: AuditLog): string {
    if (!log.metadata) return '—';
    if (typeof log.metadata === 'string') return truncate(log.metadata, 60);
    const entries = Object.entries(log.metadata as Record<string, unknown>);
    if (entries.length === 0) return '—';
    return truncate(
      entries.map(([k, v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`).join(' · '),
      80,
    );
  }

  return (
    <div>
      <PageHeader
        title="Audit logs"
        subtitle="A read-only trail of administrative actions across the platform."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              void load();
              toast('info', 'Audit log refreshed.');
            }}
          >
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState title="No audit entries yet" message="Administrative actions will appear here as moderators work." />
      ) : (
        <>
          <TableWrap>
            <table className="w-full min-w-[880px]">
              <thead className="border-b border-stone-200 bg-stone-50">
                <tr>
                  <th className={thCls}>When</th>
                  <th className={thCls}>Actor</th>
                  <th className={thCls}>Action</th>
                  <th className={thCls}>Entity</th>
                  <th className={thCls}>Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((log) => (
                  <tr
                    key={log.id}
                    className="cursor-pointer hover:bg-stone-50"
                    onClick={() => setSelected(log)}
                    title="Click to view full metadata"
                  >
                    <td className={tdCls}>{fmtDateTime(log.created_at)}</td>
                    <td className={tdCls}>
                      <span className="block font-medium text-stone-900">{log.actor_name || 'System'}</span>
                      <span className="block text-xs text-stone-500">{log.actor_email || ''}</span>
                    </td>
                    <td className={tdCls}>
                      <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs font-mono font-semibold text-stone-800">{log.action}</code>
                    </td>
                    <td className={tdCls}>
                      <Badge value={log.entity_type || '—'} />
                      <span className="mt-1 block font-mono text-xs text-stone-500">{shortId(log.entity_id)}</span>
                    </td>
                    <td className={tdCls}>
                      <span className="block max-w-[320px] truncate text-stone-600">{metaSummary(log)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
          <PaginationBar pagination={pagination} onPage={setPage} />
          <p className="mt-2 flex items-center gap-1.5 text-xs text-stone-400">
            <ScrollText className="h-3.5 w-3.5" /> Click any row to inspect the full metadata payload.
          </p>
        </>
      )}

      <Modal open={Boolean(selected)} title="Audit entry" onClose={() => setSelected(null)} wide>
        {selected ? (
          <div className="space-y-4">
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Action</dt>
                <dd className="mt-0.5 font-mono font-semibold">{selected.action}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Time</dt>
                <dd className="mt-0.5">{fmtDateTime(selected.created_at)}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Actor</dt>
                <dd className="mt-0.5">
                  {selected.actor_name || 'System'}
                  {selected.actor_email ? <span className="block text-stone-500">{selected.actor_email}</span> : null}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Entity</dt>
                <dd className="mt-0.5">
                  {selected.entity_type || '—'}
                  {selected.entity_id ? <span className="block break-all font-mono text-xs text-stone-500">{selected.entity_id}</span> : null}
                </dd>
              </div>
            </dl>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Metadata</p>
              <pre className="mt-1.5 max-h-72 overflow-auto rounded-lg bg-stone-900 p-4 text-xs leading-relaxed text-stone-100">
                {JSON.stringify(selected.metadata ?? {}, null, 2)}
              </pre>
            </div>
            <div className="flex justify-end">
              <Button variant="secondary" onClick={() => setSelected(null)}>
                Close
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
