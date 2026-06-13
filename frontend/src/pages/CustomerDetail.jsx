import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, ArrowDownRight, Plus, Mail, Phone, MapPin, Receipt } from 'lucide-react';
import { api, endpoints } from '../api/client.js';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import Avatar from '../components/Avatar.jsx';
import Badge from '../components/Badge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { FullPageSpinner } from '../components/Spinner.jsx';
import { useMoney } from '../hooks/useMoney.js';
import { useToast } from '../hooks/useToast.jsx';

export default function CustomerDetail() {
  const { id } = useParams();
  const money = useMoney();
  const toast = useToast();
  const [customer, setCustomer] = useState(null);
  const [ledger, setLedger] = useState([]);
  const [payOpen, setPayOpen] = useState(false);
  const [pay, setPay] = useState({ amount: '', method: 'Cash', note: '' });
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const [c, l] = await Promise.all([
      api.get(`${endpoints.customers}/${id}`),
      api.get(endpoints.customerLedger(id)),
    ]);
    setCustomer(c.data); setLedger(l.data);
  };
  useEffect(() => { load(); }, [id]);

  const submit = async (e) => {
    e.preventDefault();
    const amount = Number(pay.amount);
    if (!(amount > 0)) { toast.error('Amount must be greater than 0.'); return; }
    if (amount > Number(customer.creditBalance)) {
      toast.error(`Amount exceeds outstanding balance (${money(customer.creditBalance)}).`);
      return;
    }
    setBusy(true);
    try {
      await api.post(endpoints.customerPayments(id), { amount, method: pay.method, note: pay.note });
      toast.success(`Recorded payment of ${money(amount)} from ${customer.name}.`);
      setPayOpen(false); setPay({ amount: '', method: 'Cash', note: '' });
      await load();
    } catch {} finally { setBusy(false); }
  };

  if (!customer) return <FullPageSpinner />;

  const totals = ledger.reduce((acc, e) => {
    if (e.type === 'BORROW') acc.borrow += +e.amount;
    else acc.paid += +e.amount;
    return acc;
  }, { borrow: 0, paid: 0 });

  return (
    <>
      <Link to="/customers" className="btn-ghost btn-sm mb-3 -ml-2"><ArrowLeft size={14} /> All customers</Link>

      <PageHeader
        title={customer.name}
        subtitle={`Customer #${customer.id}`}
        action={
          <button className="btn-primary" onClick={() => setPayOpen(true)} disabled={+customer.creditBalance <= 0}>
            <Plus size={16} /> Record payment
          </button>
        }
      />

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center gap-3 mb-4">
              <Avatar name={customer.name} size="xl" />
              <div className="min-w-0">
                <div className="font-semibold truncate">{customer.name}</div>
                <div className="text-xs text-slate-400">Since {new Date(customer.createdAt || Date.now()).toLocaleDateString()}</div>
              </div>
            </div>
            <div className="space-y-2 text-sm text-slate-600">
              {customer.email && <Row icon={Mail}>{customer.email}</Row>}
              {customer.phone && <Row icon={Phone}>{customer.phone}</Row>}
              {customer.address && <Row icon={MapPin}>{customer.address}</Row>}
            </div>
          </div>

          <div className="card p-5">
            <div>
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Unpaid Amount</div>
              <div className={`text-3xl font-bold tracking-tightish ${+customer.creditBalance > 0 ? 'text-amber-600' : 'text-slate-400'}`}>
                {money(customer.creditBalance)}
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-3">
              <Metric label="Total borrowed" value={money(totals.borrow)} tone="amber" />
              <Metric label="Total paid" value={money(totals.paid)} tone="emerald" />
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="section-title">Ledger</h3>
              <p className="text-xs text-slate-500 mt-0.5">Borrows and payments in reverse chronological order</p>
            </div>
            <Badge tone="neutral">{ledger.length} entr{ledger.length === 1 ? 'y' : 'ies'}</Badge>
          </div>
          {ledger.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="No ledger activity yet"
              description="Credit sales and payments will appear here."
              className="m-5"
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {ledger.map(e => (
                <div key={e.id} className="px-5 py-3.5 flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl grid place-items-center ${
                    e.type === 'BORROW' ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'
                  }`}>
                    {e.type === 'BORROW' ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{e.note}</div>
                    <div className="text-xs text-slate-500">{e.date} · {e.type === 'BORROW' ? 'Borrow' : `Payment${e.method ? ' · ' + e.method : ''}`}</div>
                  </div>
                  <div className={`font-semibold tabular-nums ${e.type === 'BORROW' ? 'text-amber-600' : 'text-emerald-600'}`}>
                    {e.type === 'BORROW' ? '+' : '−'}{money(e.amount)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        title="Record payment"
        subtitle={`From ${customer.name}`}
        footer={<>
          <button className="btn-secondary" onClick={() => setPayOpen(false)} disabled={busy}>Cancel</button>
          <button className="btn-primary" onClick={submit} disabled={busy || !(+pay.amount > 0)}>Save payment</button>
        </>}
      >
        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="label">Amount</span>
            <input type="number" step="0.01" min="0.01" className="input text-lg" value={pay.amount}
              onChange={e => setPay({ ...pay, amount: e.target.value })} autoFocus placeholder="0.00" />
            <div className="help">Outstanding balance: <span className="font-medium text-slate-700">{money(customer.creditBalance)}</span></div>
          </label>
          <div>
            <span className="label">Method</span>
            <div className="grid grid-cols-3 gap-2">
              {['Cash', 'Bank', 'UPI'].map(m => (
                <button key={m} type="button" onClick={() => setPay({ ...pay, method: m })}
                  className={`px-3 py-2.5 rounded-xl border text-sm font-medium transition ${
                    pay.method === m ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}>{m}</button>
              ))}
            </div>
          </div>
          <label className="block">
            <span className="label">Note</span>
            <input className="input" value={pay.note} onChange={e => setPay({ ...pay, note: e.target.value })} placeholder="Optional" />
          </label>
        </form>
      </Modal>
    </>
  );
}

function Row({ icon: Icon, children }) {
  return <div className="flex items-center gap-2 min-w-0"><Icon size={14} className="text-slate-400 shrink-0" /><span className="truncate">{children}</span></div>;
}
function Metric({ label, value, tone }) {
  return (
    <div>
      <div className="text-[10px] text-slate-400 uppercase tracking-wider">{label}</div>
      <div className={`text-sm font-semibold tabular-nums mt-0.5 ${tone === 'amber' ? 'text-amber-600' : 'text-emerald-600'}`}>{value}</div>
    </div>
  );
}
