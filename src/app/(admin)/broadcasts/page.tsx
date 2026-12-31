'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Megaphone, Pencil, Plus, RefreshCw, Send, Trash2 } from 'lucide-react';
import { apiDelete, apiPatch, apiPost, apiRequest } from '@/lib/api';
import type { BroadcastCampaign, Pagination } from '@/lib/types';
import { PAGE_LIMIT } from '@/lib/constants';
import { errorMessage, fmtDateTime, resolveImage, truncate } from '@/lib/format';
import { useToast } from '@/components/providers';
import {
  Badge,
  Button,
  ConfirmModal,
  EmptyState,
  ErrorState,
  ImageUpload,
  Input,
  Modal,
  PageHeader,
  PaginationBar,
  Select,
  Skeleton,
  TableWrap,
  Textarea,
  tdCls,
  thCls,
} from '@/components/ui';

interface CampaignForm {
  title: string;
  body: string;
  imageUrl: string;
  audience: 'all' | 'customer' | 'owner';
}

const EMPTY: CampaignForm = { title: '', body: '', imageUrl: '', audience: 'all' };

const AUDIENCE_LABEL: Record<BroadcastCampaign['audience'], string> = {
  all: 'All app users',
  customer: 'Customers only',
  owner: 'Restaurant owners only',
};

export default function BroadcastsPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<BroadcastCampaign[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<BroadcastCampaign | null>(null);
  const [form, setForm] = useState<CampaignForm>(EMPTY);
  const [saving, setSaving] = useState(false);

  const [sendTarget, setSendTarget] = useState<BroadcastCampaign | null>(null);
  const [sending, setSending] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BroadcastCampaign | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<BroadcastCampaign[]>('/admin/broadcasts', {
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

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setFormOpen(true);
  }

  function openEdit(campaign: BroadcastCampaign) {
    setEditing(campaign);
    setForm({
      title: campaign.title,
      body: campaign.body,
      imageUrl: campaign.image_url || '',
      audience: campaign.audience,
    });
    setFormOpen(true);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        body: form.body.trim(),
        imageUrl: form.imageUrl || null,
        audience: form.audience,
      };
      if (editing) {
        await apiPatch<BroadcastCampaign>(`/admin/broadcasts/${editing.id}`, payload);
        toast('success', 'Campaign updated.');
      } else {
        await apiPost<BroadcastCampaign>('/admin/broadcasts', payload);
        toast('success', 'Campaign saved as draft.');
      }
      setFormOpen(false);
      void load();
    } catch (err) {
      toast('error', errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function onSend() {
    if (!sendTarget) return;
    setSending(true);
    try {
      // The server returns a message with the number of devices reached.
      const res = await apiRequest<BroadcastCampaign>(`/admin/broadcasts/${sendTarget.id}/send`, {
        method: 'POST',
      });
      toast('success', res.message || 'Broadcast sent.');
      setSendTarget(null);
      void load();
    } catch (err) {
      toast('error', errorMessage(err));
      setSendTarget(null);
    } finally {
      setSending(false);
    }
  }

  async function onDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiDelete(`/admin/broadcasts/${deleteTarget.id}`);
      toast('success', 'Campaign deleted.');
      setDeleteTarget(null);
      void load();
    } catch (err) {
      toast('error', errorMessage(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Broadcasts"
        subtitle="Write a campaign for a deal or message. Click Broadcast to send it as a push notification to all app users."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => void load()}>
              <RefreshCw className="h-4 w-4" /> Refresh
            </Button>
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add campaign
            </Button>
          </>
        }
      />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No campaigns yet"
          message="Add a campaign with a title and message, then click Broadcast to send it to every app user."
          action={
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add campaign
            </Button>
          }
        />
      ) : (
        <>
          <TableWrap>
            <table className="w-full min-w-[900px]">
              <thead className="border-b border-stone-200 bg-stone-50">
                <tr>
                  <th className={thCls}>Campaign</th>
                  <th className={thCls}>Audience</th>
                  <th className={thCls}>Status</th>
                  <th className={thCls}>Reached</th>
                  <th className={thCls}>Created</th>
                  <th className={thCls}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((c) => {
                  const img = resolveImage(c.image_url);
                  return (
                    <tr key={c.id} className="hover:bg-stone-50">
                      <td className={tdCls}>
                        <span className="flex items-center gap-3">
                          {img ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={img} alt="" className="h-10 w-12 rounded-lg object-cover" />
                          ) : null}
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold text-stone-900">{c.title}</span>
                            <span className="mt-0.5 block max-w-[340px] truncate text-xs text-stone-500">
                              {truncate(c.body, 100)}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className={tdCls}>{AUDIENCE_LABEL[c.audience] || c.audience}</td>
                      <td className={tdCls}>
                        {c.status === 'sent' ? (
                          <Badge value="approved">Sent</Badge>
                        ) : (
                          <Badge value="draft">Draft</Badge>
                        )}
                      </td>
                      <td className={tdCls}>
                        {c.status === 'sent' ? (
                          <span className="text-xs text-stone-600">
                            {c.sent_count} sent
                            {c.failed_count > 0 ? ` · ${c.failed_count} failed` : ''}
                            {c.sent_at ? <span className="block">{fmtDateTime(c.sent_at)}</span> : null}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className={tdCls}>
                        <span className="text-xs text-stone-600">
                          {c.created_by_name || '—'}
                          <span className="block">{fmtDateTime(c.created_at)}</span>
                        </span>
                      </td>
                      <td className={tdCls}>
                        <div className="flex items-center gap-1">
                          {c.status === 'draft' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => setSendTarget(c)}
                                title="Broadcast now"
                                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                              >
                                <Send className="h-3.5 w-3.5" /> Broadcast
                              </button>
                              <button
                                type="button"
                                onClick={() => openEdit(c)}
                                title="Edit campaign"
                                className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                            </>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(c)}
                            title="Delete campaign"
                            className="rounded-lg p-2 text-stone-500 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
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

      <Modal
        open={formOpen}
        title={editing ? 'Edit campaign' : 'Add campaign'}
        onClose={() => setFormOpen(false)}
        wide
      >
        <form onSubmit={(e) => void onSubmit(e)} className="space-y-4">
          <Input
            label="Title"
            required
            maxLength={150}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Weekend deal: 20% off at selected spots"
            hint="Shown as the notification title. Maximum 150 characters."
          />
          <Textarea
            label="Message"
            required
            rows={4}
            maxLength={1000}
            value={form.body}
            onChange={(e) => setForm({ ...form, body: e.target.value })}
            placeholder="Book a table this weekend and get 20% off at participating restaurants."
          />
          <p className="-mt-2 text-xs text-stone-500">Shown as the notification text. Maximum 1000 characters.</p>
          <Select
            label="Audience"
            value={form.audience}
            onChange={(e) => setForm({ ...form, audience: e.target.value as CampaignForm['audience'] })}
          >
            <option value="all">All app users</option>
            <option value="customer">Customers only</option>
            <option value="owner">Restaurant owners only</option>
          </Select>
          <ImageUpload
            label="Image (optional)"
            value={form.imageUrl}
            onChange={(url) => setForm({ ...form, imageUrl: url })}
            previewClassName="h-28 w-44"
            hint="Shown as a large image in the notification on supported devices. PNG, JPG or WebP."
          />
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-stone-500">Preview</p>
            <div className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white">
                <Megaphone className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-stone-900">{form.title || 'Campaign title'}</p>
                <p className="mt-0.5 break-words text-xs text-stone-600">
                  {form.body || 'Campaign message'}
                </p>
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-stone-100 pt-4">
            <Button type="button" variant="secondary" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save changes' : 'Save campaign'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(sendTarget)}
        title="Broadcast this campaign?"
        message={
          sendTarget
            ? `“${sendTarget.title}” will be sent now as a push notification to ${AUDIENCE_LABEL[sendTarget.audience].toLowerCase()}. Users with the app closed also get it. You cannot undo this.`
            : ''
        }
        confirmLabel="Broadcast now"
        busy={sending}
        onCancel={() => setSendTarget(null)}
        onConfirm={() => void onSend()}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete campaign?"
        message={deleteTarget ? `The “${deleteTarget.title}” campaign will be permanently removed.` : ''}
        confirmLabel="Delete campaign"
        danger
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void onDelete()}
      />
    </div>
  );
}
