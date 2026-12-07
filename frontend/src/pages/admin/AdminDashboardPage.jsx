import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Clock,
  FileCheck2,
  FileText,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { ApplicationStatusBadge, JobApprovalBadge } from '../../components/StatusBadge';
import { StatCardSkeleton } from '../../components/Skeletons';
import { adminService } from '../../services/jobTrackServices';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatEnumLabel, getErrorMessage, timeAgo } from '../../utils/formatters';

const APPROVAL_COLORS = ['#F59E0B', '#10B981', '#F43F5E'];

export function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user, isDemo } = useAuth();
  const toast = useToast();

  useEffect(() => {
    adminService
      .getDashboard()
      .then(setData)
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load admin overview')))
      .finally(() => setLoading(false));
  }, []);

  const appChartData = data
    ? Object.entries(data.applicationsByStatus || {}).map(([k, v]) => ({
        status: formatEnumLabel(k),
        count: v,
      }))
    : [];

  const approvalChartData = data
    ? [
        { name: 'Pending', value: data.jobsByApprovalStatus?.PENDING || 0 },
        { name: 'Approved', value: data.jobsByApprovalStatus?.APPROVED || 0 },
        { name: 'Rejected', value: data.jobsByApprovalStatus?.REJECTED || 0 },
      ].filter((d) => d.value > 0)
    : [];

  return (
    <DashboardLayout
      title={`Admin Console — ${user?.fullName || 'Administrator'}`}
      subtitle="Platform-wide oversight of users, job moderation, and hiring activity."
    >
      {isDemo && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              <strong>Demo Administrator Mode:</strong> You can explore all platform metrics and test moderation/user toggles on <strong>Demo</strong> records. Real user accounts and production jobs are protected.
            </span>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => <StatCardSkeleton key={i} />)
        ) : (
          <>
            <Link to="/admin/users" className="card-surface p-5 hover:border-indigo-300">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Candidates</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <Users className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                {data?.totalCandidates ?? 0}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Registered talent</p>
            </Link>

            <Link to="/admin/users" className="card-surface p-5 hover:border-violet-300">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Recruiters</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400">
                  <Building2 className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                {data?.totalRecruiters ?? 0}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Hiring accounts</p>
            </Link>

            <Link to="/admin/jobs" className="card-surface p-5 hover:border-emerald-300">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Active Jobs</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <Briefcase className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                {data?.activeJobs ?? 0}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">{data?.totalJobs ?? 0} total posted</p>
            </Link>

            <Link to="/admin/jobs" className="card-surface p-5 hover:border-amber-300">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Pending Approvals</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                  <Clock className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                {data?.pendingJobApprovals ?? 0}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Awaiting review</p>
            </Link>

            <Link to="/admin/applications" className="card-surface p-5 hover:border-indigo-300">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Applications</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                  <FileText className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                {data?.totalApplications ?? 0}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Across all listings</p>
            </Link>
          </>
        )}
      </div>

      {/* Analytics Charts */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="card-surface p-6 lg:col-span-7">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Platform Applications by Status
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Live conversion funnel across all employers</p>
          <div className="mt-5 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={appChartData} margin={{ top: 10, right: 10, left: -20, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.4} />
                <XAxis dataKey="status" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#4F46E5" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-6 lg:col-span-5">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Job Moderation Breakdown
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Pending, Approved, and Rejected job listings</p>
          <div className="mt-5 h-64">
            {approvalChartData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={approvalChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={80}
                    paddingAngle={4}
                  >
                    {approvalChartData.map((_, idx) => (
                      <Cell key={idx} fill={APPROVAL_COLORS[idx % APPROVAL_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">No job data yet.</div>
            )}
          </div>
        </div>
      </div>

      {/* Pending Approvals + Recent Applications */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card-surface p-6">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
              <FileCheck2 className="h-4 w-4 text-amber-500" /> Pending Job Approvals
            </h3>
            <Link to="/admin/jobs" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              Moderate all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {!data?.pendingJobs?.length ? (
              <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No jobs currently waiting for approval.
              </p>
            ) : (
              data.pendingJobs.map((job) => (
                <div key={job.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{job.title}</p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {job.companyName} • {job.location}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <JobApprovalBadge status={job.approvalStatus} />
                    <Link to="/admin/jobs" className="btn-secondary px-2.5 py-1.5 text-xs">
                      Review
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card-surface p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Recent Platform Applications
            </h3>
            <Link to="/admin/applications" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              Monitor all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {!data?.recentApplications?.length ? (
              <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No recent applications.
              </p>
            ) : (
              data.recentApplications.map((app) => (
                <div key={app.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                      {app.candidateName}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {app.jobTitle} at {app.companyName} • {timeAgo(app.appliedAt)}
                    </p>
                  </div>
                  <ApplicationStatusBadge status={app.status} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
