'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, RefreshCw, Star, Trash2 } from 'lucide-react';
import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from '@/lib/api';
import type { Language } from '@/lib/types';
import { errorMessage, fmtDate } from '@/lib/format';
import { useToast } from '@/components/providers';
import {
  Badge,
  Button,
  ConfirmModal,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  PageHeader,
  Skeleton,
  TableWrap,
  tdCls,
  thCls,
} from '@/components/ui';

interface LangForm {
  code: string;
  name: string;
  nativeName: string;
  sortOrder: string;
  isActive: boolean;
  countries: string;
}

const EMPTY: LangForm = {
  code: '',
  name: '',
  nativeName: '',
  sortOrder: '0',
  isActive: true,
  countries: '',
};

const parseCountries = (value: string) =>
  Array.from(
    new Set(
      value
        .split(/[\s,;]+/)
        .map((code) => code.trim().toUpperCase())
        .filter((code) => /^[A-Z]{2}$/.test(code)),
    ),
  );

export default function LanguagesPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<Language[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Language | null>(null);
  const [form, setForm] = useState<LangForm>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Language | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyCode, setBusyCode] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet<Language[]>('/admin/languages');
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

  function openEdit(lang: Language) {
    setEditing(lang);
    setForm({
      code: lang.code,
      name: lang.name,
      nativeName: lang.native_name,
      sortOrder: String(lang.sort_order ?? 0),
      isActive: Boolean(lang.is_active),
      countries: (lang.countries || []).join(', '),
    });
    setFormOpen(true);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const updated = await apiPatch<Language>(`/admin/languages/${editing.code}`, {
          name: form.name.trim(),
          nativeName: form.nativeName.trim(),
          sortOrder: Number(form.sortOrder || 0),
          isActive: form.isActive,
        });
        const withCountries = await apiPut<Language>(
          `/admin/languages/${editing.code}/countries`,
          { countries: parseCountries(form.countries) },
        );
        setItems((prev) =>
          prev.map((l) => (l.code === updated.code ? { ...updated, countries: withCountries.countries } : l)),
        );
        toast('success', 'Language updated.');
      } else {
        const created = await apiPost<Language>('/admin/languages', {
          code: form.code.trim().toLowerCase(),
          name: form.name.trim(),
          nativeName: form.nativeName.trim(),
          sortOrder: Number(form.sortOrder || 0),
          isActive: form.isActive,
        });
        const withCountries = await apiPut<Language>(
          `/admin/languages/${created.code}/countries`,
          { countries: parseCountries(form.countries) },
        );
        setItems((prev) =>
          [...prev, { ...created, countries: withCountries.countries }].sort(
            (a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name),
          ),
        );
        toast('success', 'Language added.');
      }
      setFormOpen(false);
      void load();
    } catch (err) {
      toast('error', errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function setDefault(lang: Language) {
    setBusyCode(lang.code);
    try {
      const updated = await apiPatch<Language>(`/admin/languages/${lang.code}/default`);
      setItems((prev) => prev.map((l) => ({ ...l, is_default: l.code === updated.code })));
      toast('success', `${lang.name} is now the default language.`);
    } catch (err) {
      toast('error', errorMessage(err));
    } finally {
      setBusyCode(null);
    }
  }

  async function onDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiDelete(`/admin/languages/${deleteTarget.code}`);
      setItems((prev) => prev.filter((l) => l.code !== deleteTarget.code));
      toast('success', 'Language removed.');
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
        title="Languages"
        subtitle="Supported interface and content languages. The default language cannot be removed."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => void load()}>
              <RefreshCw className="h-4 w-4" /> Refresh
            </Button>
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add language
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
          title="No languages configured"
          message="Add a language so customers and owners can use the platform in their preferred locale."
          action={
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add language
            </Button>
          }
        />
      ) : (
        <TableWrap>
          <table className="w-full min-w-[760px]">
            <thead className="border-b border-stone-200 bg-stone-50">
              <tr>
                <th className={thCls}>Language</th>
                <th className={thCls}>Code</th>
                <th className={thCls}>Native name</th>
                <th className={thCls}>Sort</th>
                <th className={thCls}>Countries</th>
                <th className={thCls}>Status</th>
                <th className={thCls}>Added</th>
                <th className={thCls}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {items.map((l) => (
                <tr key={l.code} className="hover:bg-stone-50">
                  <td className={tdCls}>
                    <span className="flex items-center gap-2 font-semibold text-stone-900">
                      {l.name}
                      {l.is_default ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
                          <Star className="h-3 w-3 fill-teal-600 text-teal-600" /> Default
                        </span>
                      ) : null}
                    </span>
                  </td>
                  <td className={tdCls}>
                    <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs font-mono">{l.code}</code>
                  </td>
                  <td className={tdCls}>{l.native_name}</td>
                  <td className={tdCls}>{l.sort_order}</td>
                  <td className={tdCls}>
                    {l.countries && l.countries.length > 0 ? (
                      <span className="text-xs text-stone-600">{l.countries.join(', ')}</span>
                    ) : (
                      <span className="text-xs text-stone-400">None</span>
                    )}
                  </td>
                  <td className={tdCls}>{l.is_active ? <Badge value="approved">Active</Badge> : <Badge value="draft">Inactive</Badge>}</td>
                  <td className={tdCls}>{fmtDate(l.created_at)}</td>
                  <td className={tdCls}>
                    <div className="flex flex-wrap items-center gap-1">
                      {!l.is_default ? (
                        <button
                          type="button"
                          disabled={busyCode === l.code}
                          onClick={() => void setDefault(l)}
                          title="Set as default language"
                          className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 shadow-sm hover:bg-stone-50 disabled:opacity-60"
                        >
                          Set default
                        </button>
                      ) : null}
                      <button type="button" onClick={() => openEdit(l)} title="Edit language" className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-900">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={l.is_default}
                        onClick={() => setDeleteTarget(l)}
                        title={l.is_default ? 'The default language cannot be removed' : 'Remove language'}
                        className="rounded-lg p-2 text-stone-500 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}

      <Modal open={formOpen} title={editing ? 'Edit language' : 'Add language'} onClose={() => setFormOpen(false)}>
        <form onSubmit={(e) => void onSubmit(e)} className="space-y-4">
          <Input
            label="Code"
            required
            disabled={Boolean(editing)}
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            placeholder="en"
            hint="BCP-47 style code such as en, vi, th or pt-BR."
          />
          <Input label="Name (English)" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Vietnamese" />
          <Input label="Native name" required value={form.nativeName} onChange={(e) => setForm({ ...form, nativeName: e.target.value })} placeholder="Tiếng Việt" />
          <Input
            label="Countries"
            value={form.countries}
            onChange={(e) => setForm({ ...form, countries: e.target.value })}
            placeholder="PT, BR, AO"
            hint="2-letter ISO country codes. Users in these countries get this language when they have not chosen a language."
          />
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
              {editing ? 'Save changes' : 'Add language'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Remove language?"
        message={deleteTarget ? `“${deleteTarget.name}” (${deleteTarget.code}) will be removed. This may be blocked if customer accounts still use it.` : ''}
        confirmLabel="Remove language"
        danger
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void onDelete()}
      />
    </div>
  );
}
