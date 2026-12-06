export function StatCardSkeleton() {
  return (
    <div className="card-surface animate-pulse p-5">
      <div className="flex items-center justify-between">
        <div className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-700" />
        <div className="h-10 w-10 rounded-xl bg-slate-200 dark:bg-slate-700" />
      </div>
      <div className="mt-4 h-8 w-16 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="mt-2 h-3 w-32 rounded bg-slate-200 dark:bg-slate-700" />
    </div>
  );
}

export function JobCardSkeleton() {
  return (
    <div className="card-surface animate-pulse p-6">
      <div className="flex items-start gap-4">
        <div className="h-12 w-12 rounded-xl bg-slate-200 dark:bg-slate-700" />
        <div className="flex-1 space-y-2">
          <div className="h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="h-4 w-1/2 rounded bg-slate-200 dark:bg-slate-700" />
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <div className="h-6 w-20 rounded-full bg-slate-200 dark:bg-slate-700" />
        <div className="h-6 w-24 rounded-full bg-slate-200 dark:bg-slate-700" />
      </div>
      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
        <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-700" />
        <div className="h-9 w-24 rounded-xl bg-slate-200 dark:bg-slate-700" />
      </div>
    </div>
  );
}

export function TableRowSkeleton({ cols = 5 }) {
  return (
    <tr className="animate-pulse border-b border-slate-100 dark:border-slate-800">
      {Array.from({ length: cols }).map((_, idx) => (
        <td key={idx} className="px-4 py-4">
          <div className="h-4 w-full max-w-[140px] rounded bg-slate-200 dark:bg-slate-700" />
        </td>
      ))}
    </tr>
  );
}
