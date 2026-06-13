import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { api, endpoints } from '../api/client.js';
import { extractMessage } from '../lib/notify.js';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [mailEnabled, setMailEnabled] = useState(true);
  const [err, setErr] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const r = await api.post(endpoints.forgotPassword, { email }, { silent: true });
      setMailEnabled(r.data?.mailEnabled !== false);
      setSent(true);
    } catch (e) {
      setErr(extractMessage(e, 'Something went wrong'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid place-items-center bg-slate-50 p-6">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 mb-8 justify-center">
          <div className="w-10 h-10 rounded-xl bg-gradient-brand grid place-items-center text-white font-bold">C</div>
          <div className="font-semibold text-lg">CRM Suite</div>
        </div>

        {sent ? (
          <div className="card p-7 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 grid place-items-center mx-auto mb-4">
              <CheckCircle2 size={22} />
            </div>
            <h2 className="text-xl font-semibold tracking-tightish">Check your inbox</h2>
            <p className="text-sm text-slate-500 mt-2 leading-relaxed">
              If <span className="font-medium text-slate-700">{email}</span> is registered, we've sent a reset link.
              It expires in 30 minutes.
            </p>
            {!mailEnabled && (
              <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-100 text-amber-800 text-xs flex items-start gap-2 text-left">
                <Info size={14} className="mt-0.5 shrink-0" />
                <span>Email delivery is disabled in this environment. Check the backend console logs for the reset link.</span>
              </div>
            )}
            <Link to="/login" className="btn-secondary w-full mt-5">
              <ArrowLeft size={14} /> Back to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="card p-7">
            <h2 className="text-2xl font-semibold tracking-tightish">Forgot password?</h2>
            <p className="text-sm text-slate-500 mt-1.5">
              Enter the email on your account and we'll send you a reset link.
            </p>

            {err && (
              <div className="mt-5 px-3.5 py-2.5 rounded-xl bg-rose-50 text-rose-700 text-sm flex items-start gap-2 border border-rose-100">
                <AlertCircle size={14} className="mt-0.5 shrink-0" /> {err}
              </div>
            )}

            <label className="block mt-5">
              <span className="label">Email address</span>
              <input
                type="email"
                className="input"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoFocus
                required
                autoComplete="email"
              />
            </label>

            <button type="submit" className="btn-primary w-full mt-5" disabled={busy || !email}>
              <Mail size={16} /> Send reset link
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
