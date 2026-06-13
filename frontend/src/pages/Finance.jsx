import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, ArrowDownRight, Wallet, Plus, Trash2, Receipt } from 'lucide-react';
import { api, endpoints } from '../api/client.js';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ComboBox from '../components/ComboBox.jsx';
import Badge from '../components/Badge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { FullPageSpinner } from '../components/Spinner.jsx';
import { useMoney } from '../hooks/useMoney.js';
import { useToast } from '../hooks/useToast.jsx';

const EXPENSE_CATS = ['Rent', 'Salary', 'Utilities', 'Supplies', 'Travel', 'Marketing', 'Bank fees', 'Other'];
const INCOME_CATS  = ['Bank deposit', 'Investment', 'Refund', 'Other'];

export default function Finance() {
  const money = useMoney();
  const toast = useToast();
  const [entries, setEntries] = useState(null);
  const [mode, setMode] = useState(null);
  const [form, setForm] = useState(blankForm());
  const [deleting, setDeleting] = useState(null);

  const load = () => api.get(endpoints.ledger).then(r => setEntries(r.data));
  useEffect(() => { load(); }, []);

  const { income, expense, net } = useMemo(() => {
    if (!entries) return { income: 0, expense: 0, net: 0 };
    let i = 0, e = 0;
    for (const x of entries) (x.type === 'INCOME' ? i += +x.amount : e += +x.amount);
    return { income: i, expense: e, net: i - e };
  }, [entries]);

  const open = (m) => { setMode(m); setForm(blankForm()); };

  const submit = async (e) => {
    e.preventDefault();
    const amount = Number(form.amount);
    if (!(amount > 0)) { toast.error('Amount must be greater than 0.'); return; }
    if (!form.category?.trim()) { toast.error('Category is required.'); return; }
    const url = mode === 'EXPENSE' ? endpoints.finExpense : endpoints.finIncome;
    try {
      await api.post(url, { amount, category: form.category, entryDate: form.entryDate, note: form.note });
      toast.success(`${mode === 'EXPENSE' ? 'Expense' : 'Income'} of ${money(amount)} recorded.`);
      setMode(null); load();
    } catch {}
  };

  const doDelete = async () => {
    try {
      await api.delete(endpoints.finDelete(deleting.id));
      toast.success('Entry deleted.');
      setDeleting(null); load();
    } catch {}
  };

  if (entries === null) return <FullPageSpinner />;

  return (
    <>
      <PageHeader
        title="Finance"
        subtitle="Ledger of income and expenses"
        action={<>
          <button className="btn-secondary" onClick={() => open('INCOME')}><Plus size={16} /> Income</button>
          <button className="btn-primary" onClick={() => open('EXPENSE')}><Plus size={16} /> Expense</button>
        </>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard label="Income" value={money(income)} tone="emerald" icon={ArrowUpRight} hint="All-time" />
        <StatCard label="Expenses" value={money(expense)} tone="rose" icon={ArrowDownRight} hint="All-time" />
        <StatCard label="Net position" value={money(net)} tone={net >= 0 ? 'brand' : 'rose'} icon={Wallet} hint={net >= 0 ? 'Profitable' : 'Loss-making'} />
      </div>

      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="section-title">Ledger</h3>
            <p className="text-xs text-slate-500 mt-0.5">Auto-posted sales + purchases, plus manual entries</p>
          </div>
          <Badge tone="neutral">{entries.length} entries</Badge>
        </div>
        {entries.length === 0 ? (
          <EmptyState icon={Receipt} title="No ledger entries yet" description="Make a sale or record an expense to see activity here." className="m-5" />
        ) : (
          <div className="divide-y divide-slate-100">
            {entries.map(e => (
              <div key={e.id} className="px-5 py-3.5 flex items-center gap-4 group hover:bg-slate-50 transition">
                <div className={`w-10 h-10 rounded-xl grid place-items-center ${
                  e.type === 'INCOME' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                }`}>
                  {e.type === 'INCOME' ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{e.note || e.category}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {e.entryDate} · {e.category}
                    {e.refType && e.refType !== 'MANUAL' && <> · <span className="text-slate-400">{e.refType.toLowerCase()}</span></>}
                  </div>
                </div>
                <div className={`font-semibold tabular-nums ${e.type === 'INCOME' ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {e.type === 'INCOME' ? '+' : '−'}{money(e.amount)}
                </div>
                {e.refType === 'MANUAL' && (
                  <button className="btn-icon text-rose-600 hover:bg-rose-50 opacity-0 group-hover:opacity-100 transition"
                    onClick={() => setDeleting(e)}>
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={!!mode}
        onClose={() => setMode(null)}
        title={mode === 'EXPENSE' ? 'Record expense' : 'Record income'}
        subtitle={mode === 'EXPENSE' ? 'Shop costs, bank fees, etc.' : 'Manual income (deposits, refunds)'}
        footer={<>
          <button className="btn-secondary" onClick={() => setMode(null)}>Cancel</button>
          <button className="btn-primary" onClick={submit} disabled={!(+form.amount > 0) || !form.category}>Save</button>
        </>}
      >
        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="label">Amount</span>
            <input type="number" step="0.01" min="0.01" className="input text-lg" value={form.amount}
              onChange={e => setForm({ ...form, amount: e.target.value })} autoFocus placeholder="0.00" />
          </label>
          <label className="block">
            <span className="label">Category</span>
            <ComboBox
              allowFreeText
              value={form.category}
              onChange={(v) => setForm({ ...form, category: v })}
              items={(mode === 'EXPENSE' ? EXPENSE_CATS : INCOME_CATS).map(c => ({ value: c, label: c }))}
              placeholder="e.g. Rent, Salary, …"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="label">Date</span>
              <input type="date" className="input" value={form.entryDate}
                onChange={e => setForm({ ...form, entryDate: e.target.value })} />
            </label>
            <label className="block">
              <span className="label">Note</span>
              <input className="input" value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="Optional" />
            </label>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={doDelete}
        title="Delete entry"
        message={`Delete "${deleting?.note || deleting?.category}"?`}
      />
    </>
  );
}

function blankForm() {
  return { amount: '', category: '', entryDate: new Date().toISOString().slice(0, 10), note: '' };
}
