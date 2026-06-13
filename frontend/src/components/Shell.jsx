import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Boxes, ShoppingCart, Truck, Users, Wallet, BarChart3,
  Settings as SettingsIcon, Menu, X, LogOut, ChevronDown, Search,
  CheckSquare, Undo2, FileClock, DatabaseBackup, CreditCard,
} from 'lucide-react';
import { useSettings } from '../hooks/useSettings.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { useToast } from '../hooks/useToast.jsx';
import NotificationBell from './NotificationBell.jsx';
import Avatar from './Avatar.jsx';
import CommandPalette from './CommandPalette.jsx';

const mainNav = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/inventory', label: 'Inventory', icon: Boxes },
  { to: '/sales',     label: 'Sales',     icon: ShoppingCart },
  { to: '/purchases', label: 'Purchases', icon: Truck },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/outstanding', label: 'Outstanding', icon: CreditCard },
  { to: '/tasks',     label: 'Tasks',     icon: CheckSquare },
];
const analyseNav = [
  { to: '/finance',   label: 'Finance',   icon: Wallet },
  { to: '/returns',   label: 'Returns',   icon: Undo2 },
  { to: '/reports',   label: 'Reports',   icon: BarChart3 },
];
const adminNav = [
  { to: '/activity',  label: 'Activity',  icon: FileClock, adminOnly: true },
  { to: '/backup',    label: 'Backup',    icon: DatabaseBackup, adminOnly: true },
  { to: '/settings',  label: 'Settings',  icon: SettingsIcon, adminOnly: true },
];

export default function Shell({ children }) {
  const [open, setOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { settings } = useSettings();
  const { user, logout } = useAuth();
  const toast = useToast();
  const goto = useNavigate();
  const brand = settings?.companyName || 'CRM Suite';
  const isAdmin = user?.role === 'ADMIN';

  useEffect(() => {
    const onKey = (e) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setPaletteOpen(o => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const doLogout = () => {
    logout();
    toast.info('Signed out.');
    goto('/login', { replace: true });
  };

  const NavSection = ({ title, items, onClick }) => (
    <div className="mb-1">
      {title && <div className="px-3 pt-4 pb-1.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{title}</div>}
      <div className="space-y-0.5">
        {items.filter(n => !n.adminOnly || isAdmin).map(item => <SidebarLink key={item.to} {...item} onClick={onClick} />)}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:w-60 lg:w-64 flex-col bg-white border-r border-slate-200/70 px-3 py-4 sticky top-0 h-screen">
        <div className="px-1 mb-1">
          <Brand name={brand} />
        </div>
        <nav className="mt-4 flex-1 overflow-y-auto no-scrollbar">
          <NavSection items={mainNav} />
          <NavSection title="Analyse" items={analyseNav} />
          {isAdmin && <NavSection title="Admin" items={adminNav} />}
        </nav>
        <UserPanel user={user} onLogout={doLogout} open={userMenu} onToggle={() => setUserMenu(o => !o)} />
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 inset-x-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200/70 flex items-center justify-between px-4 h-14">
        <Brand name={brand} compact />
        <div className="flex items-center gap-1">
          <button className="btn-icon" onClick={() => setPaletteOpen(true)} aria-label="Search">
            <Search size={20} />
          </button>
          <NotificationBell />
          <button className="btn-icon" onClick={() => setOpen(!open)} aria-label={open ? 'Close menu' : 'Open menu'}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="md:hidden fixed inset-0 z-20 pt-14">
          <div className="absolute inset-0 bg-slate-900/40 animate-fadeIn" onClick={() => setOpen(false)} />
          <div className="relative bg-white h-full w-72 px-3 py-4 flex flex-col overflow-y-auto shadow-pop animate-slideIn">
            <div className="flex-1">
              <NavSection items={mainNav} onClick={() => setOpen(false)} />
              <NavSection title="Analyse" items={analyseNav} onClick={() => setOpen(false)} />
              {isAdmin && <NavSection title="Admin" items={adminNav} onClick={() => setOpen(false)} />}
            </div>
            <UserPanel user={user} onLogout={() => { setOpen(false); doLogout(); }} open onToggle={() => {}} alwaysExpanded />
          </div>
        </div>
      )}

      {/* Main */}
      <main className="flex-1 min-w-0 flex flex-col">
        <div className="hidden md:flex items-center justify-between gap-2 px-8 h-14 border-b border-slate-200/70 bg-white/60 backdrop-blur sticky top-0 z-10">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="flex items-center gap-2 h-9 px-3 rounded-xl border border-slate-200 bg-white/80 text-slate-500 text-sm hover:bg-white hover:border-slate-300 transition min-w-[260px]"
          >
            <Search size={15} className="text-slate-400" />
            <span className="flex-1 text-left">Search or jump to…</span>
            <span className="flex items-center gap-0.5">
              <kbd className="kbd">{navigator.platform?.toLowerCase().includes('mac') ? '⌘' : 'Ctrl'}</kbd>
              <kbd className="kbd">K</kbd>
            </span>
          </button>
          <NotificationBell />
        </div>
        <div className="flex-1">
          <div className="max-w-[1400px] mx-auto px-4 md:px-8 py-4 md:py-8 pt-20 md:pt-6 pb-24 md:pb-10">
            {children}
          </div>
        </div>
      </main>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200/70 flex justify-around px-2 py-1.5">
        {mainNav.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg text-[10.5px] font-medium transition ${
                isActive ? 'text-brand-600' : 'text-slate-500 hover:text-slate-800'
              }`
            }
          >
            {({ isActive }) => <>
              <Icon size={20} strokeWidth={isActive ? 2.2 : 1.8} />
              <span>{label}</span>
            </>}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

function Brand({ name, compact }) {
  const initial = (name || 'C').slice(0, 1).toUpperCase();
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="w-9 h-9 rounded-xl bg-gradient-brand grid place-items-center text-white font-bold shadow-sm shrink-0">
        {initial}
      </div>
      <div className="min-w-0 leading-tight">
        <div className="font-semibold truncate tracking-tightish">{name}</div>
        {!compact && <div className="text-[11px] text-slate-400">Inventory · Sales · Finance</div>}
      </div>
    </div>
  );
}

function SidebarLink({ to, label, icon: Icon, onClick }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        `group flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition ${
          isActive
            ? 'bg-brand-50 text-brand-700 font-semibold'
            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
        }`
      }
    >
      {({ isActive }) => <>
        <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} />
        <span>{label}</span>
      </>}
    </NavLink>
  );
}

function UserPanel({ user, onLogout, open, onToggle, alwaysExpanded }) {
  if (!user) return null;
  return (
    <div className="mt-3 pt-3 border-t border-slate-200/60">
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-slate-50 transition text-left"
      >
        <Avatar name={user.name || user.username} size="md" />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium truncate">{user.name || user.username}</div>
          <div className="text-[11px] text-slate-400 truncate">{user.role}</div>
        </div>
        {!alwaysExpanded && <ChevronDown size={14} className={`text-slate-400 transition ${open ? 'rotate-180' : ''}`} />}
      </button>
      {(open || alwaysExpanded) && (
        <button
          onClick={onLogout}
          className="w-full mt-1 flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-50 hover:text-rose-600 transition"
        >
          <LogOut size={16} /> Sign out
        </button>
      )}
    </div>
  );
}
