import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { JobCard } from '../../components/JobCard';
import { JobCardSkeleton } from '../../components/Skeletons';
import { EmptyState } from '../../components/EmptyState';
import { savedJobService } from '../../services/jobTrackServices';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/formatters';

export function CandidateSavedJobsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState(null);
  const toast = useToast();

  useEffect(() => {
    savedJobService
      .getAll()
      .then(setItems)
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load saved jobs')))
      .finally(() => setLoading(false));
  }, []);

  const handleRemove = async (job) => {
    setRemovingId(job.id);
    try {
      await savedJobService.remove(job.id);
      setItems((prev) => prev.filter((item) => item.job.id !== job.id));
      toast.info('Removed from saved jobs');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <DashboardLayout
      title="Saved Jobs"
      subtitle="Review bookmarked roles and apply whenever you are ready."
    >
      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <JobCardSkeleton key={i} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved jobs yet"
          description="Bookmark interesting opportunities while browsing to keep them handy."
          action={
            <Link to="/jobs" className="btn-primary">
              Explore Open Roles
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <JobCard
              key={item.savedId}
              job={item.job}
              onToggleSave={handleRemove}
              saving={removingId === item.job.id}
            />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
