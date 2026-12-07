import { useEffect, useState } from 'react';
import {
  Briefcase,
  Check,
  Eye,
  MapPin,
  Power,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { EmptyState } from '../../components/EmptyState';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { JobApprovalBadge, WorkModeBadge } from '../../components/StatusBadge';
import { adminService } from '../../services/jobTrackServices';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDate, formatEnumLabel, formatSalary, getErrorMessage } from '../../utils/formatters';

export function AdminJobsPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [approvalFilter, setApprovalFilter] = useState('');
  const [keyword, setKeyword] = useState('');
  const [reviewJob, setReviewJob] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectNotes, setRejectNotes] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const debouncedKeyword = useDebounce(keyword, 300);
  const toast = useToast();

  const loadJobs = async () => {
    setLoading(true);
    try {
      const params = {};
      if (approvalFilter) params.approvalStatus = approvalFilter;
      if (debouncedKeyword.trim()) params.keyword = debouncedKeyword.trim();
      const list = await adminService.getJobs(params);
      setJobs(list);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load jobs'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, [approvalFilter, debouncedKeyword]);

  const handleApprove = async (job) => {
    try {
      const updated = await adminService.moderateJob(job.id, {
        approvalStatus: 'APPROVED',
        moderationNotes: 'Approved by administrator',
      });
      setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
      toast.success(`Approved "${job.title}"`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setSubmitting(true);
    try {
      const updated = await adminService.moderateJob(rejectTarget.id, {
        approvalStatus: 'REJECTED',
        moderationNotes: rejectNotes.trim() || 'Rejected by administrator during moderation',
      });
      setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
      toast.info(`Rejected "${rejectTarget.title}"`);
      setRejectTarget(null);
      setRejectNotes('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (job) => {
    try {
      const updated = await adminService.toggleJobActive(job.id, !job.active);
      setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
      toast.success(updated.active ? 'Job activated' : 'Job deactivated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await adminService.deleteJob(deleteTarget.id);
      setJobs((prev) => prev.filter((j) => j.id !== deleteTarget.id));
      toast.success('Job posting removed');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Job Moderation & Listings"
      subtitle="Review all employer job postings, approve or reject submissions, and remove inappropriate listings."
    >
      {/* Filters */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Search job title, company, or location..."
            className="input-field pl-10"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { value: '', label: 'All' },
            { value: 'PENDING', label: 'Pending Review' },
            { value: 'APPROVED', label: 'Approved' },
            { value: 'REJECTED', label: 'Rejected' },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setApprovalFilter(tab.value)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                approvalFilter === tab.value
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card-surface h-32 animate-pulse p-6" />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No jobs found"
          description="No job postings match the current moderation filter."
        />
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => (
            <div key={job.id} className="card-surface p-6">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {job.title}
                    </h3>
                    <JobApprovalBadge status={job.approvalStatus} />
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        job.active
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {job.active ? 'Active' : 'Inactive'}
                    </span>
                    {job.demoJob && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                        Demo Listing
                      </span>
                    )}
                    <WorkModeBadge mode={job.workMode} />
                  </div>

                  <p className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{job.companyName}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {job.location}
                    </span>
                    <span>•</span>
                    <span>{formatEnumLabel(job.employmentType)}</span>
                    <span>•</span>
                    <span>{formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency)}</span>
                    <span>•</span>
                    <span>Posted {formatDate(job.createdAt)}</span>
                  </p>

                  {job.moderationNotes && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Note: {job.moderationNotes}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setReviewJob(job)}
                    className="btn-secondary px-3 py-2 text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" /> Review
                  </button>

                  {job.approvalStatus !== 'APPROVED' && (
                    <button
                      type="button"
                      onClick={() => handleApprove(job)}
                      className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                    >
                      <Check className="h-3.5 w-3.5" /> Approve
                    </button>
                  )}

                  {job.approvalStatus !== 'REJECTED' && (
                    <button
                      type="button"
                      onClick={() => setRejectTarget(job)}
                      className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                    >
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleToggleActive(job)}
                    className="btn-secondary px-3 py-2 text-xs"
                  >
                    <Power className={`h-3.5 w-3.5 ${job.active ? 'text-emerald-600' : 'text-slate-400'}`} />
                    {job.active ? 'Deactivate' : 'Activate'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(job)}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Review Job Details Modal */}
      {reviewJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="card-surface max-h-[85vh] w-full max-w-2xl overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">{reviewJob.title}</h3>
                <p className="text-xs text-slate-500">
                  {reviewJob.companyName} • Posted by {reviewJob.recruiterName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewJob(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-4 text-sm text-slate-600 dark:text-slate-300">
              <p className="whitespace-pre-line">{reviewJob.description}</p>
              {reviewJob.requiredSkills?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {reviewJob.requiredSkills.map((sk) => (
                    <span
                      key={sk}
                      className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="card-surface w-full max-w-md p-6 shadow-2xl">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Reject Job Posting
            </h3>
            <p className="mt-1 text-xs text-slate-500">{rejectTarget.title}</p>
            <form onSubmit={handleRejectSubmit} className="mt-4 space-y-4">
              <textarea
                rows={3}
                value={rejectNotes}
                onChange={(e) => setRejectNotes(e.target.value)}
                placeholder="Optional reason for rejecting this listing..."
                className="input-field"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setRejectTarget(null)} className="btn-secondary">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
                >
                  {submitting ? 'Rejecting...' : 'Confirm Reject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Job Posting"
        message={`Permanently delete "${deleteTarget?.title}"? Use this for fraudulent or inappropriate listings.`}
        confirmLabel="Remove Job"
        loading={submitting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
