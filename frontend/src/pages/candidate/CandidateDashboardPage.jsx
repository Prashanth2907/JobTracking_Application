import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  CalendarClock,
  CheckCircle2,
  Compass,
  FileText,
  Sparkles,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { ApplicationStatusBadge } from '../../components/StatusBadge';
import { StatCardSkeleton } from '../../components/Skeletons';
import { dashboardService } from '../../services/jobTrackServices';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatEnumLabel, getErrorMessage, timeAgo } from '../../utils/formatters';

export function CandidateDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const toast = useToast();

  useEffect(() => {
    dashboardService
      .getCandidateDashboard()
      .then(setData)
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load dashboard')))
      .finally(() => setLoading(false));
  }, []);

  const chartData = data
    ? Object.entries(data.statusBreakdown || {}).map(([key, count]) => ({
        status: formatEnumLabel(key),
        count,
      }))
    : [];

  return (
    <DashboardLayout
      title={`Welcome back, ${user?.fullName?.split(' ')[0] || 'Candidate'}`}
      subtitle="Track your job search momentum, applications, and upcoming interviews."
    >
      {/* Profile Completion Banner */}
      {!loading && data && (
        <div className="mb-6 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 p-6 text-white shadow-lg">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="max-w-xl">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-100">
                <Sparkles className="h-4 w-4" /> Profile Strength
              </div>
              <h2 className="mt-1 font-display text-xl font-bold">
                Your profile is {data.profileCompletionPercentage}% complete
              </h2>
              <p className="mt-1 text-xs text-indigo-100">
                {data.profileCompletionPercentage < 100
                  ? 'Add skills, experience, and a PDF resume to stand out to recruiters.'
                  : 'Your profile is 100% ready for recruiters!'}
              </p>
              <div className="mt-3 h-2.5 w-full max-w-md overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-white transition-all duration-500"
                  style={{ width: `${data.profileCompletionPercentage}%` }}
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                to="/candidate/profile"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-indigo-700 shadow-sm hover:bg-indigo-50"
              >
                <UserCheck className="h-4 w-4" /> Update Profile
              </Link>
              <Link
                to="/jobs"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
              >
                <Compass className="h-4 w-4" /> Browse Jobs
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
        ) : (
          <>
            <Link to="/candidate/applications" className="card-surface p-5 hover:border-indigo-300">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Applications</span>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <FileText className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
                {data?.totalApplications ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {data?.underReviewCount ?? 0} under review
              </p>
            </Link>

            <Link to="/candidate/applications" className="card-surface p-5 hover:border-emerald-300">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Shortlisted</span>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
                {(data?.shortlistedCount ?? 0) + (data?.interviewScheduledCount ?? 0) + (data?.selectedCount ?? 0)}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {data?.interviewScheduledCount ?? 0} interviews scheduled
              </p>
            </Link>

            <Link to="/candidate/applications" className="card-surface p-5 hover:border-rose-300">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Rejected</span>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
                  <XCircle className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
                {data?.rejectedCount ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Closed applications</p>
            </Link>

            <Link to="/candidate/saved" className="card-surface p-5 hover:border-violet-300">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Saved Jobs</span>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400">
                  <Bookmark className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
                {data?.savedJobsCount ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Ready to apply</p>
            </Link>
          </>
        )}
      </div>

      {/* Analytics + Upcoming Interviews */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="card-surface p-6 lg:col-span-7">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Application Pipeline Overview
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Distribution across hiring stages</p>
          <div className="mt-5 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.4} />
                <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#4F46E5" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Upcoming Interviews
            </h3>
            <Link to="/candidate/interviews" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              View all
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {!data?.upcomingInterviews?.length ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                No upcoming interviews scheduled yet.
              </div>
            ) : (
              data.upcomingInterviews.map((iv) => (
                <div key={iv.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{iv.jobTitle}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{iv.companyName}</p>
                    </div>
                    <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                      {formatEnumLabel(iv.interviewType)}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                    <CalendarClock className="h-3.5 w-3.5" />
                    {formatDateTime(iv.scheduledAt)} ({iv.durationMinutes} min)
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card-surface mt-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Recent Applications
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Latest updates from hiring teams</p>
          </div>
          <Link to="/candidate/applications" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            Track all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
          {!data?.recentApplications?.length ? (
            <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              You haven&apos;t applied to any jobs yet.{' '}
              <Link to="/jobs" className="font-semibold text-indigo-600">
                Start exploring roles
              </Link>
            </div>
          ) : (
            data.recentApplications.map((app) => (
              <div key={app.id} className="flex flex-wrap items-center justify-between gap-4 py-3.5">
                <div>
                  <Link
                    to={`/jobs/${app.jobId}`}
                    className="text-sm font-bold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
                  >
                    {app.jobTitle}
                  </Link>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {app.companyName} • Applied {timeAgo(app.appliedAt)}
                  </p>
                </div>
                <ApplicationStatusBadge status={app.status} />
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
