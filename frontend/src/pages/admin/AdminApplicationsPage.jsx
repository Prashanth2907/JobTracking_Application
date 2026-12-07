import { useEffect, useState } from 'react';
import { FileText, Mail, MapPin, Search } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { ApplicationStatusBadge } from '../../components/StatusBadge';
import { EmptyState } from '../../components/EmptyState';
import { adminService } from '../../services/jobTrackServices';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatEnumLabel, getErrorMessage } from '../../utils/formatters';

const STATUSES = [
  'APPLIED',
  'UNDER_REVIEW',
  'SHORTLISTED',
  'INTERVIEW_SCHEDULED',
  'SELECTED',
  'REJECTED',
];

export function AdminApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const toast = useToast();

  useEffect(() => {
    setLoading(true);
    const params = statusFilter ? { status: statusFilter } : {};
    adminService
      .getApplications(params)
      .then(setApplications)
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load applications')))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  const filtered = applications.filter((a) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      a.candidateName.toLowerCase().includes(q) ||
      a.candidateEmail.toLowerCase().includes(q) ||
      a.jobTitle.toLowerCase().includes(q) ||
      a.companyName.toLowerCase().includes(q)
    );
  });

  return (
    <DashboardLayout
      title="Platform Application Monitoring"
      subtitle="Monitor candidate applications and status progression across all employers."
    >
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by candidate, company, or job title..."
            className="input-field pl-10"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-full sm:w-56"
        >
          <option value="">All Statuses</option>
          {STATUSES.map((st) => (
            <option key={st} value={st}>
              {formatEnumLabel(st)}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card-surface h-20 animate-pulse p-5" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No applications found"
          description="No platform applications match your current filter criteria."
        />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-bold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Candidate</th>
                <th className="px-5 py-3.5">Job & Company</th>
                <th className="px-5 py-3.5">Location</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Applied</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((app) => (
                <tr key={app.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-4">
                    <p className="font-bold text-slate-900 dark:text-white">{app.candidateName}</p>
                    <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                      <Mail className="h-3 w-3" /> {app.candidateEmail}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-900 dark:text-white">{app.jobTitle}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{app.companyName}</p>
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" /> {app.jobLocation}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <ApplicationStatusBadge status={app.status} />
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400">
                    {formatDate(app.appliedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardLayout>
  );
}
