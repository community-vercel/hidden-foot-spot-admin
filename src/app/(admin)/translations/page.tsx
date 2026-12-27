'use client';

import { Suspense, useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { Globe, Languages, Pencil, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import { apiDelete, apiGet, apiPost, apiPut, apiRequest } from '@/lib/api';
import type { EntityType, Language, Pagination, TranslationRow, TranslationStatus } from '@/lib/types';
import { ENTITY_TYPES, PAGE_LIMIT, TRANSLATABLE_FIELDS } from '@/lib/constants';
import { errorMessage, fmtDateTime, shortId, truncate } from '@/lib/format';
import { useToast } from '@/components/providers';
import {
  Badge,
  Button,
  ConfirmModal,
  EmptyState,
  ErrorState,
  Modal,
  PageHeader,
  PaginationBar,
  Select,
  Skeleton,
  TableWrap,
  Textarea,
  cardCls,
  tdCls,
  thCls,
} from '@/components/ui';

interface TranslateForm {
  entityType: EntityType | 'all';
  locales: string[];
  force: boolean;
}

interface EntityOption {
  id: string;
  label: string;
}

interface ManualForm {
  entityType: EntityType;
  entityId: string;
  field: string;
  locale: string;
  text: string;
}

const ENTITY_LABELS: Record<string, string> = {
  restaurant: 'Restaurant',
  menu_category: 'Menu category',
  menu_item: 'Menu item',
  event: 'Event',
  cuisine: 'Cuisine',
  content_block: 'Content block',
};

export default function TranslationsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <TranslationsInner />
    </Suspense>
  );
}

function TranslationsInner() {
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [status, setStatus] = useState<TranslationStatus | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [languages, setLanguages] = useState<Language[]>([]);

  const [items, setItems] = useState<TranslationRow[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [filterEntity, setFilterEntity] = useState('');
  const [filterLocale, setFilterLocale] = useState('');

  const [entityType, setEntityType] = useState<EntityType>(
    (ENTITY_TYPES.includes(searchParams.get('entityType') as EntityType) ? searchParams.get('entityType') : 'restaurant') as EntityType,
  );
  const [entityId, setEntityId] = useState(searchParams.get('entityId') || '');
  const [entityRows, setEntityRows] = useState<TranslationRow[]>([]);
  const [entityLoading, setEntityLoading] = useState(false);
  const [entityError, setEntityError] = useState<string | null>(null);
  const [optionsByType, setOptionsByType] = useState<Record<string, EntityOption[]>>({});
  const [optionsLoadingType, setOptionsLoadingType] = useState<string | null>(null);

  const [translateOpen, setTranslateOpen] = useState(false);
  const [translateForm, setTranslateForm] = useState<TranslateForm>({
    entityType: 'restaurant',
    locales: [],
    force: false,
  });
  const [translating, setTranslating] = useState(false);

  const [manualOpen, setManualOpen] = useState(false);
  const [manualForm, setManualForm] = useState<ManualForm>({
    entityType: 'restaurant',
    entityId: '',
    field: 'name',
    locale: 'vi',
    text: '',
  });
  const [savingManual, setSavingManual] = useState(false);
  const [editingRow, setEditingRow] = useState<TranslationRow | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<TranslationRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadStatus = useCallback(async () => {
    setStatusError(null);
    try {
      const data = await apiGet<TranslationStatus>('/admin/translation-status');
      setStatus(data);
    } catch (err) {
      setStatusError(errorMessage(err));
    }
  }, []);

  const loadLanguages = useCallback(async () => {
    try {
      const data = await apiGet<Language[]>('/admin/languages');
      setLanguages(data.filter((l) => l.is_active));
    } catch {
      setLanguages([]);
    }
  }, []);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<TranslationRow[]>('/admin/translations', {
        query: {
          page,
          limit: PAGE_LIMIT,
          entityType: filterEntity || undefined,
          locale: filterLocale || undefined,
        },
      });
      setItems(res.data);
      setPagination(res.meta?.pagination ?? null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, filterEntity, filterLocale]);

  useEffect(() => {
    void loadStatus();
    void loadLanguages();
  }, [loadStatus, loadLanguages]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  async function loadEntityTranslations(type: EntityType, id: string) {
    const trimmed = id.trim();
    if (!trimmed) {
      setEntityRows([]);
      setEntityError(null);
      return;
    }
    setEntityLoading(true);
    setEntityError(null);
    try {
      const data = await apiGet<TranslationRow[]>(`/admin/translations/entity/${type}/${trimmed}`);
      setEntityRows(data);
    } catch (err) {
      setEntityRows([]);
      setEntityError(errorMessage(err));
    } finally {
      setEntityLoading(false);
    }
  }

  useEffect(() => {
    if (entityId) {
      void loadEntityTranslations(entityType, entityId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entityType]);

  const targetLocales = languages.length > 0 ? languages.map((l) => l.code) : status?.target_locales || [];

  const ensureEntityOptions = useCallback(async (type: EntityType) => {
    setOptionsLoadingType(type);
    try {
      const data = await apiGet<EntityOption[]>(`/admin/translations/entities/${type}`);
      setOptionsByType((prev) => ({ ...prev, [type]: data }));
    } catch (err) {
      toast('error', errorMessage(err));
      setOptionsByType((prev) => ({ ...prev, [type]: [] }));
    } finally {
      setOptionsLoadingType((prev) => (prev === type ? null : prev));
    }
  }, [toast]);

  useEffect(() => {
    if (!optionsByType[entityType]) void ensureEntityOptions(entityType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entityType]);

  // Keep the selected entity visible in the picker even when it comes from a
  // deep link or an older translation row and is not in the loaded page.
  function withSelectedOption(options: EntityOption[], id: string, label?: string | null) {
    if (!id || options.some((o) => o.id === id)) return options;
    return [{ id, label: label || '' }, ...options];
  }

  function openTranslate() {
    setTranslateForm({
      entityType,
      locales: targetLocales.filter((c) => c !== status?.default_language),
      force: false,
    });
    setTranslateOpen(true);
  }

  function openManual(row?: TranslationRow) {
    if (row) {
      setEditingRow(row);
      setManualForm({
        entityType: row.entity_type,
        entityId: row.entity_id,
        field: row.field,
        locale: row.locale,
        text: row.text,
      });
      if (!optionsByType[row.entity_type]) void ensureEntityOptions(row.entity_type);
    } else {
      setEditingRow(null);
      setManualForm({
        entityType,
        entityId,
        field: (TRANSLATABLE_FIELDS[entityType] || ['name'])[0],
        locale: targetLocales.find((c) => c !== status?.default_language) || 'vi',
        text: '',
      });
      if (!optionsByType[entityType]) void ensureEntityOptions(entityType);
    }
    setManualOpen(true);
  }

  async function onTranslate(event: FormEvent) {
    event.preventDefault();
    if (translateForm.locales.length === 0) {
      toast('error', 'Select at least one target language.');
      return;
    }
    setTranslating(true);
    try {
      const result = await apiPost<{ entities: number; translated: number; cached: number; failed: number; errors?: Array<{ message: string }> }>(
        '/admin/translations/translate-all',
        {
          entityType: translateForm.entityType === 'all' ? undefined : translateForm.entityType,
          locales: translateForm.locales,
          force: translateForm.force,
        },
      );
      toast(
        result.failed > 0 ? 'error' : 'success',
        `Checked ${result.entities} item${result.entities === 1 ? '' : 's'}: translated ${result.translated}, reused ${result.cached} cached${
          result.failed ? `, ${result.failed} failed` : ''
        }.`,
      );
      if (result.errors && result.errors.length > 0) {
        toast('error', result.errors[0].message);
      }
      setTranslateOpen(false);
      void loadList();
      if (entityId.trim()) {
        void loadEntityTranslations(entityType, entityId.trim());
      }
    } catch (err) {
      toast('error', errorMessage(err));
    } finally {
      setTranslating(false);
    }
  }

  async function onSaveManual(event: FormEvent) {
    event.preventDefault();
    if (!manualForm.entityId.trim()) {
      toast('error', 'Select an item first.');
      return;
    }
    setSavingManual(true);
    try {
      await apiPut('/admin/translations/manual', {
        entityType: manualForm.entityType,
        entityId: manualForm.entityId.trim(),
        field: manualForm.field,
        locale: manualForm.locale,
        text: manualForm.text,
      });
      toast('success', 'Manual translation saved.');
      setManualOpen(false);
      void loadList();
      void loadEntityTranslations(manualForm.entityType, manualForm.entityId.trim());
    } catch (err) {
      toast('error', errorMessage(err));
    } finally {
      setSavingManual(false);
    }
  }

  async function onDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiDelete(`/admin/translations/${deleteTarget.id}`);
      setItems((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      setEntityRows((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      toast('success', 'Cached translation deleted.');
      setDeleteTarget(null);
      void loadList();
    } catch (err) {
      toast('error', errorMessage(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const fieldsFor = (type: EntityType) => TRANSLATABLE_FIELDS[type] || [];

  return (
    <div>
      <PageHeader
        title="Translations"
        subtitle="Cloud-translated content cache plus manual overrides for every translatable entity."
        actions={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
            <Button variant="secondary" size="sm" className="w-full sm:w-auto" onClick={() => { void loadStatus(); void loadList(); }}>
              <RefreshCw className="h-4 w-4" /> Refresh
            </Button>
            <Button size="sm" variant="secondary" className="w-full sm:w-auto" onClick={() => openTranslate()}>
              <Sparkles className="h-4 w-4" /> Auto-translate
            </Button>
            <Button size="sm" className="w-full sm:w-auto" onClick={() => openManual()}>
              <Pencil className="h-4 w-4" /> Add manual translation
            </Button>
          </div>
        }
      />

      <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className={`${cardCls} p-4 sm:p-5 lg:col-span-1`}>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
            <Globe className="h-4 w-4 text-teal-700" /> Translation provider
          </h2>
          {statusError ? (
            <p className="mt-2 text-sm text-red-600">{statusError}</p>
          ) : !status ? (
            <Skeleton className="mt-3 h-20" />
          ) : (
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="shrink-0 text-stone-500">Provider</dt>
                <dd className="min-w-0 truncate text-right font-medium">{status.provider}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="shrink-0 text-stone-500">Configured</dt>
                <dd className="min-w-0 text-right">{status.configured ? <Badge value="approved">API key set</Badge> : <Badge value="draft">Key missing</Badge>}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="shrink-0 text-stone-500">Default language</dt>
                <dd className="min-w-0 truncate text-right font-medium">{status.default_language}</dd>
              </div>
              <div>
                <dt className="text-stone-500">Target locales</dt>
                <dd className="mt-1.5 flex flex-wrap gap-1">
                  {status.configured && status.target_locales.length > 0 ? (
                    status.target_locales.map((c) => (
                      <code key={c} className="rounded bg-stone-100 px-1.5 py-0.5 text-xs font-mono">{c}</code>
                    ))
                  ) : (
                    <span className="text-xs text-stone-400">Set GOOGLE_TRANSLATE_API_KEY on the backend to enable cloud translation.</span>
                  )}
                </dd>
              </div>
            </dl>
          )}
          {!status?.configured ? (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
              Auto-translation returns 503 until <code className="font-mono">GOOGLE_TRANSLATE_API_KEY</code> is configured.
              Manual translations below always work and take priority in the cache.
            </p>
          ) : null}
        </div>

        <div className={`${cardCls} p-4 sm:p-5 lg:col-span-2`}>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
            <Languages className="h-4 w-4 text-teal-700" /> Translations for one entity
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[200px_1fr]">
            <Select
              value={entityType}
              onChange={(e) => {
                setEntityType(e.target.value as EntityType);
                setEntityId('');
                setEntityRows([]);
                setEntityError(null);
              }}
            >
              {ENTITY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {ENTITY_LABELS[t]}
                </option>
              ))}
            </Select>
            <Select
              value={entityId}
              onChange={(e) => {
                const id = e.target.value;
                setEntityId(id);
                if (id) void loadEntityTranslations(entityType, id);
                else setEntityRows([]);
              }}
              disabled={optionsLoadingType === entityType}
            >
              <option value="">
                {optionsLoadingType === entityType
                  ? 'Loading…'
                  : `Select a ${ENTITY_LABELS[entityType].toLowerCase()}…`}
              </option>
              {withSelectedOption(optionsByType[entityType] || [], entityId).map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label ? `${o.label} (${shortId(o.id)})` : shortId(o.id)}
                </option>
              ))}
            </Select>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => openTranslate()}
              className="inline-flex items-center rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-sm hover:bg-stone-50"
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5" /> Auto-translate all {ENTITY_LABELS[entityType].toLowerCase()}s
            </button>
            <button
              type="button"
              onClick={() => openManual()}
              disabled={!entityId}
              className="inline-flex items-center rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Pencil className="mr-1.5 h-3.5 w-3.5" /> New manual translation
            </button>
          </div>

          <div className="mt-4">
            {entityLoading ? (
              <Skeleton className="h-32" />
            ) : entityError ? (
              <p className="text-sm text-red-600">{entityError}</p>
            ) : !entityId.trim() ? (
              <p className="text-sm text-stone-500">Pick an item above to see its cached translations.</p>
            ) : entityRows.length === 0 ? (
              <p className="text-sm text-stone-500">No cached translations yet for this item.</p>
            ) : (
              <>
                <ul className="space-y-3 md:hidden">
                  {entityRows.map((t) => (
                    <li key={t.id} className="rounded-xl border border-stone-200 p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <code className="rounded bg-stone-100 px-1.5 py-0.5 font-mono">{t.field}</code>
                          <span className="rounded bg-stone-100 px-1.5 py-0.5">{t.locale}</span>
                          {t.provider === 'manual' ? <Badge value="approved">Manual</Badge> : <Badge value="pending">{t.provider}</Badge>}
                        </div>
                        <RowActions row={t} onEdit={() => openManual(t)} onDelete={() => setDeleteTarget(t)} />
                      </div>
                      <p className="mt-2 break-words text-sm text-stone-800">{t.text}</p>
                      <p className="mt-1 text-xs text-stone-500">{fmtDateTime(t.updated_at)}</p>
                    </li>
                  ))}
                </ul>
                <div className="hidden md:block">
                  <TableWrap>
                    <table className="w-full min-w-[560px]">
                      <thead className="border-b border-stone-200 bg-stone-50">
                        <tr>
                          <th className={thCls}>Field</th>
                          <th className={thCls}>Locale</th>
                          <th className={thCls}>Text</th>
                          <th className={thCls}>Provider</th>
                          <th className={thCls}>Updated</th>
                          <th className={thCls}>Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {entityRows.map((t) => (
                          <tr key={t.id}>
                            <td className={tdCls}>
                              <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs font-mono">{t.field}</code>
                            </td>
                            <td className={tdCls}>{t.locale}</td>
                            <td className={tdCls}>
                              <span className="block max-w-[280px] truncate" title={t.text}>{truncate(t.text, 80)}</span>
                            </td>
                            <td className={tdCls}>{t.provider === 'manual' ? <Badge value="approved">Manual</Badge> : <Badge value="pending">{t.provider}</Badge>}</td>
                            <td className={tdCls}>{fmtDateTime(t.updated_at)}</td>
                            <td className={tdCls}>
                              <RowActions row={t} onEdit={() => openManual(t)} onDelete={() => setDeleteTarget(t)} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableWrap>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mb-4 grid max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
        <Select
          value={filterEntity}
          onChange={(e) => {
            setFilterEntity(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All entity types</option>
          {ENTITY_TYPES.map((t) => (
            <option key={t} value={t}>
              {ENTITY_LABELS[t]}
            </option>
          ))}
        </Select>
        <Select
          value={filterLocale}
          onChange={(e) => {
            setFilterLocale(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All locales</option>
          {targetLocales.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadList()} />
      ) : items.length === 0 ? (
        <EmptyState title="No cached translations" message="Run an automatic translation or add a manual one to populate the cache." />
      ) : (
        <>
          <ul className="space-y-3 md:hidden">
            {items.map((t) => (
              <li key={t.id} className={`${cardCls} p-4`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Badge value={t.entity_type} />
                    <span className="mt-1 block text-xs text-stone-600">
                      {t.entity_label || shortId(t.entity_id)}
                    </span>
                  </div>
                  <RowActions row={t} onEdit={() => openManual(t)} onDelete={() => setDeleteTarget(t)} />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  <code className="rounded bg-stone-100 px-1.5 py-0.5 font-mono">{t.field}</code>
                  <span className="rounded bg-stone-100 px-1.5 py-0.5">{t.locale}</span>
                  {t.provider === 'manual' ? <Badge value="approved">Manual</Badge> : <Badge value="pending">{t.provider}</Badge>}
                </div>
                <p className="mt-2 break-words text-sm text-stone-800">{t.text}</p>
                <p className="mt-1 text-xs text-stone-500">{fmtDateTime(t.updated_at)}</p>
              </li>
            ))}
          </ul>
          <div className="hidden md:block">
            <TableWrap>
              <table className="w-full min-w-[860px]">
                <thead className="border-b border-stone-200 bg-stone-50">
                  <tr>
                    <th className={thCls}>Entity</th>
                    <th className={thCls}>Field</th>
                    <th className={thCls}>Locale</th>
                    <th className={thCls}>Text</th>
                    <th className={thCls}>Provider</th>
                    <th className={thCls}>Updated</th>
                    <th className={thCls}>Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {items.map((t) => (
                    <tr key={t.id} className="hover:bg-stone-50">
                      <td className={tdCls}>
                        <Badge value={t.entity_type} />
                        <span className="mt-1 block text-xs text-stone-600">
                          {t.entity_label || shortId(t.entity_id)}
                        </span>
                      </td>
                      <td className={tdCls}>
                        <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs font-mono">{t.field}</code>
                      </td>
                      <td className={tdCls}>{t.locale}</td>
                      <td className={tdCls}>
                        <span className="block max-w-[300px] truncate" title={t.text}>{truncate(t.text, 90)}</span>
                      </td>
                      <td className={tdCls}>{t.provider === 'manual' ? <Badge value="approved">Manual</Badge> : <Badge value="pending">{t.provider}</Badge>}</td>
                      <td className={tdCls}>{fmtDateTime(t.updated_at)}</td>
                      <td className={tdCls}>
                        <RowActions row={t} onEdit={() => openManual(t)} onDelete={() => setDeleteTarget(t)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          </div>
          <PaginationBar pagination={pagination} onPage={setPage} />
        </>
      )}

      <Modal open={translateOpen} title="Auto-translate" onClose={() => setTranslateOpen(false)} wide>
        <form onSubmit={(e) => void onTranslate(e)} className="space-y-4">
          {!status?.configured ? (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
              No Google Translate API key is configured on the backend, so this will fail with a 503 error. You can still submit it to see the server response, or use manual translations instead.
            </p>
          ) : null}
          <p className="text-sm text-stone-600">
            The server finds the content for you. Pick a content type, choose languages, and press Translate.
            Existing translations are reused unless you force a new translation.
          </p>
          <Select
            label="Content type"
            value={translateForm.entityType}
            onChange={(e) => setTranslateForm({ ...translateForm, entityType: e.target.value as EntityType | 'all' })}
          >
            <option value="all">All content ({ENTITY_TYPES.length} types)</option>
            {ENTITY_TYPES.map((t) => (
              <option key={t} value={t}>
                {ENTITY_LABELS[t]}
              </option>
            ))}
          </Select>
          <div>
            <span className="mb-1.5 block text-sm font-medium text-stone-700">Target languages</span>
            <div className="flex max-h-44 flex-wrap gap-2 overflow-y-auto rounded-lg border border-stone-200 p-3">
              {targetLocales.length === 0 ? (
                <span className="text-sm text-stone-400">No active languages found.</span>
              ) : (
                targetLocales.map((code) => {
                  const lang = languages.find((l) => l.code === code);
                  const checked = translateForm.locales.includes(code);
                  const isDefault = code === status?.default_language;
                  return (
                    <label
                      key={code}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                        checked ? 'border-teal-600 bg-teal-50 text-teal-900' : 'border-stone-200 bg-white text-stone-600'
                      } ${isDefault ? 'opacity-50' : ''}`}
                    >
                      <input
                        type="checkbox"
                        disabled={isDefault}
                        checked={checked}
                        onChange={(e) =>
                          setTranslateForm({
                            ...translateForm,
                            locales: e.target.checked
                              ? [...translateForm.locales, code]
                              : translateForm.locales.filter((c) => c !== code),
                          })
                        }
                        className="h-3.5 w-3.5 rounded accent-teal-700"
                      />
                      {lang ? `${lang.name} (${code})` : code}
                      {isDefault ? ' · source' : ''}
                    </label>
                  );
                })
              )}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-stone-700">
            <input
              type="checkbox"
              checked={translateForm.force}
              onChange={(e) => setTranslateForm({ ...translateForm, force: e.target.checked })}
              className="h-4 w-4 rounded border-stone-300 accent-teal-700"
            />
            Force re-translate (ignore cache)
          </label>
          <div className="flex flex-col-reverse gap-2 border-t border-stone-100 pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" className="w-full sm:w-auto" onClick={() => setTranslateOpen(false)} disabled={translating}>
              Cancel
            </Button>
            <Button type="submit" className="w-full sm:w-auto" loading={translating}>
              <Sparkles className="h-4 w-4" /> Translate now
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={manualOpen} title={editingRow ? 'Edit manual translation' : 'Add manual translation'} onClose={() => setManualOpen(false)} wide>
        <form onSubmit={(e) => void onSaveManual(e)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Content type"
              value={manualForm.entityType}
              onChange={(e) => {
                const next = e.target.value as EntityType;
                setManualForm({ ...manualForm, entityType: next, entityId: '', field: (TRANSLATABLE_FIELDS[next] || ['name'])[0] });
                if (!optionsByType[next]) void ensureEntityOptions(next);
              }}
            >
              {ENTITY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {ENTITY_LABELS[t]}
                </option>
              ))}
            </Select>
            <Select label="Field" value={manualForm.field} onChange={(e) => setManualForm({ ...manualForm, field: e.target.value })}>
              {fieldsFor(manualForm.entityType).map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label={ENTITY_LABELS[manualForm.entityType]}
              required
              value={manualForm.entityId}
              onChange={(e) => setManualForm({ ...manualForm, entityId: e.target.value })}
            >
              <option value="">{optionsLoadingType === manualForm.entityType ? 'Loading…' : 'Select an item…'}</option>
              {withSelectedOption(
                optionsByType[manualForm.entityType] || [],
                manualForm.entityId,
                editingRow?.entity_label,
              ).map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label ? `${o.label} (${shortId(o.id)})` : shortId(o.id)}
                </option>
              ))}
            </Select>
            <Select label="Locale" value={manualForm.locale} onChange={(e) => setManualForm({ ...manualForm, locale: e.target.value })}>
              {targetLocales.map((c) => (
                <option key={c} value={c}>
                  {languages.find((l) => l.code === c)?.name || c} ({c})
                </option>
              ))}
            </Select>
          </div>
          <Textarea
            label="Translated text"
            required
            rows={4}
            value={manualForm.text}
            onChange={(e) => setManualForm({ ...manualForm, text: e.target.value })}
            placeholder="The manually reviewed translation…"
          />
          <div className="flex flex-col-reverse gap-2 border-t border-stone-100 pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" className="w-full sm:w-auto" onClick={() => setManualOpen(false)} disabled={savingManual}>
              Cancel
            </Button>
            <Button type="submit" className="w-full sm:w-auto" loading={savingManual}>
              Save translation
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete cached translation?"
        message={
          deleteTarget
            ? `The ${deleteTarget.locale} translation of “${deleteTarget.field}” for “${deleteTarget.entity_label || shortId(deleteTarget.entity_id)}” will be removed. The next request will fall back to the source text or re-translate.`
            : ''
        }
        confirmLabel="Delete translation"
        danger
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void onDelete()}
      />
    </div>
  );
}

function RowActions({ row, onEdit, onDelete }: { row: TranslationRow; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex items-center gap-1">
      <button type="button" onClick={onEdit} title="Edit as manual translation" className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-900">
        <Pencil className="h-4 w-4" />
      </button>
      <button type="button" onClick={onDelete} title="Delete cached translation" className="rounded-lg p-2 text-stone-500 hover:bg-red-50 hover:text-red-600">
        <Trash2 className="h-4 w-4" />
      </button>
      <span className="sr-only">{row.id}</span>
    </div>
  );
}
