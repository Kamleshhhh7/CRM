import { Loader2 } from 'lucide-react';

export default function Spinner({ size = 18, className = '', label }) {
  return (
    <span className={`inline-flex items-center gap-2 text-slate-500 text-sm ${className}`} role="status" aria-label="Loading">
      <Loader2 size={size} className="animate-spin text-brand-500" />
      {label && <span>{label}</span>}
    </span>
  );
}

export function FullPageSpinner({ label = 'Loading…' }) {
  return (
    <div className="min-h-[60vh] grid place-items-center">
      <Spinner size={22} label={label} />
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="card p-5 space-y-3">
      <div className="skeleton h-10 w-10 rounded-xl" />
      <div className="skeleton h-4 w-2/3" />
      <div className="skeleton h-3 w-1/3" />
      <div className="skeleton h-8 w-1/2 mt-4" />
    </div>
  );
}

export function SkeletonGrid({ count = 6 }) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => <SkeletonCard key={i} />)}
    </div>
  );
}
