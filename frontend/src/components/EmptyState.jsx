import { Inbox } from 'lucide-react';

export default function EmptyState({ icon: Icon = Inbox, title, description, action, className = '' }) {
  return (
    <div className={`card p-10 flex flex-col items-center text-center ${className}`}>
      <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 grid place-items-center mb-4">
        <Icon size={24} />
      </div>
      <h3 className="font-semibold text-slate-800">{title}</h3>
      {description && <p className="text-sm text-slate-500 mt-1 max-w-sm">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
