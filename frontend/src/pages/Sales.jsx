import { useEffect, useMemo, useState } from 'react';
import { Plus, ShoppingCart, Trash2, ChevronRight, ChevronLeft, Check, Pencil, User, Package, FileText, Search, LayoutGrid, List, X } from 'lucide-react';
import { api, endpoints } from '../api/client.js';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Badge from '../components/Badge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { SkeletonGrid } from '../components/Spinner.jsx';
import { useMoney } from '../hooks/useMoney.js';
import { useToast } from '../hooks/useToast.jsx';
import { CustomFieldsFieldset, CustomFieldsDisplay } from '../components/CustomFields.jsx';
import ComboBox from '../components/ComboBox.jsx';

const VIEW_KEY = 'crm.sales.view';

export default function Sales() {
  const money = useMoney();
  const toast = useToast();
  const [sales, setSales] = useState(null);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('ALL');
  const [view, setView] = useState(() => localStorage.getItem(VIEW_KEY) || 'cards');

  useEffect(() => { localStorage.setItem(VIEW_KEY, view); }, [view]);

  const load = () => {
    api.get(endpoints.sales).then(r => setSales(r.data));
    api.get(endpoints.products).then(r => setProducts(r.data));
    api.get(endpoints.customers).then(r => setCustomers(r.data));
  };
  useEffect(() => { load(); }, []);

  const doDelete = async () => {
    const id = deleting?.id;
    try {
      await api.delete(`${endpoints.sales}/${id}`);
      toast.success(`Sale #${id} deleted. Stock restored.`);
      setDeleting(null); load();
    } catch {}
  };

  const downloadInvoice = async (sale) => {
    try {
      const r = await api.get(endpoints.saleInvoice(sale.id), { responseType: 'blob' });
      const url = URL.createObjectURL(r.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${sale.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {}
  };

  const filtered = useMemo(() => {
    if (!sales) return null;
    const q = query.trim().toLowerCase();
    return sales.filter(s => {
      if (status !== 'ALL' && s.status !== status) return false;
      if (!q) return true;
      const customer = customers.find(c => c.id === s.customerId);
      return (
        String(s.id).includes(q) ||
        (customer?.name || '').toLowerCase().includes(q) ||
        (s.notes || '').toLowerCase().includes(q) ||
        (s.status || '').toLowerCase().includes(q)
      );
    });
  }, [sales, customers, query, status]);

  const totalRevenue = filtered ? filtered.reduce((s, x) => s + (+x.total || 0), 0) : 0;
  const totalProfit = filtered ? filtered.reduce((s, x) => s + (+x.profit || 0), 0) : 0;

  const statusCounts = useMemo(() => {
    const counts = { ALL: 0, PAID: 0, CREDIT: 0, CANCELLED: 0 };
    (sales || []).forEach(s => {
      counts.ALL += 1;
      if (counts[s.status] !== undefined) counts[s.status] += 1;
    });
    return counts;
  }, [sales]);

  return (
    <>
      <PageHeader
        title="Sales"
        subtitle={filtered
          ? `${filtered.length} of ${sales?.length || 0} orders · ${money(totalRevenue)} revenue · ${money(totalProfit)} profit`
          : 'Create and review sales orders'}
        action={<button className="btn-primary" onClick={() => setEditing({})}><Plus size={16} /> New sale</button>}
      />

      {sales && sales.length > 0 && (
        <div className="mb-4 flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1 md:max-w-md">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9 pr-9"
              placeholder="Search by #, customer, status, notes…"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                aria-label="Clear search"
              ><X size={14} /></button>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { key: 'ALL',       label: 'All' },
              { key: 'PAID',      label: 'Paid' },
              { key: 'CREDIT',    label: 'Credit' },
              { key: 'CANCELLED', label: 'Cancelled' },
            ].map(s => (
              <button
                key={s.key}
                type="button"
                onClick={() => setStatus(s.key)}
                className={`px-2.5 h-8 rounded-lg text-xs font-medium transition inline-flex items-center gap-1.5 ${
                  status === s.key
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                {s.label}
                <span className={`text-[10px] ${status === s.key ? 'text-white/80' : 'text-slate-400'}`}>
                  {statusCounts[s.key] ?? 0}
                </span>
              </button>
            ))}
          </div>

          <div className="ml-auto inline-flex p-0.5 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setView('cards')}
              className={`px-2.5 h-7 rounded-md text-xs font-medium transition inline-flex items-center gap-1.5 ${
                view === 'cards' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
              aria-label="Card view"
            ><LayoutGrid size={13} /> Cards</button>
            <button
              type="button"
              onClick={() => setView('table')}
              className={`px-2.5 h-7 rounded-md text-xs font-medium transition inline-flex items-center gap-1.5 ${
                view === 'table' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
              aria-label="Table view"
            ><List size={13} /> Table</button>
          </div>
        </div>
      )}

      {sales === null ? <SkeletonGrid count={6} /> :
       sales.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="No sales yet"
          description="Record your first sale to start tracking revenue and profit."
          action={<button className="btn-primary" onClick={() => setEditing({})}><Plus size={16} /> New sale</button>}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching sales"
          description="Try a different search or clear the filter."
          action={<button className="btn-secondary" onClick={() => { setQuery(''); setStatus('ALL'); }}>Clear filters</button>}
        />
      ) : view === 'cards' ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(s => {
            const customer = customers.find(c => c.id === s.customerId);
            const tone = s.status === 'PAID' ? 'success' : s.status === 'CREDIT' ? 'warning' : 'neutral';
            return (
              <div key={s.id} className="card card-hover p-5 flex flex-col">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 grid place-items-center">
                    <ShoppingCart size={18} />
                  </div>
                  <Badge tone={tone}>{s.status}</Badge>
                </div>
                <div className="mt-3">
                  <div className="font-medium text-slate-900">Sale #{s.id}</div>
                  <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                    <User size={11} /> {customer?.name || 'Walk-in'} · {s.saleDate}
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase tracking-wider">Total</div>
                    <div className="font-semibold tabular-nums">{money(s.total)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400 uppercase tracking-wider">Profit</div>
                    <div className="font-semibold text-emerald-600 tabular-nums">{money(s.profit)}</div>
                  </div>
                </div>
                <CustomFieldsDisplay module="sale" values={s.extra || {}} builtIns={{ total: s.total, profit: s.profit }} />
                <div className="mt-auto pt-4 border-t border-slate-100 flex justify-end gap-1 mt-4">
                  <button className="btn-ghost btn-sm" onClick={() => downloadInvoice(s)}><FileText size={14} /> Invoice</button>
                  <button className="btn-ghost btn-sm" onClick={() => setEditing(s)}><Pencil size={14} /> Edit</button>
                  <button className="btn-ghost btn-sm text-rose-600 hover:bg-rose-50" onClick={() => setDeleting(s)}><Trash2 size={14} /> Delete</button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50/70 border-b border-slate-100">
                <tr className="text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="text-left font-semibold px-4 py-3">#</th>
                  <th className="text-left font-semibold px-4 py-3">Date</th>
                  <th className="text-left font-semibold px-4 py-3">Customer</th>
                  <th className="text-left font-semibold px-4 py-3">Status</th>
                  <th className="text-left font-semibold px-4 py-3">Items</th>
                  <th className="text-right font-semibold px-4 py-3">Total</th>
                  <th className="text-right font-semibold px-4 py-3">Profit</th>
                  <th className="text-right font-semibold px-4 py-3 w-px whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(s => {
                  const customer = customers.find(c => c.id === s.customerId);
                  const tone = s.status === 'PAID' ? 'success' : s.status === 'CREDIT' ? 'warning' : 'neutral';
                  const itemCount = (s.items || []).reduce((a, b) => a + (b.quantity || 0), 0);
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/60 transition">
                      <td className="px-4 py-3 font-medium tabular-nums">#{s.id}</td>
                      <td className="px-4 py-3 text-slate-600 tabular-nums">{s.saleDate}</td>
                      <td className="px-4 py-3 text-slate-800">{customer?.name || <span className="text-slate-400">Walk-in</span>}</td>
                      <td className="px-4 py-3"><Badge tone={tone}>{s.status}</Badge></td>
                      <td className="px-4 py-3 text-slate-600 tabular-nums">{itemCount}</td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums">{money(s.total)}</td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums text-emerald-600">{money(s.profit)}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex gap-1">
                          <button className="btn-icon" onClick={() => downloadInvoice(s)} title="Download invoice"><FileText size={14} /></button>
                          <button className="btn-icon" onClick={() => setEditing(s)} title="Edit"><Pencil size={14} /></button>
                          <button className="btn-icon text-rose-600 hover:bg-rose-50" onClick={() => setDeleting(s)} title="Delete"><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <SaleModal
        open={!!editing}
        existing={editing?.id ? editing : null}
        onClose={() => setEditing(null)}
        products={products}
        customers={customers}
        onSaved={(saved, wasEdit) => {
          toast.success(wasEdit ? `Sale #${saved.id} updated.` : `Sale #${saved.id} recorded (${money(saved.total)}).`);
          setEditing(null); load();
        }}
      />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={doDelete}
        title="Delete sale"
        message={`Delete sale #${deleting?.id}? Stock will be restored and the ledger entry removed.`}
      />
    </>
  );
}

function SaleModal({ open, existing, onClose, products, customers, onSaved }) {
  const money = useMoney();
  const [step, setStep] = useState(1);
  const [customerId, setCustomerId] = useState('');
  const [status, setStatus] = useState('PAID');
  const [items, setItems] = useState([]);
  const [extra, setExtra] = useState({});

  useEffect(() => {
    if (!open) return;
    setStep(1);
    if (existing) {
      setCustomerId(existing.customerId || '');
      setStatus(existing.status || 'PAID');
      setItems((existing.items || []).map(it => ({ productId: it.productId, quantity: it.quantity })));
      setExtra(existing.extra || {});
    } else {
      setCustomerId(''); setStatus('PAID'); setItems([]); setExtra({});
    }
  }, [open, existing]);

  const total = useMemo(() => items.reduce((sum, it) => {
    const p = products.find(x => x.id === it.productId);
    return sum + (p ? p.unitPrice * it.quantity : 0);
  }, 0), [items, products]);

  const addProduct = (pid) => {
    if (items.find(i => i.productId === pid)) return;
    setItems([...items, { productId: pid, quantity: 1 }]);
  };
  const updateQty = (pid, qty) => setItems(items.map(i => i.productId === pid ? { ...i, quantity: Math.max(1, qty) } : i));
  const removeItem = (pid) => setItems(items.filter(i => i.productId !== pid));

  const save = async () => {
    if (items.length === 0) return;
    const payload = { customerId: customerId || null, status, items, extra };
    try {
      const r = existing?.id
        ? await api.put(`${endpoints.sales}/${existing.id}`, payload)
        : await api.post(endpoints.sales, payload);
      onSaved(r.data, !!existing?.id);
    } catch {}
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={existing ? `Edit sale #${existing.id}` : 'New sale'}
      subtitle={`Step ${step} of 3 · ${step === 1 ? 'Customer & payment' : step === 2 ? 'Cart' : 'Review & confirm'}`}
      size="lg"
      footer={<>
        {step > 1 && <button className="btn-secondary" onClick={() => setStep(step - 1)}><ChevronLeft size={16} /> Back</button>}
        {step < 3 && (
          <button className="btn-primary" disabled={step === 2 && items.length === 0} onClick={() => setStep(step + 1)}>
            Next <ChevronRight size={16} />
          </button>
        )}
        {step === 3 && <button className="btn-primary" onClick={save}><Check size={16} /> Confirm sale</button>}
      </>}
    >
      <Stepper step={step} />

      {step === 1 && (
        <div className="space-y-4">
          <label className="block">
            <span className="label">Customer</span>
            <ComboBox
              value={customerId === '' ? '__walkin' : customerId}
              onChange={(v) => setCustomerId(v === '__walkin' ? '' : v)}
              items={[
                { value: '__walkin', label: 'Walk-in customer' },
                ...customers.map(c => ({ value: c.id, label: c.name, sub: c.email || c.phone })),
              ]}
              placeholder="Search customer…"
            />
          </label>
          <div>
            <span className="label">Payment</span>
            <div className="grid grid-cols-2 gap-2">
              {[
                { key: 'PAID',   label: 'Paid now',  hint: 'Posts income to the ledger immediately' },
                { key: 'CREDIT', label: 'On credit', hint: 'Adds to customer credit balance' },
              ].map(s => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setStatus(s.key)}
                  className={`px-4 py-3 rounded-xl border text-left transition ${
                    status === s.key ? 'border-brand-500 bg-brand-50 text-brand-700 shadow-sm' : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <div className="font-medium text-sm">{s.label}</div>
                  <div className="text-xs opacity-75 mt-0.5">{s.hint}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <ComboBox
            value=""
            onChange={(v) => { if (v) addProduct(+v); }}
            items={products
              .filter(p => p.stock > 0 && !items.find(i => i.productId === p.id))
              .map(p => ({ value: p.id, label: p.name, sub: `${money(p.unitPrice)} · stock ${p.stock} · ${p.sku}` }))}
            placeholder="+ Add product to cart…"
            emptyLabel="All in-stock products added"
          />
          <div className="space-y-2">
            {items.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-slate-200 py-10 text-center text-sm text-slate-400">
                <Package size={24} className="mx-auto mb-2 opacity-50" />
                Cart is empty
              </div>
            ) : items.map(it => {
              const p = products.find(x => x.id === it.productId);
              if (!p) return null;
              return (
                <div key={it.productId} className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-white hover:border-slate-200 transition">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{p.name}</div>
                    <div className="text-xs text-slate-500">{money(p.unitPrice)} · stock {p.stock}</div>
                  </div>
                  <input
                    type="number"
                    min="1"
                    max={p.stock}
                    className="input w-20 text-center"
                    value={it.quantity}
                    onChange={e => updateQty(it.productId, +e.target.value)}
                  />
                  <div className="w-24 text-right text-sm font-semibold tabular-nums">{money(p.unitPrice * it.quantity)}</div>
                  <button className="btn-icon text-rose-600 hover:bg-rose-50" onClick={() => removeItem(it.productId)}><Trash2 size={14} /></button>
                </div>
              );
            })}
          </div>
          {items.length > 0 && (
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <span className="text-sm text-slate-500">Subtotal ({items.length} item{items.length === 1 ? '' : 's'})</span>
              <span className="text-lg font-semibold tabular-nums">{money(total)}</span>
            </div>
          )}
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <div className="card bg-slate-50 border-slate-100 p-4 space-y-2">
            <Summary label="Customer" value={customers.find(c => c.id === +customerId)?.name || 'Walk-in'} />
            <Summary label="Payment" value={<Badge tone={status === 'PAID' ? 'success' : 'warning'}>{status}</Badge>} />
            <Summary label="Items" value={`${items.length}`} />
          </div>
          <div className="flex items-center justify-between pt-2">
            <span className="text-sm text-slate-500">Total</span>
            <span className="text-2xl font-semibold tabular-nums">{money(total)}</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <CustomFieldsFieldset module="sale" values={extra} onChange={setExtra} builtIns={{ total, profit: 0 }} />
          </div>
        </div>
      )}
    </Modal>
  );
}

function Stepper({ step }) {
  return (
    <div className="flex items-center gap-2 mb-6">
      {[1, 2, 3].map(n => (
        <div key={n} className="flex items-center gap-2 flex-1">
          <div className={`w-7 h-7 rounded-full grid place-items-center text-xs font-semibold transition ${
            n < step ? 'bg-brand-600 text-white' : n === step ? 'bg-brand-600 text-white ring-4 ring-brand-100' : 'bg-slate-100 text-slate-500'
          }`}>{n}</div>
          {n < 3 && <div className={`flex-1 h-0.5 rounded transition ${n < step ? 'bg-brand-600' : 'bg-slate-200'}`} />}
        </div>
      ))}
    </div>
  );
}

function Summary({ label, value }) {
  return (
    <div className="flex justify-between items-center text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
