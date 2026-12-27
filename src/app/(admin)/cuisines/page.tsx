'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api';
import type { Cuisine } from '@/lib/types';
import { errorMessage, fmtDate, resolveImage, truncate } from '@/lib/format';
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

interface CuisineForm {
  name: string;
  slug: string;
  description: string;
  iconUrl: string;
  sortOrder: string;
  isActive: boolean;
}

const EMPTY: CuisineForm = { name: '', slug: '', description: '', iconUrl: '', sortOrder: '0', isActive: true };

export default function CuisinesPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<Cuisine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Cuisine | null>(null);
  const [form, setForm] = useState<CuisineForm>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Cuisine | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet<Cuisine[]>('/admin/cuisines');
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

  function openEdit(c: Cuisine) {
    setEditing(c);
    setForm({
      name: c.name,
      slug: c.slug,
      description: c.description || '',
      iconUrl: c.icon_url || '',
      sortOrder: String(c.sort_order ?? 0),
      isActive: Boolean(c.is_active),
    });
    setFormOpen(true);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const updated = await apiPatch<Cuisine>(`/admin/cuisines/${editing.id}`, {
          name: form.name.trim(),
          slug: form.slug.trim() || undefined,
          description: form.description || null,
          iconUrl: form.iconUrl || null,
          sortOrder: Number(form.sortOrder || 0),
          isActive: form.isActive,
        });
        setItems((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        toast('success', 'Cuisine updated.');
      } else {
        const created = await apiPost<Cuisine>('/admin/cuisines', {
          name: form.name.trim(),
          slug: form.slug.trim() || undefined,
          description: form.description || undefined,
          iconUrl: form.iconUrl || undefined,
          sortOrder: Number(form.sortOrder || 0),
          isActive: form.isActive,
        });
        setItems((prev) => [...prev, created].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name)));
        toast('success', 'Cuisine created.');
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
      await apiDelete(`/admin/cuisines/${deleteTarget.id}`);
      setItems((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      toast('success', 'Cuisine deleted.');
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
        title="Cuisines"
        subtitle="The cuisine catalogue used for restaurant tags and customer filters. Linked cuisines can be deactivated but not deleted."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => void load()}>
              <RefreshCw className="h-4 w-4" /> Refresh
            </Button>
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add cuisine
            </Button>
          </>
        }
      />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No cuisines yet"
          message="Create your first cuisine so restaurant owners can tag their listings."
          action={
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add cuisine
            </Button>
          }
        />
      ) : (
        <TableWrap>
          <table className="w-full min-w-[760px]">
            <thead className="border-b border-stone-200 bg-stone-50">
              <tr>
                <th className={thCls}>Cuisine</th>
                <th className={thCls}>Slug</th>
                <th className={thCls}>Description</th>
                <th className={thCls}>Sort</th>
                <th className={thCls}>Status</th>
                <th className={thCls}>Created</th>
                <th className={thCls}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {items.map((c) => {
                const icon = resolveImage(c.icon_url);
                return (
                  <tr key={c.id} className="hover:bg-stone-50">
                    <td className={tdCls}>
                      <span className="flex items-center gap-3">
                        {icon ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={icon} alt="" className="h-9 w-9 rounded-lg object-cover" />
                        ) : (
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-xs font-bold text-teal-800">
                            {c.name.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                        <span className="font-semibold text-stone-900">{c.name}</span>
                      </span>
                    </td>
                    <td className={tdCls}>
                      <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs font-mono">{c.slug}</code>
                    </td>
                    <td className={tdCls}>
                      <span className="block max-w-[260px] truncate text-stone-600">{truncate(c.description, 70)}</span>
                    </td>
                    <td className={tdCls}>{c.sort_order}</td>
                    <td className={tdCls}>{c.is_active ? <Badge value="approved">Active</Badge> : <Badge value="draft">Inactive</Badge>}</td>
                    <td className={tdCls}>{fmtDate(c.created_at)}</td>
                    <td className={tdCls}>
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => openEdit(c)} title="Edit cuisine" className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-900">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => setDeleteTarget(c)} title="Delete cuisine" className="rounded-lg p-2 text-stone-500 hover:bg-red-50 hover:text-red-600">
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

      <Modal open={formOpen} title={editing ? 'Edit cuisine' : 'Add cuisine'} onClose={() => setFormOpen(false)}>
        <form onSubmit={(e) => void onSubmit(e)} className="space-y-4">
          <Input label="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Vietnamese" />
          <Input
            label="Slug (optional — auto-generated from name)"
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
            placeholder="vietnamese"
            hint="Lowercase letters, numbers and hyphens only."
          />
          <Textarea label="Description" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <ImageUpload label="Icon (optional)" value={form.iconUrl} onChange={(url) => setForm({ ...form, iconUrl: url })} previewClassName="h-24 w-24" hint="PNG, JPG or WebP." />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Sort order" type="number" min={0} value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
            <label className="flex items-end gap-2 pb-2 text-sm font-medium text-stone-700">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="h-4 w-4 rounded border-stone-300 accent-teal-700"
              />
              Active
            </label>
          </div>
          <div className="flex justify-end gap-2 border-t border-stone-100 pt-4">
            <Button type="button" variant="secondary" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save changes' : 'Create cuisine'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete cuisine?"
        message={deleteTarget ? `“${deleteTarget.name}” will be permanently removed. If restaurants still use this cuisine, deletion will be blocked — deactivate it instead.` : ''}
        confirmLabel="Delete cuisine"
        danger
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void onDelete()}
      />
    </div>
  );
}
