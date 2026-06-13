import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { LogIn, UserPlus, AlertCircle, Sparkles, TrendingUp, Shield } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';
import { useToast } from '../hooks/useToast.jsx';
import { extractMessage } from '../lib/notify.js';

export default function Login() {
  const { login, register } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const loc = useLocation();
  const from = loc.state?.from || '/dashboard';

  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const user = mode === 'login'
        ? await login(username, password)
        : await register(username, password, name);
toast.success(
  mode === 'login'
    ? `Welcome back, ${user?.name || user?.username || 'User'}!`
    : 'Account created — welcome!'
);
      nav(from, { replace: true });
    } catch (e) {
      setErr(extractMessage(e, 'Something went wrong'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-[minmax(0,1fr)_480px] xl:grid-cols-[minmax(0,1fr)_520px] bg-slate-50">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-brand text-white relative overflow-hidden">
        <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -left-20 -bottom-20 w-80 h-80 rounded-full bg-black/10 blur-3xl" />

        <div className="relative flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur grid place-items-center font-bold">C</div>
          <div className="font-semibold text-lg tracking-tightish">CRM Suite</div>
        </div>

        <div className="relative">
          <h1 className="text-4xl xl:text-5xl font-semibold leading-[1.1] tracking-tightish">
            Inventory, sales, and finance<br />
            <span className="text-white/80">in one clean dashboard.</span>
          </h1>
          <p className="mt-5 text-white/80 max-w-md leading-relaxed">
            Track stock, record sales, manage customers, and see profit in real time.
            Built for small teams who want clarity without complexity.
          </p>
          <div className="mt-10 space-y-3 max-w-md">
            <Feature icon={Sparkles}>7 modules · mobile-ready · works offline-first</Feature>
            <Feature icon={TrendingUp}>Real-time KPIs, formulas, and custom fields</Feature>
            <Feature icon={Shield}>Role-based auth with Admin + Staff</Feature>
          </div>
        </div>
        <div className="relative text-xs text-white/60">© CRM Suite · v0.4.0</div>
      </div>

      <div className="flex items-center justify-center p-6 lg:p-12">
        <form onSubmit={submit} className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-10 h-10 rounded-xl bg-gradient-brand grid place-items-center text-white font-bold">C</div>
            <div className="font-semibold text-lg">CRM Suite</div>
          </div>

          <h2 className="text-3xl font-semibold tracking-tightish">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="text-sm text-slate-500 mt-1.5">
            {mode === 'login' ? 'Sign in to continue' : 'Get started in seconds — no credit card required.'}
          </p>

          {err && (
            <div className="mt-5 px-3.5 py-2.5 rounded-xl bg-rose-50 text-rose-700 text-sm flex items-start gap-2 border border-rose-100">
              <AlertCircle size={14} className="mt-0.5 shrink-0" /> {err}
            </div>
          )}

          <div className="mt-6 space-y-4">
            {mode === 'register' && (
              <label className="block">
                <span className="label">Your name</span>
                <input className="input" value={name} onChange={e => setName(e.target.value)} autoFocus />
              </label>
            )}

            <label className="block">
              <span className="label">Username</span>
              <input className="input" value={username} onChange={e => setUsername(e.target.value)} autoFocus={mode === 'login'} autoComplete="username" />
            </label>

            <label className="block">
              <div className="flex items-center justify-between">
                <span className="label">Password</span>
                {mode === 'login' && (
                  <Link to="/forgot-password" className="text-xs text-brand-600 hover:underline font-medium">
                    Forgot password?
                  </Link>
                )}
              </div>
              <input type="password" className="input" value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
            </label>
          </div>

          <button type="submit" className="btn-primary w-full mt-6" disabled={busy || !username || !password}>
            {mode === 'login' ? <><LogIn size={16} /> Sign in</> : <><UserPlus size={16} /> Create account</>}
          </button>

          <div className="mt-5 text-center text-sm text-slate-500">
            {mode === 'login' ? (
              <>New here? <button type="button" className="text-brand-600 hover:underline font-medium" onClick={() => { setMode('register'); setErr(''); }}>Create an account</button></>
            ) : (
              <>Already have one? <button type="button" className="text-brand-600 hover:underline font-medium" onClick={() => { setMode('login'); setErr(''); }}>Sign in</button></>
            )}
          </div>

          {mode === 'login' && (
            <div className="mt-5 p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-600 space-y-1">
              <div className="font-medium text-slate-700 mb-1.5">Demo credentials</div>
              <div className="flex justify-between"><span>Admin:</span><code className="font-mono">admin / admin123</code></div>
              <div className="flex justify-between"><span>Staff:</span><code className="font-mono">staff / staff123</code></div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

function Feature({ icon: Icon, children }) {
  return (
    <div className="flex items-center gap-3 text-white/90">
      <div className="w-8 h-8 rounded-lg bg-white/15 grid place-items-center shrink-0">
        <Icon size={16} />
      </div>
      <span className="text-sm">{children}</span>
    </div>
  );
}
