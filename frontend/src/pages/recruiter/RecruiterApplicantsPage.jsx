import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  Download,
  ExternalLink,
  Mail,
  MapPin,
  Save,
  Search,
  User,
  Users,
  X,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { ApplicationStatusBadge } from '../../components/StatusBadge';
import { EmptyState } from '../../components/EmptyState';
import { applicationService, jobService, profileService } from '../../services/jobTrackServices';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatEnumLabel, getErrorMessage, resolveAssetUrl } from '../../utils/formatters';

const STATUS_OPTIONS = [
  'APPLIED',
  'UNDER_REVIEW',
  'SHORTLISTED',
  'INTERVIEW_SCHEDULED',
  'SELECTED',
  'REJECTED',
];

export function RecruiterApplicantsPage() {
  const { jobId } = useParams();
  const [applications, setApplications] = useState([]);
  const [jobTitle, setJobTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modals state
  const [notesDrafts, setNotesDrafts] = useState({});
  const [profileModal, setProfileModal] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [interviewModalApp, setInterviewModalApp] = useState(null);
  const [interviewForm, setInterviewForm] = useState({
    scheduledAt: '',
    durationMinutes: 45,
    interviewType: 'VIDEO',
    meetingLink: '',
    location: '',
    notes: '',
  });
  const [submittingInterview, setSubmittingInterview] = useState(false);

  const toast = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      if (jobId) {
        const [apps, job] = await Promise.all([
          applicationService.getJobApplications(jobId),
          jobService.getById(jobId),
        ]);
        setApplications(apps);
        setJobTitle(job.title);
      } else {
        const apps = await applicationService.getRecruiterApplications();
        setApplications(apps);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load applicants'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [jobId]);

  const handleStatusChange = async (appId, status) => {
    try {
      const updated = await applicationService.updateStatus(appId, { status });
      setApplications((prev) => prev.map((a) => (a.id === appId ? updated : a)));
      toast.success(`Status updated to ${formatEnumLabel(status)}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleSaveNotes = async (appId) => {
    try {
      const notes = notesDrafts[appId] ?? '';
      const updated = await applicationService.updateNotes(appId, notes);
      setApplications((prev) => prev.map((a) => (a.id === appId ? updated : a)));
      toast.success('Internal notes saved');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDownloadResume = async (app) => {
    try {
      const res = await applicationService.downloadResumeBlob(app.id);
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = app.resumeOriginalName || `${app.candidateName}-resume.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleViewCandidate = async (candidateId) => {
    setLoadingProfile(true);
    try {
      const prof = await profileService.getApplicantProfile(candidateId);
      setProfileModal(prof);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleScheduleInterview = async (e) => {
    e.preventDefault();
    if (!interviewModalApp) return;
    setSubmittingInterview(true);
    try {
      await applicationService.scheduleInterview(interviewModalApp.id, {
        ...interviewForm,
        durationMinutes: Number(interviewForm.durationMinutes) || 45,
      });
      toast.success('Interview scheduled and candidate notified!');
      setInterviewModalApp(null);
      setInterviewForm({
        scheduledAt: '',
        durationMinutes: 45,
        interviewType: 'VIDEO',
        meetingLink: '',
        location: '',
        notes: '',
      });
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmittingInterview(false);
    }
  };

  const filtered = applications.filter((a) => {
    const matchesStatus = statusFilter === 'ALL' || a.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      a.candidateName.toLowerCase().includes(q) ||
      a.candidateEmail.toLowerCase().includes(q) ||
      a.jobTitle.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <DashboardLayout
      title={jobId ? `Applicants — ${jobTitle || 'Job'}` : 'All Applicants'}
      subtitle="Review candidate profiles, download resumes, update hiring stages, and schedule interviews."
    >
      {jobId && (
        <Link
          to="/recruiter/jobs"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-400"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Manage Jobs
        </Link>
      )}

      {/* Search & Filter Toolbar */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search candidate name, email, or job title..."
            className="input-field pl-10"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-full sm:w-52"
        >
          <option value="ALL">All Statuses ({applications.length})</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {formatEnumLabel(st)}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card-surface h-44 animate-pulse p-6" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching applicants"
          description="Applicants will appear here as candidates apply to your active job listings."
        />
      ) : (
        <div className="space-y-5">
          {filtered.map((app) => {
            const noteVal = notesDrafts[app.id] !== undefined ? notesDrafts[app.id] : app.recruiterNotes || '';
            return (
              <div key={app.id} className="card-surface p-6">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                        {app.candidateName}
                      </h3>
                      <ApplicationStatusBadge status={app.status} />
                    </div>
                    <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                      Applied for: {app.jobTitle} • {formatDate(app.appliedAt)}
                    </p>
                    {app.candidateHeadline && (
                      <p className="text-sm text-slate-600 dark:text-slate-300">{app.candidateHeadline}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Mail className="h-3.5 w-3.5" /> {app.candidateEmail}
                      </span>
                      {app.candidateLocation && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" /> {app.candidateLocation}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={loadingProfile}
                      onClick={() => handleViewCandidate(app.candidateId)}
                      className="btn-secondary px-3 py-2 text-xs"
                    >
                      <User className="h-3.5 w-3.5" /> Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadResume(app)}
                      className="btn-secondary px-3 py-2 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" /> Resume
                    </button>
                    <button
                      type="button"
                      onClick={() => setInterviewModalApp(app)}
                      className="btn-primary px-3 py-2 text-xs"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" /> Schedule Interview
                    </button>
                  </div>
                </div>

                {app.coverLetter && (
                  <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                    <span className="font-bold text-slate-700 dark:text-slate-200">Cover Letter: </span>
                    {app.coverLetter}
                  </div>
                )}

                {/* Status Control + Internal Notes */}
                <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 dark:border-slate-800 lg:grid-cols-12">
                  <div className="flex flex-wrap items-center gap-2 lg:col-span-5">
                    <select
                      value={app.status}
                      onChange={(e) => handleStatusChange(app.id, e.target.value)}
                      className="input-field w-auto flex-1 text-xs"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {formatEnumLabel(st)}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleStatusChange(app.id, 'SHORTLISTED')}
                      className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                    >
                      <Check className="h-3.5 w-3.5" /> Shortlist
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStatusChange(app.id, 'REJECTED')}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-400"
                    >
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>

                  <div className="flex items-center gap-2 lg:col-span-7">
                    <input
                      type="text"
                      value={noteVal}
                      onChange={(e) => setNotesDrafts((prev) => ({ ...prev, [app.id]: e.target.value }))}
                      placeholder="Add internal recruiter notes (private to your team)..."
                      className="input-field text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveNotes(app.id)}
                      className="btn-secondary shrink-0 px-3 py-2 text-xs"
                    >
                      <Save className="h-3.5 w-3.5" /> Save Note
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Candidate Profile Modal */}
      {profileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="card-surface max-h-[85vh] w-full max-w-2xl overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-3.5">
                {profileModal.profilePictureUrl ? (
                  <img
                    src={resolveAssetUrl(profileModal.profilePictureUrl)}
                    alt={profileModal.fullName}
                    className="h-14 w-14 rounded-2xl object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 font-display text-lg font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    {profileModal.fullName?.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {profileModal.fullName}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {profileModal.headline || profileModal.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfileModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-5 text-sm">
              {profileModal.summary && (
                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-400">Summary</h4>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">{profileModal.summary}</p>
                </div>
              )}

              {profileModal.skills?.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-400">Skills</h4>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {profileModal.skills.map((s) => (
                      <span
                        key={s.name}
                        className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                      >
                        {s.name} ({s.proficiency})
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {profileModal.experiences?.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-400">Experience</h4>
                  <div className="mt-2 space-y-2.5">
                    {profileModal.experiences.map((ex, idx) => (
                      <div key={idx} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                        <p className="font-bold text-slate-900 dark:text-white">
                          {ex.jobTitle} — {ex.companyName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {ex.startDate || ''} to {ex.current ? 'Present' : ex.endDate || ''}
                        </p>
                        {ex.description && <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{ex.description}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {profileModal.educations?.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-400">Education</h4>
                  <div className="mt-2 space-y-2">
                    {profileModal.educations.map((ed, idx) => (
                      <div key={idx} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                        <p className="font-bold text-slate-900 dark:text-white">
                          {ed.degree} {ed.fieldOfStudy ? `in ${ed.fieldOfStudy}` : ''}
                        </p>
                        <p className="text-xs text-slate-500">{ed.institution}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-4 pt-2 text-xs">
                {profileModal.linkedinUrl && (
                  <a href={profileModal.linkedinUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline">
                    LinkedIn <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {profileModal.portfolioUrl && (
                  <a href={profileModal.portfolioUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline">
                    Portfolio <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {profileModal.githubUrl && (
                  <a href={profileModal.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline">
                    GitHub <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Interview Modal */}
      {interviewModalApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="card-surface w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Schedule Interview
                </h3>
                <p className="text-xs text-slate-500">
                  {interviewModalApp.candidateName} — {interviewModalApp.jobTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInterviewModalApp(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleScheduleInterview} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Date & Time *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={interviewForm.scheduledAt}
                  onChange={(e) => setInterviewForm((p) => ({ ...p, scheduledAt: e.target.value }))}
                  className="input-field"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Interview Type
                  </label>
                  <select
                    value={interviewForm.interviewType}
                    onChange={(e) => setInterviewForm((p) => ({ ...p, interviewType: e.target.value }))}
                    className="input-field"
                  >
                    <option value="VIDEO">Video Call</option>
                    <option value="TECHNICAL">Technical Round</option>
                    <option value="PHONE">Phone Screen</option>
                    <option value="ONSITE">Onsite</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Duration (min)
                  </label>
                  <input
                    type="number"
                    min="15"
                    step="15"
                    value={interviewForm.durationMinutes}
                    onChange={(e) => setInterviewForm((p) => ({ ...p, durationMinutes: e.target.value }))}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Meeting Link (or Room Location)
                </label>
                <input
                  type="text"
                  value={interviewForm.meetingLink}
                  onChange={(e) => setInterviewForm((p) => ({ ...p, meetingLink: e.target.value }))}
                  placeholder="https://meet.google.com/..."
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Notes for Candidate
                </label>
                <textarea
                  rows={3}
                  value={interviewForm.notes}
                  onChange={(e) => setInterviewForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Agenda, interviewers, or preparation tips..."
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setInterviewModalApp(null)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submittingInterview} className="btn-primary">
                  {submittingInterview ? 'Scheduling...' : 'Send Invite'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
