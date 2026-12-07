import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Briefcase, ShieldCheck, Sparkles, User } from 'lucide-react';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/formatters';

const DEMO_ROLES = [
  {
    role: 'CANDIDATE',
    title: 'Demo Candidate',
    subtitle: 'Riley Morgan • Full-Stack Dev',
    description: 'Browse jobs, apply with a sample PDF resume, save roles, and track hiring progress.',
    icon: User,
    accent: 'from-indigo-600 to-blue-600',
    pill: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
  },
  {
    role: 'RECRUITER',
    title: 'Demo Recruiter',
    subtitle: 'Horizon Cloud Demo',
    description: 'Create job postings, review candidate resumes, update statuses, and schedule interviews.',
    icon: Briefcase,
    accent: 'from-violet-600 to-indigo-600',
    pill: 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
  },
  {
    role: 'ADMIN',
    title: 'Demo Administrator',
    subtitle: 'Platform Moderation Console',
    description: 'Inspect platform analytics, manage user access, moderate pending jobs, and monitor activity.',
    icon: ShieldCheck,
    accent: 'from-slate-800 to-indigo-900 dark:from-indigo-700 dark:to-violet-700',
    pill: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  },
];

export function DemoRoleCards({ compact = false }) {
  const [loadingRole, setLoadingRole] = useState(null);
  const { demoLogin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleDemoEnter = async (role) => {
    setLoadingRole(role);
    try {
      const user = await demoLogin(role);
      toast.success(`Entered Demo Mode as ${user.fullName}`);
      navigate(getDashboardPathForRole(user.role), { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Demo account is currently unavailable'));
    } finally {
      setLoadingRole(null);
    }
  };

  if (compact) {
    return (
      <div className="space-y-2.5">
        {DEMO_ROLES.map((item) => {
          const Icon = item.icon;
          const busy = loadingRole === item.role;
          return (
            <button
              key={item.role}
              type="button"
              disabled={Boolean(loadingRole)}
              onClick={() => handleDemoEnter(item.role)}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-left transition-all hover:border-indigo-300 hover:bg-indigo-50/50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-indigo-500"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${item.accent} text-white`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{item.subtitle}</p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                {busy ? 'Entering...' : 'Try Demo'}
                {!busy && <ArrowRight className="h-3.5 w-3.5" />}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {DEMO_ROLES.map((item) => {
        const Icon = item.icon;
        const busy = loadingRole === item.role;
        return (
          <div
            key={item.role}
            className="card-surface flex flex-col justify-between p-6 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-card dark:hover:border-indigo-700"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${item.accent} text-white shadow-sm`}>
                  <Icon className="h-6 w-6" />
                </div>
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${item.pill}`}>
                  <Sparkles className="h-3 w-3" /> Instant Access
                </span>
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
                {item.title}
              </h3>
              <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{item.subtitle}</p>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {item.description}
              </p>
            </div>

            <button
              type="button"
              disabled={Boolean(loadingRole)}
              onClick={() => handleDemoEnter(item.role)}
              className="btn-primary mt-6 w-full"
            >
              {busy ? 'Signing in...' : `Enter as ${item.title}`}
              {!busy && <ArrowRight className="h-4 w-4" />}
            </button>
          </div>
        );
      })}
    </div>
  );
}
