'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Ban, Eye, Pencil, RefreshCw, Search, Trash2, UserCheck } from 'lucide-react';
import { apiDelete, apiGet, apiPatch, apiRequest } from '@/lib/api';
import type { ApiUser, Pagination } from '@/lib/types';
import { PAGE_LIMIT, USER_ROLES, USER_STATUSES } from '@/lib/constants';
import { errorMessage, fmtDateTime, initials } from '@/lib/format';
import { useAuth, useToast } from '@/components/providers';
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
  tdCls,
  thCls,
} from '@/components/ui';

interface UserDetail {
  user: ApiUser;
  restaurants: Array<{ id: string; name: string; status: string; slug: string }>;
}

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();

  const [items, setItems] = useState<ApiUser[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [detail, setDetail] = useState<UserDetail | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  const [editUser, setEditUser] = useState<ApiUser | null>(null);
  const [editRole, setEditRole] = useState<string>('');
  const [editStatus, setEditStatus] = useState<string>('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ApiUser | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => window.clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<ApiUser[]>('/admin/users', {
        query: {
          page,
          limit: PAGE_LIMIT,
          role: role || undefined,
          status: status || undefined,
          search: debouncedSearch || undefined,
        },
      });
      setItems(res.data);
      setPagination(res.meta?.pagination ?? null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, role, status, debouncedSearch]);

  useEffect(() => {
    void load();
  }, [load]);

  function resetPage() {
    setPage(1);
  }

  async function toggleStatus(target: ApiUser) {
    const next = target.status === 'active' ? 'suspended' : 'active';
    setBusyId(target.id);
    try {
      const res = await apiPatch<{ user: ApiUser }>(`/admin/users/${target.id}/status`, { status: next });
      setItems((prev) => prev.map((u) => (u.id === res.user.id ? res.user : u)));
      toast('success', `${target.full_name} is now ${next}.`);
    } catch (err) {
      toast('error', errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function openDetail(target: ApiUser) {
    setDetail(null);
    setDetailOpen(true);
    setDetailLoading(true);
    try {
      const data = await apiGet<UserDetail>(`/admin/users/${target.id}`);
      setDetail(data);
    } catch (err) {
      toast('error', errorMessage(err));
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  }

  function openEdit(target: ApiUser) {
    setEditUser(target);
    setEditRole(target.role);
    setEditStatus(target.status);
  }

  async function saveEdit() {
    if (!editUser) return;
    setSavingEdit(true);
    try {
      let updated = editUser;
      if (editRole !== editUser.role) {
        const res = await apiPatch<{ user: ApiUser }>(`/admin/users/${editUser.id}/role`, { role: editRole });
        updated = res.user;
      }
      if (editStatus !== updated.status) {
        const res = await apiPatch<{ user: ApiUser }>(`/admin/users/${updated.id}/status`, { status: editStatus });
        updated = res.user;
      }
      setItems((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setEditUser(null);
      toast('success', 'User updated.');
    } catch (err) {
      toast('error', errorMessage(err));
    } finally {
      setSavingEdit(false);
    }
  }

  async function onDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiDelete(`/admin/users/${deleteTarget.id}`);
      setItems((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      setDeleteTarget(null);
      toast('success', 'User deleted.');
      void load();
    } catch (err) {
      toast('error', errorMessage(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const isSelf = (u: ApiUser) => currentUser?.id === u.id;

  return (
    <div>
      <PageHeader
        title="Users"
        subtitle="Customers, restaurant owners and administrators across the platform."
        actions={
          <Button variant="secondary" size="sm" onClick={() => void load()}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-1 gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm md:grid-cols-4">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              resetPage();
            }}
            placeholder="Search by name or email…"
            className="w-full rounded-lg border border-stone-300 py-2 pl-10 pr-3 text-sm shadow-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/25"
          />
        </div>
        <Select
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            resetPage();
          }}
        >
          <option value="">All roles</option>
          {USER_ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </Select>
        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            resetPage();
          }}
        >
          <option value="">All statuses</option>
          {USER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState title="No users found" message="Try a different role, status or search term." />
      ) : (
        <>
          <TableWrap>
            <table className="w-full min-w-[880px]">
              <thead className="border-b border-stone-200 bg-stone-50">
                <tr>
                  <th className={thCls}>User</th>
                  <th className={thCls}>Contact</th>
                  <th className={thCls}>Role</th>
                  <th className={thCls}>Status</th>
                  <th className={thCls}>Language</th>
                  <th className={thCls}>Joined</th>
                  <th className={thCls}>Last login</th>
                  <th className={thCls}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((u) => (
                  <tr key={u.id} className="hover:bg-stone-50">
                    <td className={tdCls}>
                      <span className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
                          {initials(u.full_name)}
                        </span>
                        <span>
                          <span className="block font-semibold text-stone-900">
                            {u.full_name}
                            {isSelf(u) ? <span className="ml-2 text-xs font-medium text-teal-700">(you)</span> : null}
                          </span>
                          <span className="block text-xs text-stone-500">{u.email}</span>
                        </span>
                      </span>
                    </td>
                    <td className={tdCls}>{u.phone || '—'}</td>
                    <td className={tdCls}>
                      <Badge value={u.role} />
                    </td>
                    <td className={tdCls}>
                      <Badge value={u.status} />
                    </td>
                    <td className={tdCls}>{u.preferred_language}</td>
                    <td className={tdCls}>{fmtDateTime(u.created_at)}</td>
                    <td className={tdCls}>{fmtDateTime(u.last_login_at)}</td>
                    <td className={tdCls}>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void openDetail(u)}
                          title="View details"
                          className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {!isSelf(u) ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(u)}
                              title="Edit role / status"
                              className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              disabled={busyId === u.id}
                              onClick={() => void toggleStatus(u)}
                              title={u.status === 'active' ? 'Suspend user' : 'Activate user'}
                              className={`rounded-lg p-2 hover:bg-stone-100 ${u.status === 'active' ? 'text-red-600' : 'text-emerald-600'}`}
                            >
                              {u.status === 'active' ? <Ban className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(u)}
                              title="Delete user"
                              className="rounded-lg p-2 text-stone-500 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        ) : (
                          <span className="px-2 text-xs text-stone-400">Self</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
          <PaginationBar pagination={pagination} onPage={setPage} />
        </>
      )}

      <Modal open={detailOpen} title="User details" onClose={() => setDetailOpen(false)} wide>
        {detailLoading ? (
          <Skeleton className="h-48" />
        ) : detail ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-700 font-bold text-white">
                {initials(detail.user.full_name)}
              </span>
              <div>
                <p className="font-semibold text-stone-900">{detail.user.full_name}</p>
                <p className="text-sm text-stone-500">{detail.user.email}</p>
              </div>
              <span className="ml-auto flex gap-2">
                <Badge value={detail.user.role} />
                <Badge value={detail.user.status} />
              </span>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Phone</dt>
                <dd className="mt-0.5">{detail.user.phone || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Preferred language</dt>
                <dd className="mt-0.5">{detail.user.preferred_language}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Joined</dt>
                <dd className="mt-0.5">{fmtDateTime(detail.user.created_at)}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Last login</dt>
                <dd className="mt-0.5">{fmtDateTime(detail.user.last_login_at)}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">User ID</dt>
                <dd className="mt-0.5 break-all font-mono text-xs">{detail.user.id}</dd>
              </div>
            </dl>
            {detail.user.role === 'owner' ? (
              <div>
                <p className="text-sm font-semibold text-stone-900">Restaurants owned</p>
                {detail.restaurants.length === 0 ? (
                  <p className="mt-1 text-sm text-stone-500">This owner has no restaurant listings yet.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-stone-100">
                    {detail.restaurants.map((r) => (
                      <li key={r.id} className="flex items-center justify-between py-2">
                        <Link href={`/restaurants/${r.id}`} className="text-sm font-medium text-teal-800 hover:underline">
                          {r.name}
                        </Link>
                        <Badge value={r.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}
            <div className="flex justify-end">
              <Button variant="secondary" onClick={() => setDetailOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal open={Boolean(editUser)} title="Edit user" onClose={() => setEditUser(null)}>
        {editUser ? (
          <div className="space-y-4">
            <p className="text-sm text-stone-600">
              <span className="font-semibold text-stone-900">{editUser.full_name}</span> · {editUser.email}
            </p>
            <Select label="Role" value={editRole} onChange={(e) => setEditRole(e.target.value)}>
              {USER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
            <Select label="Status" value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
              {USER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="secondary" onClick={() => setEditUser(null)} disabled={savingEdit}>
                Cancel
              </Button>
              <Button loading={savingEdit} onClick={() => void saveEdit()}>
                Save changes
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete user?"
        message={deleteTarget ? `“${deleteTarget.full_name}” (${deleteTarget.email}) will be permanently deleted. Owners with restaurant listings cannot be deleted until their listings are removed.` : ''}
        confirmLabel="Delete user"
        danger
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void onDelete()}
      />
    </div>
  );
}
