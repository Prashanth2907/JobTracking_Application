import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Filter,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { JobCard } from '../components/JobCard';
import { JobCardSkeleton } from '../components/Skeletons';
import { EmptyState } from '../components/EmptyState';
import { jobService, savedJobService } from '../services/jobTrackServices';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { getErrorMessage } from '../utils/formatters';

const INITIAL_FILTERS = {
  keyword: '',
  location: '',
  workMode: '',
  employmentType: '',
  experienceLevel: '',
  category: '',
  minSalary: '',
  maxSalary: '',
  sort: 'newest',
};

export function JobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => ({
    ...INITIAL_FILTERS,
    keyword: searchParams.get('keyword') || '',
    location: searchParams.get('location') || '',
    employmentType: searchParams.get('employmentType') || '',
    category: searchParams.get('category') || '',
    workMode: searchParams.get('workMode') || '',
  }));
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ content: [], totalElements: 0, totalPages: 0, page: 0 });
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const debouncedKeyword = useDebounce(filters.keyword, 350);
  const debouncedLocation = useDebounce(filters.location, 350);
  const { isAuthenticated, isCandidate } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const params = { page, size: 9, sort: filters.sort };
        if (debouncedKeyword.trim()) params.keyword = debouncedKeyword.trim();
        if (debouncedLocation.trim()) params.location = debouncedLocation.trim();
        if (filters.workMode) params.workMode = filters.workMode;
        if (filters.employmentType) params.employmentType = filters.employmentType;
        if (filters.experienceLevel) params.experienceLevel = filters.experienceLevel;
        if (filters.category) params.category = filters.category;
        if (filters.minSalary) params.minSalary = filters.minSalary;
        if (filters.maxSalary) params.maxSalary = filters.maxSalary;

        const res = await jobService.search(params);
        if (active) setData(res);
      } catch (err) {
        if (active) toast.error(getErrorMessage(err, 'Failed to load job listings'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [
    page,
    debouncedKeyword,
    debouncedLocation,
    filters.workMode,
    filters.employmentType,
    filters.experienceLevel,
    filters.category,
    filters.minSalary,
    filters.maxSalary,
    filters.sort,
  ]);

  const updateFilter = (key, value) => {
    setPage(0);
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    setPage(0);
    setFilters(INITIAL_FILTERS);
    setSearchParams({});
  };

  const handleToggleSave = async (job) => {
    if (!isAuthenticated) {
      toast.info('Sign in as a candidate to save jobs');
      navigate('/login');
      return;
    }
    if (!isCandidate) {
      toast.warning('Only candidates can save jobs');
      return;
    }
    setSavingId(job.id);
    try {
      if (job.savedByCurrentUser) {
        await savedJobService.remove(job.id);
        toast.info('Removed from saved jobs');
      } else {
        await savedJobService.save(job.id);
        toast.success('Job saved!');
      }
      setData((prev) => ({
        ...prev,
        content: prev.content.map((j) =>
          j.id === job.id ? { ...j, savedByCurrentUser: !j.savedByCurrentUser } : j
        ),
      }));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <PublicLayout>
      <div className="border-b border-slate-200/80 bg-white py-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
            Explore Open Opportunities
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Search across engineering, AI, product, and design positions with real-time filters.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-12">
            <div className="relative sm:col-span-5">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={filters.keyword}
                onChange={(e) => updateFilter('keyword', e.target.value)}
                placeholder="Search title, company, or skills (e.g. Java, React)"
                className="input-field pl-10"
              />
            </div>
            <div className="relative sm:col-span-4">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={filters.location}
                onChange={(e) => updateFilter('location', e.target.value)}
                placeholder="City, country, or Remote"
                className="input-field pl-10"
              />
            </div>
            <div className="sm:col-span-3">
              <select
                value={filters.sort}
                onChange={(e) => updateFilter('sort', e.target.value)}
                className="input-field"
              >
                <option value="newest">Sort: Newest First</option>
                <option value="salary_desc">Sort: Highest Salary</option>
                <option value="salary_asc">Sort: Lowest Salary</option>
                <option value="oldest">Sort: Oldest First</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-4 flex items-center justify-between lg:hidden">
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            {data.totalElements} {data.totalElements === 1 ? 'job' : 'jobs'} found
          </span>
          <button
            type="button"
            onClick={() => setShowMobileFilters((v) => !v)}
            className="btn-secondary py-2 text-xs"
          >
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </button>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Filters Sidebar */}
          <aside className={`lg:col-span-3 ${showMobileFilters ? 'block' : 'hidden lg:block'}`}>
            <div className="card-surface sticky top-24 space-y-5 p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <Filter className="h-4 w-4 text-indigo-600" /> Refine Search
                </h2>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                >
                  <RotateCcw className="h-3 w-3" /> Reset
                </button>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Work Mode
                </label>
                <select
                  value={filters.workMode}
                  onChange={(e) => updateFilter('workMode', e.target.value)}
                  className="input-field"
                >
                  <option value="">Any Work Mode</option>
                  <option value="REMOTE">Remote</option>
                  <option value="HYBRID">Hybrid</option>
                  <option value="ONSITE">Onsite</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Employment Type
                </label>
                <select
                  value={filters.employmentType}
                  onChange={(e) => updateFilter('employmentType', e.target.value)}
                  className="input-field"
                >
                  <option value="">Any Type</option>
                  <option value="FULL_TIME">Full Time</option>
                  <option value="PART_TIME">Part Time</option>
                  <option value="CONTRACT">Contract</option>
                  <option value="INTERNSHIP">Internship</option>
                  <option value="FREELANCE">Freelance</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Experience Level
                </label>
                <select
                  value={filters.experienceLevel}
                  onChange={(e) => updateFilter('experienceLevel', e.target.value)}
                  className="input-field"
                >
                  <option value="">Any Experience</option>
                  <option value="ENTRY">Entry Level</option>
                  <option value="MID">Mid Level</option>
                  <option value="SENIOR">Senior Level</option>
                  <option value="LEAD">Lead / Staff</option>
                  <option value="EXECUTIVE">Executive</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Category
                </label>
                <select
                  value={filters.category}
                  onChange={(e) => updateFilter('category', e.target.value)}
                  className="input-field"
                >
                  <option value="">All Categories</option>
                  <option value="Software Engineering">Software Engineering</option>
                  <option value="Frontend & UI">Frontend & UI</option>
                  <option value="Backend & Cloud">Backend & Cloud</option>
                  <option value="Data & AI">Data & AI</option>
                  <option value="DevOps & SRE">DevOps & SRE</option>
                  <option value="Cybersecurity">Cybersecurity</option>
                  <option value="Product & Design">Product & Design</option>
                  <option value="Mobile Development">Mobile Development</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Salary Range (Annual USD)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="0"
                    placeholder="Min"
                    value={filters.minSalary}
                    onChange={(e) => updateFilter('minSalary', e.target.value)}
                    className="input-field"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Max"
                    value={filters.maxSalary}
                    onChange={(e) => updateFilter('maxSalary', e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>
            </div>
          </aside>

          {/* Job Grid */}
          <div className="lg:col-span-9">
            <div className="mb-5 hidden items-center justify-between lg:flex">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Showing <span className="font-bold text-slate-900 dark:text-white">{data.totalElements}</span>{' '}
                matching opportunities
              </p>
            </div>

            {loading ? (
              <div className="grid gap-5 md:grid-cols-2">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <JobCardSkeleton key={idx} />
                ))}
              </div>
            ) : data.content.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No matching jobs found"
                description="Try broadening your search keywords, adjusting salary filters, or clearing active filters."
                action={
                  <button type="button" onClick={resetFilters} className="btn-primary">
                    Clear All Filters
                  </button>
                }
              />
            ) : (
              <>
                <div className="grid gap-5 md:grid-cols-2">
                  {data.content.map((job) => (
                    <JobCard
                      key={job.id}
                      job={job}
                      onToggleSave={handleToggleSave}
                      saving={savingId === job.id}
                    />
                  ))}
                </div>

                {data.totalPages > 1 && (
                  <div className="mt-8 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={page === 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      className="btn-secondary px-3 py-2"
                    >
                      <ChevronLeft className="h-4 w-4" /> Previous
                    </button>
                    <span className="px-3 text-sm font-medium text-slate-600 dark:text-slate-400">
                      Page {page + 1} of {data.totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={data.last}
                      onClick={() => setPage((p) => p + 1)}
                      className="btn-secondary px-3 py-2"
                    >
                      Next <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
