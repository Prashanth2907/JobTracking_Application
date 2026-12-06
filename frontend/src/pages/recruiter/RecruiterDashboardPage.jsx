import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  PlusCircle,
  Sparkles,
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
import { ApplicationStatusBadge } from '../../components/StatusBadge';
import { StatCardSkeleton } from '../../components/Skeletons';
import { dashboardService } from '../../services/jobTrackServices';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatEnumLabel, getErrorMessage, timeAgo } from '../../utils/formatters';

const PIE_COLORS = ['#64748B', '#F59E0B', '#4F46E5', '#8B5CF6', '#10B981', '#F43F5E'];

export function RecruiterDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const toast = useToast();

  useEffect(() => {
    dashboardService
      .getRecruiterDashboard()
      .then(setData)
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load recruiter analytics')))
      .finally(() => setLoading(false));
  }, []);

  const statusChartData = data
    ? Object.entries(data.applicationsByStatus || {})
        .filter(([, v]) => v > 0)
        .map(([k, v]) => ({ name: formatEnumLabel(k), value: v }))
    : [];

  return (
    <DashboardLayout
      title={`Welcome, ${user?.fullName?.split(' ')[0] || 'Recruiter'}`}
      subtitle={`${user?.companyName || 'Recruiting Console'} — Manage openings, review talent, and track pipeline metrics.`}
    >
      {/* Quick Action Banner */}
      <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 p-6 text-white shadow-lg sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-100">
            <Sparkles className="h-4 w-4" /> Hiring Overview
          </div>
          <h2 className="mt-1 font-display text-xl font-bold">
            {data?.activeJobListings ?? 0} Active Roles • {data?.totalApplicants ?? 0} Total Applicants
          </h2>
          <p className="mt-1 text-xs text-indigo-100">
            Keep momentum high by reviewing new applicants and scheduling interviews promptly.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/recruiter/jobs/new"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-indigo-700 shadow-sm hover:bg-indigo-50"
          >
            <PlusCircle className="h-4 w-4" /> Post New Job
          </Link>
          <Link
            to="/recruiter/applicants"
            className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
          >
            <Users className="h-4 w-4" /> Review Applicants
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
        ) : (
          <>
            <Link to="/recruiter/jobs" className="card-surface p-5 hover:border-indigo-300">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Jobs Posted</span>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <Briefcase className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
                {data?.totalJobsPosted ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">All time listings</p>
            </Link>

            <Link to="/recruiter/jobs" className="card-surface p-5 hover:border-emerald-300">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Active Job Listings</span>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
                {data?.activeJobListings ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Accepting applicants</p>
            </Link>

            <Link to="/recruiter/applicants" className="card-surface p-5 hover:border-violet-300">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Applicants</span>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400">
                  <Users className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
                {data?.totalApplicants ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {data?.interviewScheduledCount ?? 0} interviews scheduled
              </p>
            </Link>

            <Link to="/recruiter/applicants" className="card-surface p-5 hover:border-amber-300">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Shortlisted</span>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                  <Sparkles className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
                {data?.shortlistedCandidates ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {data?.selectedCount ?? 0} offers selected
              </p>
            </Link>
          </>
        )}
      </div>

      {/* Charts */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="card-surface p-6 lg:col-span-7">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">Applicants per Job</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Candidate volume across your recent listings</p>
          <div className="mt-5 h-64">
            {data?.applicantsPerJob?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.applicantsPerJob} margin={{ top: 10, right: 10, left: -20, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.4} />
                  <XAxis dataKey="jobTitle" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="applicants" fill="#4F46E5" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                Post a job to see applicant analytics.
              </div>
            )}
          </div>
        </div>

        <div className="card-surface p-6 lg:col-span-5">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">Pipeline Distribution</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Applicants by current hiring stage</p>
          <div className="mt-5 h-64">
            {statusChartData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                  >
                    {statusChartData.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                No applications received yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Applications */}
      <div className="card-surface mt-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">Recent Applications</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Latest candidates who applied to your openings</p>
          </div>
          <Link to="/recruiter/applicants" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            Manage all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
          {!data?.recentApplications?.length ? (
            <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No candidates have applied to your jobs yet.
            </div>
          ) : (
            data.recentApplications.map((app) => (
              <div key={app.id} className="flex flex-wrap items-center justify-between gap-4 py-3.5">
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{app.candidateName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Applied for <span className="font-semibold text-slate-700 dark:text-slate-300">{app.jobTitle}</span> •{' '}
                    {timeAgo(app.appliedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <ApplicationStatusBadge status={app.status} />
                  <Link to={`/recruiter/jobs/${app.jobId}/applicants`} className="btn-secondary px-3 py-1.5 text-xs">
                    Review
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
