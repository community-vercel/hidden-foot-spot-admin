'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api';
import type { ContentBlock } from '@/lib/types';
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
  Skeleton,
  TableWrap,
  Textarea,
  tdCls,
  thCls,
} from '@/components/ui';

interface ContentForm {
  key: string;
  title: string;
  content: string;
  imageUrl: string;
  isActive: boolean;
}

const EMPTY: ContentForm = { key: '', title: '', content: '', imageUrl: '', isActive: true };

export default function ContentPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<ContentBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ContentBlock | null>(null);
  const [form, setForm] = useState<ContentForm>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ContentBlock | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet<ContentBlock[]>('/admin/content');
      setItems(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setFormOpen(true);
  }

  function openEdit(block: ContentBlock) {
    setEditing(block);
    setForm({
      key: block.key,
      title: block.title || '',
      content: block.content || '',
      imageUrl: block.image_url || '',
      isActive: Boolean(block.is_active),
    });
    setFormOpen(true);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const updated = await apiPatch<ContentBlock>(`/admin/content/${editing.id}`, {
          key: form.key.trim(),
          title: form.title || null,
          content: form.content || null,
          imageUrl: form.imageUrl || null,
          isActive: form.isActive,
        });
        setItems((prev) => prev.map((b) => (b.id === updated.id ? { ...b, ...updated } : b)));
        toast('success', 'Content block updated.');
      } else {
        const created = await apiPost<ContentBlock>('/admin/content', {
          key: form.key.trim(),
          title: form.title || undefined,
          content: form.content || undefined,
          imageUrl: form.imageUrl || undefined,
          isActive: form.isActive,
        });
        setItems((prev) => [...prev.filter((b) => b.key !== created.key), created].sort((a, b) => a.key.localeCompare(b.key)));
        toast('success', 'Content block saved.');
      }
      setFormOpen(false);
      void load();
    } catch (err) {
      toast('error', errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiDelete(`/admin/content/${deleteTarget.id}`);
      setItems((prev) => prev.filter((b) => b.id !== deleteTarget.id));
      toast('success', 'Content block deleted.');
      setDeleteTarget(null);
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
        title="Content blocks"
        subtitle="Homepage and platform copy served by GET /content/home. Keys are unique — saving an existing key updates it."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => void load()}>
              <RefreshCw className="h-4 w-4" /> Refresh
            </Button>
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add block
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
          title="No content blocks yet"
          message="Create blocks such as hero_title or about that the customer site renders on the homepage."
          action={
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add block
            </Button>
          }
        />
      ) : (
        <TableWrap>
          <table className="w-full min-w-[820px]">
            <thead className="border-b border-stone-200 bg-stone-50">
              <tr>
                <th className={thCls}>Block</th>
                <th className={thCls}>Content preview</th>
                <th className={thCls}>Status</th>
                <th className={thCls}>Updated by</th>
                <th className={thCls}>Updated</th>
                <th className={thCls}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {items.map((b) => {
                const img = resolveImage(b.image_url);
                return (
                  <tr key={b.id} className="hover:bg-stone-50">
                    <td className={tdCls}>
                      <span className="flex items-center gap-3">
                        {img ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={img} alt="" className="h-10 w-12 rounded-lg object-cover" />
                        ) : null}
                        <span>
                          <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs font-mono font-semibold">{b.key}</code>
                          {b.title ? <span className="mt-1 block text-sm font-medium text-stone-900">{b.title}</span> : null}
                        </span>
                      </span>
                    </td>
                    <td className={tdCls}>
                      <span className="block max-w-[340px] truncate text-stone-600">{truncate(b.content, 110)}</span>
                    </td>
                    <td className={tdCls}>{b.is_active ? <Badge value="approved">Active</Badge> : <Badge value="draft">Inactive</Badge>}</td>
                    <td className={tdCls}>{b.updated_by_name || '—'}</td>
                    <td className={tdCls}>{fmtDateTime(b.updated_at)}</td>
                    <td className={tdCls}>
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => openEdit(b)} title="Edit block" className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-900">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => setDeleteTarget(b)} title="Delete block" className="rounded-lg p-2 text-stone-500 hover:bg-red-50 hover:text-red-600">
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
      )}

      <Modal open={formOpen} title={editing ? 'Edit content block' : 'Add content block'} onClose={() => setFormOpen(false)} wide>
        <form onSubmit={(e) => void onSubmit(e)} className="space-y-4">
          <Input
            label="Key"
            required
            value={form.key}
            onChange={(e) => setForm({ ...form, key: e.target.value })}
            placeholder="hero_title"
            hint="Lowercase letters, numbers and underscores (2–100 chars). Saving an existing key updates that block."
            disabled={Boolean(editing)}
          />
          <Input label="Title (optional)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <Textarea label="Content" rows={6} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="The copy shown on the website…" />
          <ImageUpload label="Image (optional)" value={form.imageUrl} onChange={(url) => setForm({ ...form, imageUrl: url })} previewClassName="h-28 w-44" hint="PNG, JPG or WebP." />
          <label className="flex items-center gap-2 text-sm font-medium text-stone-700">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="h-4 w-4 rounded border-stone-300 accent-teal-700"
            />
            Active (visible on the site)
          </label>
          <div className="flex justify-end gap-2 border-t border-stone-100 pt-4">
            <Button type="button" variant="secondary" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save changes' : 'Save block'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete content block?"
        message={deleteTarget ? `The “${deleteTarget.key}” block will be permanently removed from the platform content.` : ''}
        confirmLabel="Delete block"
        danger
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void onDelete()}
      />
    </div>
  );
}
