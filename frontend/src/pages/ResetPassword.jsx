import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, ArrowLeft, AlertCircle, CheckCircle2 } from 'lucide-react';
import { api, endpoints } from '../api/client.js';
import { useToast } from '../hooks/useToast.jsx';
import { extractMessage } from '../lib/notify.js';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const nav = useNavigate();
  const toast = useToast();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (password.length < 6) { setErr('Password must be at least 6 characters.'); return; }
    if (password !== confirm) { setErr('Passwords do not match.'); return; }
    setBusy(true);
    try {
      await api.post(endpoints.resetPassword, { token, password }, { silent: true });
      setDone(true);
      toast.success('Password updated. Please sign in.');
      setTimeout(() => nav('/login', { replace: true }), 1800);
    } catch (e) {
      setErr(extractMessage(e, 'Unable to reset password'));
    } finally {
      setBusy(false);
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen grid place-items-center bg-slate-50 p-6">
        <div className="card p-7 w-full max-w-sm text-center">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 grid place-items-center mx-auto mb-4">
            <AlertCircle size={22} />
          </div>
          <h2 className="text-xl font-semibold tracking-tightish">Missing token</h2>
          <p className="text-sm text-slate-500 mt-2">This reset link is incomplete. Request a new one.</p>
          <Link to="/forgot-password" className="btn-primary w-full mt-5">Request new link</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen grid place-items-center bg-slate-50 p-6">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 mb-8 justify-center">
          <div className="w-10 h-10 rounded-xl bg-gradient-brand grid place-items-center text-white font-bold">C</div>
          <div className="font-semibold text-lg">CRM Suite</div>
        </div>

        {done ? (
          <div className="card p-7 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 grid place-items-center mx-auto mb-4">
              <CheckCircle2 size={22} />
            </div>
            <h2 className="text-xl font-semibold tracking-tightish">Password updated</h2>
            <p className="text-sm text-slate-500 mt-2">Redirecting you to sign in…</p>
          </div>
        ) : (
          <form onSubmit={submit} className="card p-7">
            <h2 className="text-2xl font-semibold tracking-tightish">Choose a new password</h2>
            <p className="text-sm text-slate-500 mt-1.5">At least 6 characters.</p>

            {err && (
              <div className="mt-5 px-3.5 py-2.5 rounded-xl bg-rose-50 text-rose-700 text-sm flex items-start gap-2 border border-rose-100">
                <AlertCircle size={14} className="mt-0.5 shrink-0" /> {err}
              </div>
            )}

            <label className="block mt-5">
              <span className="label">New password</span>
              <input type="password" className="input" value={password}
                     onChange={e => setPassword(e.target.value)} autoFocus autoComplete="new-password" required />
            </label>

            <label className="block mt-4">
              <span className="label">Confirm password</span>
              <input type="password" className="input" value={confirm}
                     onChange={e => setConfirm(e.target.value)} autoComplete="new-password" required />
            </label>

            <button type="submit" className="btn-primary w-full mt-5" disabled={busy || !password || !confirm}>
              <KeyRound size={16} /> Update password
            </button>

            <Link to="/login" className="mt-4 flex items-center justify-center gap-1 text-sm text-slate-500 hover:text-slate-700">
              <ArrowLeft size={14} /> Back to sign in
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}
