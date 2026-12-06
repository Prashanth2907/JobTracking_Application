import { Link } from 'react-router-dom';
import { Bookmark, Building2, CheckCircle2, Clock, DollarSign, MapPin } from 'lucide-react';
import { WorkModeBadge } from './StatusBadge';
import { formatEnumLabel, formatSalary, resolveAssetUrl, timeAgo } from '../utils/formatters';

export function JobCard({ job, onToggleSave, showSaveButton = true, saving = false }) {
  const logoUrl = resolveAssetUrl(job.companyLogoUrl);
  const initials = (job.companyName || 'JT').slice(0, 2).toUpperCase();

  return (
    <div className="card-surface group flex flex-col justify-between p-6 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-card dark:hover:border-indigo-800/70">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={job.companyName}
                className="h-12 w-12 shrink-0 rounded-xl border border-slate-100 object-cover dark:border-slate-800"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/15 to-violet-500/15 font-display text-sm font-bold text-indigo-700 dark:from-indigo-500/25 dark:to-violet-500/25 dark:text-indigo-300">
                {initials}
              </div>
            )}
            <div className="min-w-0">
              <Link
                to={`/jobs/${job.id}`}
                className="block truncate font-display text-base font-bold text-slate-900 transition-colors group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400"
              >
                {job.title}
              </Link>
              <div className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate">{job.companyName}</span>
              </div>
            </div>
          </div>

          {showSaveButton && onToggleSave && (
            <button
              type="button"
              disabled={saving}
              onClick={() => onToggleSave(job)}
              aria-label={job.savedByCurrentUser ? 'Remove saved job' : 'Save job'}
              className={`rounded-xl border p-2 transition-all ${
                job.savedByCurrentUser
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400'
                  : 'border-slate-200 text-slate-400 hover:border-indigo-200 hover:text-indigo-600 dark:border-slate-700 dark:hover:border-indigo-600'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${job.savedByCurrentUser ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            {job.location}
          </span>
          <span className="text-slate-300 dark:text-slate-700">•</span>
          <WorkModeBadge mode={job.workMode} />
          <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {formatEnumLabel(job.employmentType)}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {(job.requiredSkills || []).slice(0, 4).map((skill) => (
            <span
              key={skill}
              className="rounded-lg bg-indigo-50/70 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300"
            >
              {skill}
            </span>
          ))}
          {(job.requiredSkills || []).length > 4 && (
            <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              +{job.requiredSkills.length - 4}
            </span>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-1 text-sm font-bold text-slate-900 dark:text-white">
            <DollarSign className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency)}</span>
          </div>
          <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
            <Clock className="h-3 w-3" />
            <span>{timeAgo(job.createdAt)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {job.appliedByCurrentUser && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" /> Applied
            </span>
          )}
          <Link to={`/jobs/${job.id}`} className="btn-secondary px-3.5 py-2 text-xs">
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
}
