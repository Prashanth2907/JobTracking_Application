import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, Menu, Sparkles, X } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { NotificationBell } from '../components/NotificationBell';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext';

export function PublicLayout({ children }) {
  const { user, isAuthenticated, isDemo, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const dashboardPath = getDashboardPathForRole(user?.role);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <BrandLogo />
            <nav className="hidden items-center gap-6 md:flex">
              <Link
                to="/jobs"
                className="text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
              >
                Find Jobs
              </Link>
              <a
                href="/#companies"
                className="text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
              >
                Companies
              </a>
              <a
                href="/#categories"
                className="text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
              >
                Categories
              </a>
              <a
                href="/#how-it-works"
                className="text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
              >
                How It Works
              </a>
              <a
                href="/#explore-demo"
                className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 transition-colors hover:text-indigo-700 dark:text-indigo-400"
              >
                <Sparkles className="h-3.5 w-3.5" /> Explore Demo
              </a>
            </nav>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <ThemeToggle />
            {isAuthenticated ? (
              <>
                {isDemo && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                    Demo Mode
                  </span>
                )}
                <NotificationBell />
                <Link to={dashboardPath} className="btn-primary py-2">
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title={`Sign out (${user?.fullName})`}
                  className="btn-secondary px-3 py-2"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary py-2">
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary py-2">
                  Get Started
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 dark:border-slate-700 dark:text-slate-300"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-slate-900 md:hidden">
            <div className="flex flex-col gap-3">
              <Link to="/jobs" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Find Jobs
              </Link>
              <a href="/#companies" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Companies
              </a>
              <a href="/#how-it-works" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-slate-700 dark:text-slate-200">
                How It Works
              </a>
              <div className="mt-2 flex flex-col gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                {isAuthenticated ? (
                  <>
                    <Link to={dashboardPath} onClick={() => setMobileOpen(false)} className="btn-primary w-full">
                      Go to Dashboard
                    </Link>
                    <button onClick={handleLogout} className="btn-secondary w-full">
                      Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary w-full">
                      Sign In
                    </Link>
                    <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary w-full">
                      Create Account
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 bg-white py-12 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <BrandLogo />
              <p className="mt-3 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                Connecting ambitious talent with forward-thinking engineering, product, and AI teams through transparent hiring workflows.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">For Candidates</h4>
              <ul className="mt-3 space-y-2 text-sm text-slate-500 dark:text-slate-400">
                <li><Link to="/jobs" className="hover:text-indigo-600">Browse Open Roles</Link></li>
                <li><Link to="/register" className="hover:text-indigo-600">Create Candidate Profile</Link></li>
                <li><Link to="/candidate/applications" className="hover:text-indigo-600">Track Applications</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">For Recruiters</h4>
              <ul className="mt-3 space-y-2 text-sm text-slate-500 dark:text-slate-400">
                <li><Link to="/register" className="hover:text-indigo-600">Post a Job Listing</Link></li>
                <li><Link to="/recruiter/dashboard" className="hover:text-indigo-600">Hiring Analytics</Link></li>
                <li><Link to="/recruiter/applicants" className="hover:text-indigo-600">Manage Applicants</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-400 dark:border-slate-800 sm:flex-row">
            <p>© {new Date().getFullYear()} JobTrack Platform. Built with React, Spring Boot 3 & MySQL 8.</p>
            <p>Full-Stack Recruitment & Career Tracking Platform</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
