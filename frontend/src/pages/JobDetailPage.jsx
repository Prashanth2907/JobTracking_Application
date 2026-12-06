import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  ExternalLink,
  FileText,
  MapPin,
  Send,
  Upload,
  X,
} from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { WorkModeBadge } from '../components/StatusBadge';
import { applicationService, jobService, profileService, savedJobService } from '../services/jobTrackServices';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatEnumLabel, formatSalary, getErrorMessage, resolveAssetUrl } from '../utils/formatters';

export function JobDetailPage() {
  const { id } = useParams();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applyOpen, setApplyOpen] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [profileResumeName, setProfileResumeName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [savingBookmark, setSavingBookmark] = useState(false);

  const { isAuthenticated, isCandidate } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await jobService.getById(id);
        setJob(res);
        if (isAuthenticated && isCandidate) {
          try {
            const prof = await profileService.getProfile();
            if (prof?.resumeOriginalName) setProfileResumeName(prof.resumeOriginalName);
          } catch {
            // ignore
          }
        }
      } catch (err) {
        toast.error(getErrorMessage(err, 'Job listing not found'));
        navigate('/jobs');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, isAuthenticated, isCandidate]);

  const handleToggleSave = async () => {
    if (!isAuthenticated) {
      toast.info('Please sign in as a candidate to save jobs');
      navigate('/login');
      return;
    }
    if (!isCandidate) {
      toast.warning('Only candidates can save jobs');
      return;
    }
    setSavingBookmark(true);
    try {
      if (job.savedByCurrentUser) {
        await savedJobService.remove(job.id);
        toast.info('Removed from saved jobs');
      } else {
        await savedJobService.save(job.id);
        toast.success('Job saved!');
      }
      setJob((prev) => ({ ...prev, savedByCurrentUser: !prev.savedByCurrentUser }));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingBookmark(false);
    }
  };

  const openApplyModal = () => {
    if (!isAuthenticated) {
      toast.info('Please sign in as a candidate to apply');
      navigate('/login');
      return;
    }
    if (!isCandidate) {
      toast.warning('Recruiter accounts cannot submit job applications');
      return;
    }
    setApplyOpen(true);
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (!resumeFile && !profileResumeName) {
      toast.error('Please upload a PDF resume to submit your application');
      return;
    }
    setSubmitting(true);
    try {
      await applicationService.apply({
        jobId: job.id,
        coverLetter,
        resumeFile,
      });
      toast.success('Application submitted! Track your status in My Applications.');
      setJob((prev) => ({
        ...prev,
        appliedByCurrentUser: true,
        applicantsCount: (prev.applicantsCount || 0) + 1,
      }));
      setApplyOpen(false);
      setCoverLetter('');
      setResumeFile(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-5xl px-4 py-12">
          <div className="card-surface h-96 animate-pulse p-8" />
        </div>
      </PublicLayout>
    );
  }

  if (!job) return null;

  const logoUrl = resolveAssetUrl(job.companyLogoUrl);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/jobs"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-400"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Job Board
        </Link>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Main Job Details */}
          <div className="space-y-6 lg:col-span-8">
            <div className="card-surface p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  {logoUrl ? (
                    <img src={logoUrl} alt={job.companyName} className="h-14 w-14 rounded-2xl object-cover" />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 font-display text-lg font-bold text-white">
                      {job.companyName.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                      {job.title}
                    </h1>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Building2 className="h-4 w-4 text-indigo-500" /> {job.companyName}
                      </span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-4 w-4 text-slate-400" /> {job.location}
                      </span>
                    </div>
                  </div>
                </div>

                {job.appliedByCurrentUser && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" /> Applied
                  </span>
                )}
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <WorkModeBadge mode={job.workMode} />
                <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {formatEnumLabel(job.employmentType)}
                </span>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {formatEnumLabel(job.experienceLevel)} Level
                </span>
                <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300">
                  {job.category}
                </span>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60 sm:grid-cols-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-400">Salary Range</p>
                  <p className="mt-1 flex items-center gap-1 text-sm font-bold text-slate-900 dark:text-white">
                    <DollarSign className="h-4 w-4 text-emerald-500" />
                    {formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-400">Posted Date</p>
                  <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                    <Clock className="h-4 w-4 text-slate-400" />
                    {formatDate(job.createdAt)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-400">Deadline</p>
                  <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    {formatDate(job.applicationDeadline)}
                  </p>
                </div>
              </div>

              <div className="mt-7 space-y-6">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">About the Role</h2>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {job.description}
                  </p>
                </div>

                {job.responsibilities && (
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      Key Responsibilities
                    </h2>
                    <ul className="mt-2 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                      {job.responsibilities.split('\n').filter(Boolean).map((line, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {job.requirements && (
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Requirements</h2>
                    <ul className="mt-2 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                      {job.requirements.split('\n').filter(Boolean).map((line, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-600" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {job.requiredSkills?.length > 0 && (
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      Required Skills
                    </h2>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {job.requiredSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Action Sidebar */}
          <div className="space-y-5 lg:col-span-4">
            <div className="card-surface sticky top-24 p-6">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Interested in this role?
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {job.applicantsCount} {job.applicantsCount === 1 ? 'candidate has' : 'candidates have'} applied so far.
              </p>

              <div className="mt-5 space-y-3">
                {job.appliedByCurrentUser ? (
                  <Link to="/candidate/applications" className="btn-primary w-full py-3">
                    <CheckCircle2 className="h-4 w-4" /> View Application Status
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled={!job.active}
                    onClick={openApplyModal}
                    className="btn-primary w-full py-3"
                  >
                    <Send className="h-4 w-4" /> {job.active ? 'Apply Now' : 'Applications Closed'}
                  </button>
                )}

                <button
                  type="button"
                  disabled={savingBookmark}
                  onClick={handleToggleSave}
                  className="btn-secondary w-full py-2.5"
                >
                  <Bookmark className={`h-4 w-4 ${job.savedByCurrentUser ? 'fill-indigo-600 text-indigo-600' : ''}`} />
                  {job.savedByCurrentUser ? 'Saved to Shortlist' : 'Save for Later'}
                </button>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Company Info</h4>
                <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">{job.companyName}</p>
                {job.companyIndustry && (
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    <Briefcase className="mr-1 inline h-3.5 w-3.5" />
                    {job.companyIndustry}
                  </p>
                )}
                {job.companyWebsite && (
                  <a
                    href={job.companyWebsite}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Visit Company Website <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Apply Modal */}
      {applyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="card-surface w-full max-w-lg p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Apply for {job.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{job.companyName} • {job.location}</p>
              </div>
              <button
                type="button"
                onClick={() => setApplyOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleApplySubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Resume (PDF, max 5MB)
                </label>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-5 text-center transition-colors hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-800/40">
                  <Upload className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                  <span className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {resumeFile
                      ? resumeFile.name
                      : profileResumeName
                        ? `Upload new PDF or leave empty to use "${profileResumeName}"`
                        : 'Click to upload your PDF resume'}
                  </span>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    className="hidden"
                    onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                  />
                </label>
                {profileResumeName && !resumeFile && (
                  <p className="mt-1.5 flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                    <FileText className="h-3.5 w-3.5" /> Profile resume ready: {profileResumeName}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Cover Letter (Optional)
                </label>
                <textarea
                  rows={5}
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  placeholder="Highlight relevant achievements, projects, or why you are excited about this role..."
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setApplyOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn-primary">
                  <Send className="h-4 w-4" />
                  {submitting ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PublicLayout>
  );
}
