import { Briefcase } from 'lucide-react';
import { Link } from 'react-router-dom';

export function BrandLogo({ to = '/', size = 'md' }) {
  const iconBox = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-xl';
  const textClass = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <div
        className={`${iconBox} flex items-center justify-center bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm transition-transform duration-200 group-hover:scale-105`}
      >
        <Briefcase className="h-5 w-5" />
      </div>
      <span className={`${textClass} font-display font-bold tracking-tight text-slate-900 dark:text-white`}>
        Job<span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">Track</span>
      </span>
    </Link>
  );
}
