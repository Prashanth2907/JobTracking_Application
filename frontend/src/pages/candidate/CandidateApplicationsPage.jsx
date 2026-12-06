import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, Download, ExternalLink, FileText, MapPin } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { ApplicationStatusBadge } from '../../components/StatusBadge';
import { EmptyState } from '../../components/EmptyState';
import { applicationService } from '../../services/jobTrackServices';
import { useToast } from '../../context/ToastContext';
import {
  APPLICATION_STATUS_META,
  formatDate,
  formatDateTime,
  formatEnumLabel,
  getErrorMessage,
} from '../../utils/formatters';

const PIPELINE_STEPS = [
  { key: 'APPLIED', label: 'Applied' },
  { key: 'UNDER_REVIEW', label: 'Under Review' },
  { key: 'SHORTLISTED', label: 'Shortlisted' },
  { key: 'INTERVIEW_SCHEDULED', label: 'Interview' },
  { key: 'SELECTED', label: 'Selected' },
];

export function CandidateApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const toast = useToast();

  useEffect(() => {
    applicationService
      .getMyApplications()
      .then(setApplications)
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load applications')))
      .finally(() => setLoading(false));
  }, []);

  const handleDownloadResume = async (app) => {
    try {
      const res = await applicationService.downloadResumeBlob(app.id);
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = app.resumeOriginalName || 'resume.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to download resume'));
    }
  };

  const filtered =
    statusFilter === 'ALL' ? applications : applications.filter((a) => a.status === statusFilter);

  return (
    <DashboardLayout
      title="Application Tracker"
      subtitle="Monitor real-time hiring progress, recruiter decisions, and scheduled interviews."
    >
      {/* Status Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {['ALL', 'APPLIED', 'UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'SELECTED', 'REJECTED'].map(
          (st) => {
            const active = statusFilter === st;
            const count =
              st === 'ALL' ? applications.length : applications.filter((a) => a.status === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {st === 'ALL' ? 'All' : APPLICATION_STATUS_META[st]?.label} ({count})
              </button>
            );
          }
        )}
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card-surface h-40 animate-pulse p-6" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No applications in this stage"
          description="Apply to open positions on the job board and track every update right here."
          action={
            <Link to="/jobs" className="btn-primary">
              Browse Open Jobs
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          {filtered.map((app) => {
            const currentStep = APPLICATION_STATUS_META[app.status]?.step ?? 0;
            const isRejected = app.status === 'REJECTED';

            return (
              <div key={app.id} className="card-surface p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <Link
                        to={`/jobs/${app.jobId}`}
                        className="font-display text-lg font-bold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
                      >
                        {app.jobTitle}
                      </Link>
                      <ApplicationStatusBadge status={app.status} />
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">{app.companyName}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" /> {app.jobLocation}
                      </span>
                      <span>•</span>
                      <span>{formatEnumLabel(app.workMode)}</span>
                      <span>•</span>
                      <span>Applied {formatDate(app.appliedAt)}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownloadResume(app)}
                      className="btn-secondary px-3 py-2 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" /> Resume
                    </button>
                    <Link to={`/jobs/${app.jobId}`} className="btn-secondary px-3 py-2 text-xs">
                      <ExternalLink className="h-3.5 w-3.5" /> View Job
                    </Link>
                  </div>
                </div>

                {/* Interactive Pipeline Progress */}
                {!isRejected && (
                  <div className="mt-6 grid grid-cols-5 gap-2">
                    {PIPELINE_STEPS.map((step, idx) => {
                      const reached = currentStep >= idx + 1;
                      return (
                        <div key={step.key} className="flex flex-col">
                          <div
                            className={`h-2 rounded-full transition-all ${
                              reached
                                ? 'bg-gradient-to-r from-indigo-600 to-violet-600'
                                : 'bg-slate-200 dark:bg-slate-800'
                            }`}
                          />
                          <span
                            className={`mt-1.5 text-[11px] font-semibold ${
                              reached
                                ? 'text-indigo-700 dark:text-indigo-400'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {app.coverLetter && (
                  <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">Cover Letter: </span>
                    {app.coverLetter}
                  </div>
                )}

                {app.interviews?.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {app.interviews.map((iv) => (
                      <div
                        key={iv.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-violet-200 bg-violet-50/70 px-4 py-3 text-xs dark:border-violet-800 dark:bg-violet-950/30"
                      >
                        <div className="flex items-center gap-2 font-semibold text-violet-900 dark:text-violet-200">
                          <CalendarClock className="h-4 w-4 text-violet-600" />
                          <span>
                            {formatEnumLabel(iv.interviewType)} Interview: {formatDateTime(iv.scheduledAt)} (
                            {iv.durationMinutes} min)
                          </span>
                        </div>
                        {iv.meetingLink && (
                          <a
                            href={iv.meetingLink}
                            target="_blank"
                            rel="noreferrer"
                            className="font-bold text-indigo-600 underline dark:text-indigo-400"
                          >
                            Join Meeting
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
