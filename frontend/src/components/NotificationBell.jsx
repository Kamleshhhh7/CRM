import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { api, endpoints } from '../api/client.js';
import { useMoney } from '../hooks/useMoney.js';

export default function NotificationBell() {
  const money = useMoney();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const load = () => api.get(endpoints.lowStock, { silent: true }).then(r => setItems(r.data)).catch(() => {});
  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    function handler(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const count = items.length;

  return (
    <div ref={ref} className="relative">
      <button
        className="relative btn-icon"
        onClick={() => setOpen(o => !o)}
        aria-label={`Notifications${count ? ` (${count})` : ''}`}
      >
        <Bell size={18} />
        {count > 0 && (
          <span className="absolute top-1 right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-semibold grid place-items-center ring-2 ring-white">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[320px] bg-white rounded-2xl shadow-pop border border-slate-100 overflow-hidden z-40 animate-scaleIn origin-top-right">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <div>
              <div className="font-semibold text-sm">Notifications</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Low-stock alerts update every 30s</div>
            </div>
            <span className="pill bg-slate-100 text-slate-600">{count}</span>
          </div>
          {count === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 flex flex-col items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 grid place-items-center">
                <CheckCircle2 size={18} />
              </div>
              All good — no alerts.
            </div>
          ) : (
            <div className="max-h-96 overflow-auto divide-y divide-slate-100">
              {items.map(p => (
                <Link
                  key={p.id}
                  to="/inventory"
                  onClick={() => setOpen(false)}
                  className="px-4 py-3 flex items-center gap-3 hover:bg-slate-50 transition"
                >
                  <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 grid place-items-center shrink-0">
                    <AlertTriangle size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{p.name}</div>
                    <div className="text-xs text-slate-500 truncate">
                      Stock <span className="text-amber-600 font-medium">{p.stock}</span> · reorder at {p.reorderLevel} · {money(p.unitPrice)}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
