const TONES = {
  neutral: 'bg-slate-100 text-slate-700',
  brand:   'bg-brand-50 text-brand-700',
  success: 'bg-emerald-50 text-emerald-700',
  warning: 'bg-amber-50 text-amber-700',
  danger:  'bg-rose-50 text-rose-700',
  info:    'bg-sky-50 text-sky-700',
};

export default function Badge({ tone = 'neutral', icon: Icon, children, className = '' }) {
  return (
    <span className={`pill ${TONES[tone] || TONES.neutral} ${className}`}>
      {Icon && <Icon size={12} className="mr-1 -ml-0.5" />}
      {children}
    </span>
  );
}
