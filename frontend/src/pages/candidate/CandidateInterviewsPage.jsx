import { useEffect, useState } from 'react';
import { CalendarClock, ExternalLink, MapPin, Video } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { EmptyState } from '../../components/EmptyState';
import { applicationService } from '../../services/jobTrackServices';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatEnumLabel, getErrorMessage } from '../../utils/formatters';

export function CandidateInterviewsPage() {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    applicationService
      .getMyInterviews()
      .then(setInterviews)
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load interviews')))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout
      title="My Interviews"
      subtitle="View scheduled interview times, meeting links, and recruiter instructions."
    >
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="card-surface h-32 animate-pulse p-6" />
          ))}
        </div>
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No interviews scheduled yet"
          description="When a recruiter schedules an interview for your application, it will appear here."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {interviews.map((iv) => (
            <div key={iv.id} className="card-surface p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {iv.jobTitle}
                  </h3>
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{iv.companyName}</p>
                </div>
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {formatEnumLabel(iv.status)}
                </span>
              </div>

              <div className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <p className="flex items-center gap-2 font-semibold text-indigo-600 dark:text-indigo-400">
                  <CalendarClock className="h-4 w-4" />
                  {formatDateTime(iv.scheduledAt)} ({iv.durationMinutes} minutes)
                </p>
                <p className="flex items-center gap-2">
                  <Video className="h-4 w-4 text-slate-400" />
                  Type: {formatEnumLabel(iv.interviewType)}
                </p>
                {iv.location && (
                  <p className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    Location: {iv.location}
                  </p>
                )}
              </div>

              {iv.notes && (
                <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                  {iv.notes}
                </p>
              )}

              {iv.meetingLink && (
                <a
                  href={iv.meetingLink}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary mt-4 w-full text-xs"
                >
                  Open Meeting Link <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
