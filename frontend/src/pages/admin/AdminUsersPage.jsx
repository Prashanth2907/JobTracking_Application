import { useEffect, useState } from 'react';
import { Ban, CheckCircle2, Eye, Power, Search, ShieldAlert, Users, X } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { EmptyState } from '../../components/EmptyState';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { adminService } from '../../services/jobTrackServices';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [keyword, setKeyword] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const debouncedKeyword = useDebounce(keyword, 300);
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const loadUsers = async () => {
    setLoading(true);
    try {
      const params = {};
      if (roleFilter) params.role = roleFilter;
      if (statusFilter) params.status = statusFilter;
      if (debouncedKeyword.trim()) params.keyword = debouncedKeyword.trim();
      const list = await adminService.getUsers(params);
      setUsers(list);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load users'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [roleFilter, statusFilter, debouncedKeyword]);

  const handleConfirmStatus = async () => {
    if (!confirmAction) return;
    setSubmitting(true);
    try {
      const updated = await adminService.updateUserStatus(confirmAction.user.id, confirmAction.payload);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      toast.success(confirmAction.successMsg);
      setConfirmAction(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="User Management"
      subtitle="Inspect registered candidates and recruiters, control account access, and block suspicious users."
    >
      {/* Filters */}
      <div className="mb-6 grid gap-3 sm:grid-cols-12">
        <div className="relative sm:col-span-6">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Search by full name or email..."
            className="input-field pl-10"
          />
        </div>
        <div className="sm:col-span-3">
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="input-field">
            <option value="">All Roles</option>
            <option value="CANDIDATE">Candidates</option>
            <option value="RECRUITER">Recruiters</option>
            <option value="ADMIN">Administrators</option>
          </select>
        </div>
        <div className="sm:col-span-3">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field">
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Deactivated</option>
            <option value="BLOCKED">Blocked</option>
            <option value="DEMO">Demo Accounts</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card-surface h-20 animate-pulse p-5" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users match your filters"
          description="Try clearing the search query or switching role/status filters."
        />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-bold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5">User</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Activity</th>
                <th className="px-5 py-3.5">Joined</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {users.map((u) => {
                const isSelf = u.id === currentUser?.id;
                return (
                  <tr key={u.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">{u.fullName}</span>
                        {u.demoAccount && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                            Demo
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{u.email}</p>
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {u.role}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      {u.blocked ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                          <ShieldAlert className="h-3 w-3" /> Blocked
                        </span>
                      ) : u.enabled ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Active
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                          Deactivated
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-300">
                      {u.role === 'CANDIDATE'
                        ? `${u.activityCount} applications`
                        : u.role === 'RECRUITER'
                          ? `${u.activityCount} jobs posted`
                          : 'System Admin'}
                    </td>

                    <td className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400">
                      {formatDate(u.createdAt)}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedUser(u)}
                          className="btn-secondary px-2.5 py-1.5 text-xs"
                          title="View Details"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>

                        {!isSelf && u.role !== 'ADMIN' && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmAction({
                                  user: u,
                                  payload: { enabled: !u.enabled, blocked: false },
                                  title: u.enabled ? 'Deactivate Account' : 'Activate Account',
                                  message: `${u.enabled ? 'Deactivate' : 'Reactivate'} ${u.fullName} (${u.email})?`,
                                  confirmLabel: u.enabled ? 'Deactivate' : 'Activate',
                                  variant: u.enabled ? 'danger' : 'primary',
                                  successMsg: `User ${u.enabled ? 'deactivated' : 'activated'}`,
                                })
                              }
                              className="btn-secondary px-2.5 py-1.5 text-xs"
                              title={u.enabled ? 'Deactivate' : 'Activate'}
                            >
                              <Power className={`h-3.5 w-3.5 ${u.enabled ? 'text-emerald-600' : 'text-slate-400'}`} />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setConfirmAction({
                                  user: u,
                                  payload: { blocked: !u.blocked, enabled: u.blocked ? true : false },
                                  title: u.blocked ? 'Unblock Account' : 'Block Suspicious Account',
                                  message: u.blocked
                                    ? `Restore access and unblock ${u.fullName}?`
                                    : `Block ${u.fullName} (${u.email})? Their active tokens will be rejected immediately.`,
                                  confirmLabel: u.blocked ? 'Unblock User' : 'Block User',
                                  variant: u.blocked ? 'primary' : 'danger',
                                  successMsg: u.blocked ? 'User unblocked' : 'User blocked',
                                })
                              }
                              className={`rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                                u.blocked
                                  ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
                                  : 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-400'
                              }`}
                              title={u.blocked ? 'Unblock' : 'Block'}
                            >
                              <Ban className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* User Detail Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="card-surface w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {selectedUser.fullName}
                </h3>
                <p className="text-xs text-slate-500">{selectedUser.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                <span className="text-slate-500">Role</span>
                <span className="font-semibold text-slate-900 dark:text-white">{selectedUser.role}</span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                <span className="text-slate-500">Account Type</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {selectedUser.demoAccount ? 'Demo Account' : 'Standard Account'}
                </span>
              </div>
              {selectedUser.companyName && (
                <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span className="text-slate-500">Company</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{selectedUser.companyName}</span>
                </div>
              )}
              {selectedUser.location && (
                <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span className="text-slate-500">Location</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{selectedUser.location}</span>
                </div>
              )}
              {selectedUser.headlineOrIndustry && (
                <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span className="text-slate-500">
                    {selectedUser.role === 'RECRUITER' ? 'Industry' : 'Headline'}
                  </span>
                  <span className="max-w-[200px] truncate font-semibold text-slate-900 dark:text-white">
                    {selectedUser.headlineOrIndustry}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Registered</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {formatDate(selectedUser.createdAt)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.title}
        message={confirmAction?.message}
        confirmLabel={confirmAction?.confirmLabel}
        variant={confirmAction?.variant}
        loading={submitting}
        onConfirm={handleConfirmStatus}
        onCancel={() => setConfirmAction(null)}
      />
    </DashboardLayout>
  );
}
