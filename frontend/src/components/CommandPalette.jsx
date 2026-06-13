import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, LayoutDashboard, Boxes, ShoppingCart, Truck, Users, Wallet, BarChart3,
  Settings as SettingsIcon, Package, User, FileText, Plus, CornerDownLeft, Command
} from 'lucide-react';
import { api, endpoints } from '../api/client.js';

const PAGES = [
  { id: 'nav-dashboard', group: 'Go to', label: 'Dashboard', icon: LayoutDashboard, to: '/dashboard', keywords: 'home kpi' },
  { id: 'nav-inventory', group: 'Go to', label: 'Inventory', icon: Boxes, to: '/inventory', keywords: 'products stock' },
  { id: 'nav-sales',     group: 'Go to', label: 'Sales',     icon: ShoppingCart, to: '/sales', keywords: 'orders revenue' },
  { id: 'nav-purchases', group: 'Go to', label: 'Purchases', icon: Truck, to: '/purchases', keywords: 'vendors suppliers' },
  { id: 'nav-customers', group: 'Go to', label: 'Customers', icon: Users, to: '/customers', keywords: 'clients contacts' },
  { id: 'nav-finance',   group: 'Go to', label: 'Finance',   icon: Wallet, to: '/finance', keywords: 'ledger expenses income' },
  { id: 'nav-reports',   group: 'Go to', label: 'Reports',   icon: BarChart3, to: '/reports', keywords: 'analytics charts' },
  { id: 'nav-settings',  group: 'Go to', label: 'Settings',  icon: SettingsIcon, to: '/settings', keywords: 'company currency tax' },
];

const ACTIONS = [
  { id: 'act-new-sale',     group: 'Actions', label: 'New sale',     icon: Plus, to: '/sales?new=1',     keywords: 'create order' },
  { id: 'act-new-purchase', group: 'Actions', label: 'New purchase', icon: Plus, to: '/purchases?new=1', keywords: 'create order' },
  { id: 'act-new-product',  group: 'Actions', label: 'Add product',  icon: Plus, to: '/inventory?new=1', keywords: 'create item' },
  { id: 'act-new-customer', group: 'Actions', label: 'Add customer', icon: Plus, to: '/customers?new=1', keywords: 'create' },
];

export default function CommandPalette({ open, onClose }) {
  const nav = useNavigate();
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const [data, setData] = useState({ products: [], customers: [], sales: [] });
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setQuery(''); setHighlight(0);
    setTimeout(() => inputRef.current?.focus(), 0);
    setLoading(true);
    Promise.all([
      api.get(endpoints.products, { silent: true }).catch(() => ({ data: [] })),
      api.get(endpoints.customers, { silent: true }).catch(() => ({ data: [] })),
      api.get(endpoints.sales, { silent: true }).catch(() => ({ data: [] })),
    ]).then(([p, c, s]) => {
      setData({ products: p.data || [], customers: c.data || [], sales: s.data || [] });
    }).finally(() => setLoading(false));
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = (hay, needle) => !needle || (hay || '').toLowerCase().includes(needle);

    const pageMatches = [...PAGES, ...ACTIONS].filter(p =>
      matches(p.label, q) || matches(p.keywords, q)
    );

    if (!q) {
      return [
        ...PAGES.slice(0, 5),
        ...ACTIONS,
      ];
    }

    const productMatches = data.products
      .filter(p => matches(p.name, q) || matches(p.sku, q) || matches(p.category, q))
      .slice(0, 6)
      .map(p => ({
        id: `p-${p.id}`, group: 'Products', label: p.name, sub: `${p.sku} · stock ${p.stock}`,
        icon: Package, to: `/inventory?focus=${p.id}`,
      }));

    const customerMatches = data.customers
      .filter(c => matches(c.name, q) || matches(c.email, q) || matches(c.phone, q))
      .slice(0, 6)
      .map(c => ({
        id: `c-${c.id}`, group: 'Customers', label: c.name, sub: c.email || c.phone || '—',
        icon: User, to: `/customers/${c.id}`,
      }));

    const saleMatches = data.sales
      .filter(s => matches(String(s.id), q) || matches(s.status, q) || matches(s.notes, q))
      .slice(0, 6)
      .map(s => ({
        id: `s-${s.id}`, group: 'Sales', label: `Sale #${s.id}`, sub: `${s.saleDate} · ${s.status}`,
        icon: FileText, to: '/sales',
      }));

    return [...pageMatches, ...productMatches, ...customerMatches, ...saleMatches];
  }, [query, data]);

  const groups = useMemo(() => {
    const g = new Map();
    items.forEach(i => {
      if (!g.has(i.group)) g.set(i.group, []);
      g.get(i.group).push(i);
    });
    return Array.from(g.entries());
  }, [items]);

  useEffect(() => { setHighlight(0); }, [query, open]);

  const runItem = (item) => {
    if (!item) return;
    onClose();
    nav(item.to);
  };

  const onKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight(h => Math.min(h + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight(h => Math.max(h - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      runItem(items[highlight]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  useEffect(() => {
    if (!listRef.current) return;
    const el = listRef.current.querySelector(`[data-idx="${highlight}"]`);
    if (el) el.scrollIntoView({ block: 'nearest' });
  }, [highlight]);

  if (!open) return null;

  let runningIdx = -1;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 animate-fadeIn">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-xl rounded-2xl bg-white shadow-pop border border-slate-200 overflow-hidden animate-scaleIn">
        <div className="flex items-center gap-3 px-4 border-b border-slate-100">
          <Search size={18} className="text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={onKey}
            placeholder="Search products, customers, sales, or jump to a page…"
            className="flex-1 h-12 bg-transparent outline-none text-sm placeholder:text-slate-400"
          />
          <kbd className="hidden sm:inline-flex items-center gap-1 text-[10px] font-medium text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">ESC</kbd>
        </div>

        <div ref={listRef} className="max-h-[55vh] overflow-y-auto py-2">
          {loading && items.length === 0 && (
            <div className="px-4 py-8 text-center text-sm text-slate-400">Loading…</div>
          )}
          {!loading && items.length === 0 && (
            <div className="px-4 py-10 text-center">
              <div className="text-sm text-slate-500">No matches for "<span className="font-medium text-slate-700">{query}</span>"</div>
              <div className="text-xs text-slate-400 mt-1">Try a product, customer name, or sale number.</div>
            </div>
          )}
          {groups.map(([groupName, groupItems]) => (
            <div key={groupName} className="mb-1">
              <div className="px-4 pt-2 pb-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                {groupName}
              </div>
              {groupItems.map(item => {
                runningIdx += 1;
                const idx = runningIdx;
                const Icon = item.icon;
                const active = idx === highlight;
                return (
                  <button
                    key={item.id}
                    data-idx={idx}
                    type="button"
                    onMouseEnter={() => setHighlight(idx)}
                    onClick={() => runItem(item)}
                    className={`w-full flex items-center gap-3 px-4 py-2 text-left transition ${
                      active ? 'bg-brand-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg grid place-items-center shrink-0 ${
                      active ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-slate-500'
                    }`}>
                      <Icon size={15} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className={`text-sm truncate ${active ? 'text-brand-900 font-medium' : 'text-slate-800'}`}>
                        {item.label}
                      </div>
                      {item.sub && <div className="text-xs text-slate-400 truncate">{item.sub}</div>}
                    </div>
                    {active && <CornerDownLeft size={13} className="text-brand-500 shrink-0" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between px-4 py-2 border-t border-slate-100 bg-slate-50/50 text-[11px] text-slate-500">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1"><kbd className="kbd">↑</kbd><kbd className="kbd">↓</kbd> navigate</span>
            <span className="flex items-center gap-1"><kbd className="kbd">↵</kbd> open</span>
            <span className="hidden sm:flex items-center gap-1"><kbd className="kbd">Esc</kbd> close</span>
          </div>
          <div className="flex items-center gap-1 text-slate-400">
            <Command size={11} /> <span>Palette</span>
          </div>
        </div>
      </div>
    </div>
  );
}
