import { useEffect, useState } from 'react';
import { CalendarClock, ExternalLink, Video } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { EmptyState } from '../../components/EmptyState';
import { applicationService } from '../../services/jobTrackServices';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatEnumLabel, getErrorMessage } from '../../utils/formatters';

export function RecruiterInterviewsPage() {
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

  const handleStatusUpdate = async (interviewId, status) => {
    try {
      const updated = await applicationService.updateInterviewStatus(interviewId, status);
      setInterviews((prev) => prev.map((iv) => (iv.id === interviewId ? updated : iv)));
      toast.success(`Interview marked as ${formatEnumLabel(status)}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="Scheduled Interviews"
      subtitle="Track upcoming candidate interviews and update completion statuses."
    >
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="card-surface h-36 animate-pulse p-6" />
          ))}
        </div>
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No interviews scheduled"
          description="Open any applicant in Applicants Management to schedule an interview."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {interviews.map((iv) => (
            <div key={iv.id} className="card-surface p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {iv.candidateName}
                  </h3>
                  <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">{iv.jobTitle}</p>
                </div>
                <select
                  value={iv.status}
                  onChange={(e) => handleStatusUpdate(iv.id, e.target.value)}
                  className="input-field w-36 py-1.5 text-xs"
                >
                  <option value="SCHEDULED">Scheduled</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="RESCHEDULED">Rescheduled</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>

              <div className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <p className="flex items-center gap-2 font-semibold">
                  <CalendarClock className="h-4 w-4 text-indigo-500" />
                  {formatDateTime(iv.scheduledAt)} ({iv.durationMinutes} min)
                </p>
                <p className="flex items-center gap-2">
                  <Video className="h-4 w-4 text-slate-400" />
                  {formatEnumLabel(iv.interviewType)}
                </p>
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
                  className="btn-secondary mt-4 w-full text-xs"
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
