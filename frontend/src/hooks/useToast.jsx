import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { setNotifier } from '../lib/notify.js';

const ToastContext = createContext(null);

let seq = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const push = useCallback((type, message) => {
    if (!message) return;
    const id = seq++;
    setToasts(t => [...t, { id, type, message }]);
    const ms = type === 'error' ? 5500 : 3500;
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), ms);
  }, []);

  useEffect(() => {
    setNotifier(push);
    return () => setNotifier(null);
  }, [push]);

  const dismiss = (id) => setToasts(t => t.filter(x => x.id !== id));

  const api = {
    success: (m) => push('success', m),
    error:   (m) => push('error', m),
    info:    (m) => push('info', m),
  };

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="fixed top-4 right-4 z-[100] w-80 max-w-[calc(100%-2rem)] space-y-2 pointer-events-none">
        {toasts.map(t => <Toast key={t.id} t={t} onClose={() => dismiss(t.id)} />)}
      </div>
    </ToastContext.Provider>
  );
}

function Toast({ t, onClose }) {
  const tone = {
    success: { bg: 'bg-emerald-50',  border: 'border-emerald-200', text: 'text-emerald-800', icon: CheckCircle2, iconClass: 'text-emerald-600' },
    error:   { bg: 'bg-rose-50',     border: 'border-rose-200',    text: 'text-rose-800',    icon: AlertCircle,  iconClass: 'text-rose-600' },
    info:    { bg: 'bg-slate-50',    border: 'border-slate-200',   text: 'text-slate-800',   icon: Info,         iconClass: 'text-slate-500' },
  }[t.type] || {};
  const Icon = tone.icon || Info;
  return (
    <div
      className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-2xl border shadow-card ${tone.bg} ${tone.border} ${tone.text} animate-[slideIn_200ms_ease-out]`}
      role={t.type === 'error' ? 'alert' : 'status'}
    >
      <Icon size={18} className={`${tone.iconClass} shrink-0 mt-0.5`} />
      <div className="flex-1 text-sm leading-snug">{t.message}</div>
      <button onClick={onClose} className="text-slate-400 hover:text-slate-600 shrink-0"><X size={14} /></button>
    </div>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
