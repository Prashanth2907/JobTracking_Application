import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  Code2,
  Cpu,
  Globe2,
  Layers,
  MapPin,
  Quote,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { JobCard } from '../components/JobCard';
import { DemoRoleCards } from '../components/DemoRoleCards';
import { JobCardSkeleton } from '../components/Skeletons';
import { publicService, savedJobService } from '../services/jobTrackServices';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/formatters';

const CATEGORY_ICONS = {
  'Software Engineering': Code2,
  'Frontend & UI': Layers,
  'Backend & Cloud': Globe2,
  'Data & AI': Cpu,
  'DevOps & SRE': TrendingUp,
  'Cybersecurity': ShieldCheck,
  'Product & Design': Sparkles,
  'Mobile Development': Briefcase,
};

const TESTIMONIALS = [
  {
    name: 'Priya Nair',
    role: 'Senior Backend Engineer at CloudScale',
    quote:
      'JobTrack replaced messy spreadsheets and silent applications with real-time status updates and direct interview scheduling. I landed my dream role in 18 days.',
  },
  {
    name: 'Daniel Brooks',
    role: 'Head of Talent at FinPulse Labs',
    quote:
      'Reviewing resumes, adding structured notes, and moving candidates from Shortlisted to Interview Scheduled in one clean workspace cut our time-to-hire by 40%.',
  },
  {
    name: 'Sofia Martinez',
    role: 'Product Designer at NovaData AI',
    quote:
      'The salary transparency, remote/hybrid filters, and profile completion guidance made discovering relevant opportunities effortless.',
  },
];

export function LandingPage() {
  const [landing, setLanding] = useState(null);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const [employmentType, setEmploymentType] = useState('');
  const [savingId, setSavingId] = useState(null);

  const { isCandidate, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const fetchLanding = async () => {
    try {
      const data = await publicService.getLanding();
      setLanding(data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to load latest opportunities'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLanding();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('keyword', keyword.trim());
    if (location.trim()) params.set('location', location.trim());
    if (employmentType) params.set('employmentType', employmentType);
    navigate(`/jobs?${params.toString()}`);
  };

  const handleToggleSave = async (job) => {
    if (!isAuthenticated) {
      toast.info('Please sign in as a candidate to save jobs');
      navigate('/login');
      return;
    }
    if (!isCandidate) {
      toast.warning('Only candidate accounts can bookmark jobs');
      return;
    }
    setSavingId(job.id);
    try {
      if (job.savedByCurrentUser) {
        await savedJobService.remove(job.id);
        toast.info('Removed from saved jobs');
      } else {
        await savedJobService.save(job.id);
        toast.success('Job saved to your shortlist');
      }
      setLanding((prev) => ({
        ...prev,
        latestJobs: prev.latestJobs.map((j) =>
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
      {/* 1 & 2 & 3 & 4 & 5. Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl dark:bg-indigo-500/20" />
        <div className="pointer-events-none absolute -bottom-24 left-0 h-96 w-96 rounded-full bg-violet-500/10 blur-3xl dark:bg-violet-500/20" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" />
                Trusted by modern engineering & product teams
              </div>

              <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-6xl">
                Find Your Next Opportunity.{' '}
                <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                  Build Your Future.
                </span>
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
                Discover curated roles at high-growth companies, apply in seconds with your verified PDF resume, and track every interview milestone in one transparent workspace.
              </p>

              {/* Prominent Job Search Bar */}
              <form
                onSubmit={handleSearchSubmit}
                className="mt-8 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-card dark:border-slate-700 dark:bg-slate-800/90"
              >
                <div className="grid gap-2 md:grid-cols-12">
                  <div className="relative md:col-span-5">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={keyword}
                      onChange={(e) => setKeyword(e.target.value)}
                      placeholder="Job title, skill, or company"
                      className="w-full rounded-xl bg-transparent py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
                    />
                  </div>

                  <div className="relative border-t border-slate-100 md:col-span-3 md:border-l md:border-t-0 dark:border-slate-700">
                    <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Location"
                      className="w-full rounded-xl bg-transparent py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
                    />
                  </div>

                  <div className="border-t border-slate-100 md:col-span-2 md:border-l md:border-t-0 dark:border-slate-700">
                    <select
                      value={employmentType}
                      onChange={(e) => setEmploymentType(e.target.value)}
                      className="w-full rounded-xl bg-transparent px-3 py-2.5 text-sm text-slate-700 focus:outline-none dark:text-slate-200"
                    >
                      <option value="">All Types</option>
                      <option value="FULL_TIME">Full Time</option>
                      <option value="PART_TIME">Part Time</option>
                      <option value="CONTRACT">Contract</option>
                      <option value="INTERNSHIP">Internship</option>
                      <option value="FREELANCE">Freelance</option>
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <button type="submit" className="btn-primary w-full py-2.5">
                      Search
                    </button>
                  </div>
                </div>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Verified Companies
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Real-Time Status Tracking
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Salary Transparency
                </span>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a href="#explore-demo" className="btn-primary px-5 py-3">
                  <Sparkles className="h-4 w-4" /> Explore Demo
                </a>
                <Link to="/register" className="btn-secondary px-5 py-3">
                  Create Free Account <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Hero Visual Showcase Card */}
            <div className="lg:col-span-5">
              <div className="relative rounded-3xl border border-slate-200/80 bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-6 text-white shadow-2xl dark:border-indigo-500/30">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
                      Live Hiring Pipeline
                    </p>
                    <h3 className="mt-1 font-display text-xl font-bold">Career Momentum</h3>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
                    <TrendingUp className="h-6 w-6" />
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  {[
                    { title: 'Senior Full-Stack Engineer', company: 'Aether Cloud', status: 'Interview Scheduled', color: 'bg-emerald-400' },
                    { title: 'Frontend Architect', company: 'FinPulse Labs', status: 'Shortlisted', color: 'bg-indigo-300' },
                    { title: 'Applied ML Engineer', company: 'NovaData AI', status: 'Under Review', color: 'bg-amber-300' },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="flex items-center justify-between rounded-2xl bg-white/10 px-4 py-3 backdrop-blur-sm"
                    >
                      <div>
                        <p className="text-sm font-semibold">{item.title}</p>
                        <p className="text-xs text-indigo-100">{item.company}</p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold">
                        <span className={`h-1.5 w-1.5 rounded-full ${item.color}`} />
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/15 pt-5">
                  <div>
                    <p className="text-2xl font-extrabold">{landing?.activeJobsCount ?? '15'}+</p>
                    <p className="text-xs text-indigo-100">Active Open Roles</p>
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold">{landing?.companiesCount ?? '4'}+</p>
                    <p className="text-xs text-indigo-100">Hiring Companies</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. Dynamic Statistics Band */}
      <section className="border-b border-slate-200/80 bg-slate-50 py-10 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 sm:px-6 lg:grid-cols-4 lg:px-8">
          {[
            { label: 'Active Job Openings', value: landing?.activeJobsCount ?? 0, icon: Briefcase },
            { label: 'Hiring Companies', value: landing?.companiesCount ?? 0, icon: Building2 },
            { label: 'Applications Tracked', value: landing?.totalApplicationsCount ?? 0, icon: Award },
            { label: 'Registered Candidates', value: landing?.candidatesCount ?? 0, icon: Users },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="card-surface flex items-center gap-4 p-5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <Icon className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                    {loading ? '—' : stat.value}
                  </p>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{stat.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Explore Demo Section */}
      <section id="explore-demo" className="border-b border-slate-200/80 bg-white py-16 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" /> Interactive Portfolio Demo
            </span>
            <h2 className="mt-3 font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
              Explore JobTrack Without Creating an Account
            </h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Recruiters and reviewers can test every role instantaneously with isolated demo workspaces.
            </p>
          </div>
          <div className="mt-10">
            <DemoRoleCards />
          </div>
        </div>
      </section>

      {/* 6. Featured Companies */}
      <section id="companies" className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
                Featured Hiring Companies
              </h2>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                Explore organizations actively building engineering, AI, and design teams.
              </p>
            </div>
            <Link to="/jobs" className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400">
              View all opportunities <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {(landing?.featuredCompanies || []).map((c) => (
              <Link
                key={c.companyName}
                to={`/jobs?keyword=${encodeURIComponent(c.companyName)}`}
                className="card-surface group p-5 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-card dark:hover:border-indigo-800"
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 font-display text-sm font-bold text-white">
                    {c.companyName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-base font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                      {c.companyName}
                    </h3>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">{c.industry}</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                  <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                    <MapPin className="h-3.5 w-3.5" /> {c.location}
                  </span>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                    {c.openRoles} open
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Popular Categories */}
      <section id="categories" className="border-y border-slate-200/80 bg-white py-16 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
              Popular Job Categories
            </h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Jump directly into specialized roles matching your expertise.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(landing?.popularCategories || []).map((cat) => {
              const Icon = CATEGORY_ICONS[cat.category] || Briefcase;
              return (
                <Link
                  key={cat.category}
                  to={`/jobs?category=${encodeURIComponent(cat.category)}`}
                  className="card-surface group flex items-center justify-between p-5 hover:border-indigo-300 hover:shadow-card dark:hover:border-indigo-700"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white dark:bg-indigo-950/60 dark:text-indigo-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{cat.category}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{cat.count} open roles</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-indigo-600" />
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Latest Job Openings */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
                Latest Job Openings
              </h2>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                Fresh opportunities posted by verified hiring teams.
              </p>
            </div>
            <Link to="/jobs" className="btn-secondary">
              Browse All Jobs <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {loading
              ? Array.from({ length: 6 }).map((_, i) => <JobCardSkeleton key={i} />)
              : (landing?.latestJobs || []).map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    onToggleSave={handleToggleSave}
                    saving={savingId === job.id}
                  />
                ))}
          </div>
        </div>
      </section>

      {/* 9. How JobTrack Works */}
      <section id="how-it-works" className="border-y border-slate-200/80 bg-white py-16 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
              How JobTrack Works
            </h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Built for speed and clarity from first click to final offer.
            </p>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Build Your Verified Profile',
                desc: 'Create a candidate or recruiter profile, showcase skills, experience, and upload a PDF resume once.',
                icon: UserCheck,
              },
              {
                step: '02',
                title: 'Discover & Apply Smarter',
                desc: 'Filter openings by work mode, salary range, and experience level. Apply in one click with a tailored cover letter.',
                icon: Search,
              },
              {
                step: '03',
                title: 'Track Every Milestone',
                desc: 'Receive instant notifications as recruiters shortlist your profile, schedule interviews, and extend offers.',
                icon: CheckCircle2,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="card-surface relative p-7">
                  <span className="font-display text-4xl font-extrabold text-indigo-100 dark:text-indigo-950">
                    {item.step}
                  </span>
                  <div className="mt-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-5 font-display text-lg font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 11. Testimonials */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
              Loved by Candidates & Hiring Teams
            </h2>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="card-surface flex flex-col justify-between p-6">
                <div>
                  <Quote className="h-7 w-7 text-indigo-500/40" />
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    “{t.quote}”
                  </p>
                </div>
                <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{t.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 12. Call To Action */}
      <section className="pb-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 px-8 py-12 text-white shadow-xl sm:px-14">
            <div className="relative z-10 flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
                  Ready to take the next big step in your career?
                </h2>
                <p className="mt-2 text-sm text-indigo-100 sm:text-base">
                  Join JobTrack today as a candidate looking for standout roles or a recruiter building your dream team.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
                >
                  Create Free Account <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/jobs"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
                >
                  Explore Open Roles
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
