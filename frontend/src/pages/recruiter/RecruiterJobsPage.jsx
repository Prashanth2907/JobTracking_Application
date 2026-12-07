import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Edit3,
  MapPin,
  PlusCircle,
  Power,
  Trash2,
  Users,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { EmptyState } from '../../components/EmptyState';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { JobApprovalBadge, WorkModeBadge } from '../../components/StatusBadge';
import { jobService } from '../../services/jobTrackServices';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatEnumLabel, formatSalary, getErrorMessage } from '../../utils/formatters';

export function RecruiterJobsPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const toast = useToast();

  useEffect(() => {
    jobService
      .getMyJobs()
      .then(setJobs)
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load your jobs')))
      .finally(() => setLoading(false));
  }, []);

  const handleToggleActive = async (job) => {
    try {
      const updated = await jobService.toggleStatus(job.id, !job.active);
      setJobs((prev) => prev.map((j) => (j.id === job.id ? updated : j)));
      toast.success(updated.active ? 'Job listing activated' : 'Job listing deactivated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await jobService.remove(deleteTarget.id);
      setJobs((prev) => prev.filter((j) => j.id !== deleteTarget.id));
      toast.success('Job listing deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title="Manage Job Listings"
      subtitle="Create, edit, activate/deactivate openings, and review applicants per role."
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {jobs.length} total {jobs.length === 1 ? 'listing' : 'listings'}
        </p>
        <Link to="/recruiter/jobs/new" className="btn-primary">
          <PlusCircle className="h-4 w-4" /> Post New Job
        </Link>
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
          title="No jobs posted yet"
          description="Publish your first job listing to start receiving qualified candidate applications."
          action={
            <Link to="/recruiter/jobs/new" className="btn-primary">
              <PlusCircle className="h-4 w-4" /> Post Your First Job
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => (
            <div key={job.id} className="card-surface p-6">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      to={`/jobs/${job.id}`}
                      className="font-display text-lg font-bold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
                    >
                      {job.title}
                    </Link>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        job.active
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {job.active ? 'Active' : 'Paused'}
                    </span>
                    <WorkModeBadge mode={job.workMode} />
                    <JobApprovalBadge status={job.approvalStatus || 'APPROVED'} />
                  </div>
                  {job.moderationNotes && (
                    <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-300">
                      Admin Note: {job.moderationNotes}
                    </p>
                  )}

                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {job.location}
                    </span>
                    <span>•</span>
                    <span>{formatEnumLabel(job.employmentType)}</span>
                    <span>•</span>
                    <span>{formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency)}</span>
                    <span>•</span>
                    <span>Deadline: {formatDate(job.applicationDeadline)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/recruiter/jobs/${job.id}/applicants`}
                    className="btn-primary px-3.5 py-2 text-xs"
                  >
                    <Users className="h-3.5 w-3.5" /> Applicants ({job.applicantsCount})
                  </Link>

                  <Link to={`/recruiter/jobs/${job.id}/edit`} className="btn-secondary px-3 py-2 text-xs">
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </Link>

                  <button
                    type="button"
                    onClick={() => handleToggleActive(job)}
                    className="btn-secondary px-3 py-2 text-xs"
                    title={job.active ? 'Deactivate listing' : 'Activate listing'}
                  >
                    <Power className={`h-3.5 w-3.5 ${job.active ? 'text-emerald-600' : 'text-slate-400'}`} />
                    {job.active ? 'Pause' : 'Activate'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(job)}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Job Listing"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? All associated applications will also be removed.`}
        confirmLabel="Delete Listing"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
