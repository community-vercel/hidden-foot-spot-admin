'use client';

import { useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Star, Upload, X } from 'lucide-react';
import type { Pagination } from '@/lib/types';
import { uploadImages } from '@/lib/api';
import { resolveImage } from '@/lib/format';

export const inputCls =
  'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder-stone-400 shadow-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/25 disabled:bg-stone-100 disabled:text-stone-400';

export const labelCls = 'mb-1.5 block text-sm font-medium text-stone-700';

export const cardCls = 'rounded-2xl border border-stone-200 bg-white shadow-sm';

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dangerOutline';
type BtnSize = 'sm' | 'md';

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BtnVariant;
  size?: BtnSize;
  loading?: boolean;
}

export function Button({ variant = 'primary', size = 'md', loading, className = '', children, disabled, ...rest }: BtnProps) {
  const variants: Record<BtnVariant, string> = {
    primary: 'bg-teal-700 text-white hover:bg-teal-800 disabled:bg-teal-700/60',
    secondary: 'bg-white text-stone-800 border border-stone-300 hover:bg-stone-50 disabled:opacity-60',
    ghost: 'text-stone-600 hover:bg-stone-100 hover:text-stone-900 disabled:opacity-50',
    danger: 'bg-red-600 text-white hover:bg-red-700 disabled:bg-red-600/60',
    dangerOutline: 'border border-red-200 bg-white text-red-700 hover:bg-red-50 disabled:opacity-60',
  };
  const sizes: Record<BtnSize, string> = {
    sm: 'px-2.5 py-1.5 text-xs gap-1.5',
    md: 'px-4 py-2 text-sm gap-2',
  };
  return (
    <button
      className={`inline-flex items-center justify-center rounded-lg font-medium shadow-sm transition disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {children}
    </button>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
}

export function Input({ label, hint, id, className = '', ...rest }: InputProps) {
  const inputId = id || rest.name;
  return (
    <div>
      {label ? (
        <label htmlFor={inputId} className={labelCls}>
          {label}
        </label>
      ) : null}
      <input id={inputId} className={`${inputCls} ${className}`} {...rest} />
      {hint ? <p className="mt-1 text-xs text-stone-500">{hint}</p> : null}
    </div>
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
}

export function Select({ label, id, className = '', children, ...rest }: SelectProps) {
  const selectId = id || rest.name;
  return (
    <div>
      {label ? (
        <label htmlFor={selectId} className={labelCls}>
          {label}
        </label>
      ) : null}
      <select id={selectId} className={`${inputCls} ${className}`} {...rest}>
        {children}
      </select>
    </div>
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
}

export function Textarea({ label, id, className = '', ...rest }: TextareaProps) {
  const areaId = id || rest.name;
  return (
    <div>
      {label ? (
        <label htmlFor={areaId} className={labelCls}>
          {label}
        </label>
      ) : null}
      <textarea id={areaId} className={`${inputCls} ${className}`} {...rest} />
    </div>
  );
}

interface ImageUploadProps {
  label?: string;
  hint?: string;
  value?: string | null;
  onChange: (url: string) => void;
  upload?: (file: File) => Promise<string>;
  previewClassName?: string;
  disabled?: boolean;
}

export function ImageUpload({
  label,
  hint,
  value,
  onChange,
  upload,
  previewClassName = 'h-28 w-full',
  disabled,
}: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const preview = resolveImage(value);

  async function handleFile(file?: File | null) {
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      let url: string;
      if (upload) {
        url = await upload(file);
      } else {
        const urls = await uploadImages([file]);
        url = urls[0] || '';
      }
      if (!url) throw new Error('Upload failed. Try again.');
      onChange(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed. Try again.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div>
      {label ? <span className={labelCls}>{label}</span> : null}
      <div className="flex items-start gap-3">
        <div className={`overflow-hidden rounded-xl border border-stone-200 bg-stone-50 ${previewClassName}`}>
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-xs text-stone-400">No image</span>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={uploading}
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            {!uploading ? <Upload className="h-4 w-4" /> : null}
            {uploading ? 'Uploading…' : preview ? 'Change image' : 'Upload image'}
          </Button>
          {preview ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled || uploading}
              onClick={() => {
                setError(null);
                onChange('');
              }}
            >
              <X className="h-4 w-4" /> Remove
            </Button>
          ) : null}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />
      {hint ? <p className="mt-1 text-xs text-stone-500">{hint}</p> : null}
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div>
      <span className={labelCls}>{label}</span>
      {children}
      {hint ? <p className="mt-1 text-xs text-stone-500">{hint}</p> : null}
    </div>
  );
}

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  approved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  active: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  published: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  confirmed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  completed: 'bg-sky-100 text-sky-800 border-sky-200',
  resolved: 'bg-sky-100 text-sky-800 border-sky-200',
  draft: 'bg-stone-100 text-stone-600 border-stone-200',
  rejected: 'bg-red-100 text-red-700 border-red-200',
  suspended: 'bg-red-100 text-red-700 border-red-200',
  declined: 'bg-red-100 text-red-700 border-red-200',
  cancelled: 'bg-stone-200 text-stone-600 border-stone-300',
  canceled: 'bg-stone-200 text-stone-600 border-stone-300',
  open: 'bg-amber-100 text-amber-800 border-amber-200',
  dismissed: 'bg-stone-100 text-stone-600 border-stone-200',
  customer: 'bg-sky-100 text-sky-800 border-sky-200',
  owner: 'bg-violet-100 text-violet-800 border-violet-200',
  admin: 'bg-teal-100 text-teal-900 border-teal-200',
  manual: 'bg-stone-100 text-stone-700 border-stone-200',
  google_cloud_translation: 'bg-sky-100 text-sky-800 border-sky-200',
};

export function Badge({ value, children }: { value?: string | null; children?: ReactNode }) {
  const text = children ?? value ?? '—';
  const key = String(value ?? children ?? '').toLowerCase();
  const style = STATUS_STYLES[key] || 'bg-stone-100 text-stone-600 border-stone-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize ${style}`}>
      {text}
    </span>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-stone-200 ${className}`} />;
}

export function Spinner({ className = 'h-6 w-6' }: { className?: string }) {
  return <Loader2 className={`animate-spin text-teal-700 ${className}`} />;
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-xl font-bold tracking-tight text-stone-900 sm:text-2xl">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-stone-500">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">{actions}</div> : null}
    </div>
  );
}

export function EmptyState({ title, message, action }: { title: string; message?: string; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
      <p className="text-base font-semibold text-stone-800">{title}</p>
      {message ? <p className="mx-auto mt-1 max-w-md text-sm text-stone-500">{message}</p> : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center">
      <p className="text-base font-semibold text-red-800">Something went wrong</p>
      <p className="mx-auto mt-1 max-w-lg text-sm text-red-700">{message}</p>
      {onRetry ? (
        <div className="mt-4 flex justify-center">
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function PaginationBar({
  pagination,
  onPage,
}: {
  pagination?: Pagination | null;
  onPage: (page: number) => void;
}) {
  if (!pagination || pagination.totalPages <= 1) {
    if (!pagination) return null;
    return (
      <p className="py-3 text-center text-xs text-stone-500">
        Showing {pagination.total} record{pagination.total === 1 ? '' : 's'}
      </p>
    );
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-1 py-3">
      <p className="text-xs text-stone-500">
        Page {pagination.page} of {pagination.totalPages} · {pagination.total} records
      </p>
      <div className="flex items-center gap-1">
        <Button
          variant="secondary"
          size="sm"
          disabled={!pagination.hasPreviousPage}
          onClick={() => onPage(pagination.page - 1)}
        >
          <ChevronLeft className="h-4 w-4" /> Prev
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={!pagination.hasNextPage}
          onClick={() => onPage(pagination.page + 1)}
        >
          Next <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
  wide,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-stone-900/50 p-3 backdrop-blur-[2px] sm:p-4">
      <div className={`my-4 w-full rounded-2xl bg-white shadow-xl sm:my-8 ${wide ? 'max-w-3xl' : 'max-w-lg'}`}>
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <h2 className="text-base font-semibold text-stone-900">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  danger,
  withNote,
  noteLabel = 'Note (optional)',
  onCancel,
  onConfirm,
  busy,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  withNote?: boolean;
  noteLabel?: string;
  onCancel: () => void;
  onConfirm: (note: string) => void | Promise<void>;
  busy?: boolean;
}) {
  const [note, setNote] = useState('');
  if (!open) return null;
  return (
    <Modal open={open} title={title} onClose={onCancel}>
      <p className="text-sm leading-relaxed text-stone-600">{message}</p>
      {withNote ? (
        <div className="mt-4">
          <label className={labelCls} htmlFor="confirm-note">
            {noteLabel}
          </label>
          <textarea
            id="confirm-note"
            rows={3}
            className={inputCls}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add a note…"
          />
        </div>
      ) : null}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button variant={danger ? 'danger' : 'primary'} loading={busy} onClick={() => void onConfirm(withNote ? note : '')}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export function StatCard({
  label,
  value,
  sub,
  icon,
}: {
  label: string;
  value: ReactNode;
  sub?: string;
  icon?: ReactNode;
}) {
  return (
    <div className={`${cardCls} flex items-start justify-between gap-3 p-4`}>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{label}</p>
        <p className="mt-1 text-2xl font-bold text-stone-900">{value}</p>
        {sub ? <p className="mt-0.5 text-xs text-stone-500">{sub}</p> : null}
      </div>
      {icon ? <div className="rounded-xl bg-teal-50 p-2.5 text-teal-700">{icon}</div> : null}
    </div>
  );
}

export function RatingStars({ rating }: { rating?: string | number | null }) {
  const n = Number(rating);
  if (!Number.isFinite(n) || n <= 0) return <span className="text-xs text-stone-400">No rating</span>;
  return (
    <span className="inline-flex items-center gap-1 text-sm font-medium text-stone-800">
      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
      {n.toFixed(1)}
    </span>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return (
    <div className={`${cardCls} min-w-0 overflow-hidden`}>
      <div className="overflow-x-auto [contain:paint]">{children}</div>
    </div>
  );
}

export const thCls = 'px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-stone-500';
export const tdCls = 'px-4 py-3 text-sm text-stone-800 align-middle';
