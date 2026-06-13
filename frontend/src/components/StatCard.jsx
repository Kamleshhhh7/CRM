export default function StatCard({ label, value, hint, tone = 'brand', icon: Icon, trend }) {
  const tones = {
    brand:   'from-brand-500 to-brand-700 bg-brand-50/50',
    emerald: 'from-emerald-500 to-emerald-700 bg-emerald-50/50',
    amber:   'from-amber-500 to-amber-600 bg-amber-50/50',
    rose:    'from-rose-500 to-rose-600 bg-rose-50/50',
    slate:   'from-slate-600 to-slate-800 bg-slate-50/50',
    sky:     'from-sky-500 to-sky-700 bg-sky-50/50',
  };

  const borderTones = {
    brand:   'border-l-4 border-l-brand-500 hover:border-l-brand-600',
    emerald: 'border-l-4 border-l-emerald-500 hover:border-l-emerald-600',
    amber:   'border-l-4 border-l-amber-500 hover:border-l-amber-600',
    rose:    'border-l-4 border-l-rose-500 hover:border-l-rose-600',
    slate:   'border-l-4 border-l-slate-600 hover:border-l-slate-700',
    sky:     'border-l-4 border-l-sky-500 hover:border-l-sky-600',
  };

  return (
    <div className={`card card-hover p-5 flex flex-col min-h-[116px] ${borderTones[tone]} hover:scale-[1.02] active:scale-[0.99] transform transition-all duration-300`}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11.5px] font-semibold text-slate-500 uppercase tracking-wider">{label}</span>
        {Icon && (
          <div className={`w-9 h-9 rounded-xl grid place-items-center text-brand-600 bg-brand-50 shadow-sm transition-transform duration-300 group-hover:scale-110 shrink-0`}>
            <Icon size={18} />
          </div>
        )}
      </div>
      <div className="mt-3 text-2xl font-bold tracking-tightish text-slate-900 tabular-nums">{value}</div>
      <div className="mt-1 flex items-center justify-between gap-2">
        {hint && <div className="text-xs text-slate-400 font-medium">{hint}</div>}
        {trend != null && (
          <span className={`text-xs font-semibold ${trend >= 0 ? 'text-emerald-600' : 'text-rose-600'} flex items-center gap-0.5`}>
            {trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}%
          </span>
        )}
      </div>
    </div>
  );
}
