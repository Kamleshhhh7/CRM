import { useEffect, useMemo, useState } from 'react';
import { Plus, Truck, Trash2, Pencil, Package } from 'lucide-react';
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

export default function Purchases() {
  const money = useMoney();
  const toast = useToast();
  const [list, setList] = useState(null);
  const [products, setProducts] = useState([]);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const load = () => {
    api.get(endpoints.purchases).then(r => setList(r.data));
    api.get(endpoints.products).then(r => setProducts(r.data));
  };
  useEffect(() => { load(); }, []);

  const doDelete = async () => {
    const id = deleting?.id;
    try {
      await api.delete(`${endpoints.purchases}/${id}`);
      toast.success(`Purchase #${id} deleted. Stock adjusted.`);
      setDeleting(null); load();
    } catch {}
  };

  const totalSpent = list ? list.reduce((s, p) => s + (+p.total || 0), 0) : 0;

  return (
    <>
      <PageHeader
        title="Purchases"
        subtitle={list ? `${list.length} orders · ${money(totalSpent)} spent` : 'Record stock coming in from suppliers'}
        action={<button className="btn-primary" onClick={() => setEditing({})}><Plus size={16} /> New purchase</button>}
      />

      {list === null ? <SkeletonGrid count={6} /> :
       list.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No purchases yet"
          description="Record stock coming in from suppliers to grow inventory."
          action={<button className="btn-primary" onClick={() => setEditing({})}><Plus size={16} /> New purchase</button>}
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.map(p => (
            <div key={p.id} className="card card-hover p-5 flex flex-col">
              <div className="flex items-center justify-between gap-2">
                <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 grid place-items-center">
                  <Truck size={18} />
                </div>
                <div className="flex gap-1.5 items-center">
                  {p.paymentMode && (
                    <Badge tone={
                      p.paymentMode === 'CASH' ? 'success' :
                      p.paymentMode === 'CARD' ? 'info' :
                      p.paymentMode === 'UPI' ? 'brand' :
                      p.paymentMode === 'BANK_TRANSFER' ? 'neutral' : 'warning'
                    }>
                      {p.paymentMode}
                    </Badge>
                  )}
                  <Badge tone={p.status === 'RECEIVED' ? 'success' : p.status === 'PENDING' ? 'warning' : 'neutral'}>{p.status}</Badge>
                </div>
              </div>
              <div className="mt-3">
                <div className="font-medium text-slate-900">Purchase #{p.id}</div>
                <div className="text-xs text-slate-500 mt-0.5">{p.supplierName} · {p.purchaseDate}</div>
              </div>
              <div className="mt-4">
                <div className="text-[10px] text-slate-400 uppercase tracking-wider">Total</div>
                <div className="font-semibold text-slate-900 tabular-nums">{money(p.total)}</div>
              </div>
              <CustomFieldsDisplay module="purchase" values={p.extra || {}} builtIns={{ total: p.total }} />
              <div className="mt-auto pt-4 border-t border-slate-100 flex justify-end gap-1 mt-4">
                <button className="btn-ghost btn-sm" onClick={() => setEditing(p)}><Pencil size={14} /> Edit</button>
                <button className="btn-ghost btn-sm text-rose-600 hover:bg-rose-50" onClick={() => setDeleting(p)}><Trash2 size={14} /> Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <PurchaseModal
        open={!!editing}
        existing={editing?.id ? editing : null}
        onClose={() => setEditing(null)}
        products={products}
        pastSuppliers={list ? [...new Set(list.map(p => (p.supplierName || '').trim()).filter(Boolean))] : []}
        onSaved={(saved, wasEdit) => {
          toast.success(wasEdit ? `Purchase #${saved.id} updated.` : `Purchase #${saved.id} received (${money(saved.total)}).`);
          setEditing(null); load();
        }}
      />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={doDelete}
        title="Delete purchase"
        message={`Delete purchase #${deleting?.id}? Stock will be reduced and the ledger entry removed.`}
      />
    </>
  );
}

function PurchaseModal({ open, existing, onClose, products, pastSuppliers = [], onSaved }) {
  const money = useMoney();
  const [supplier, setSupplier] = useState('');
  const [items, setItems] = useState([]);
  const [extra, setExtra] = useState({});
  const [paymentMode, setPaymentMode] = useState('CASH');
  const [status, setStatus] = useState('RECEIVED');

  useEffect(() => {
    if (!open) return;
    if (existing) {
      setSupplier(existing.supplierName || '');
      setItems((existing.items || []).map(i => ({ productId: i.productId, quantity: i.quantity, unitCost: +i.unitCost })));
      setExtra(existing.extra || {});
      setPaymentMode(existing.paymentMode || 'CASH');
      setStatus(existing.status || 'RECEIVED');
    } else {
      setSupplier(''); setItems([]); setExtra({}); setPaymentMode('CASH'); setStatus('RECEIVED');
    }
  }, [open, existing]);

  const total = useMemo(() => items.reduce((s, i) => s + i.unitCost * i.quantity, 0), [items]);

  const addProduct = (pid) => {
    const p = products.find(x => x.id === pid);
    if (!p || items.find(i => i.productId === pid)) return;
    setItems([...items, { productId: pid, quantity: 1, unitCost: +p.costPrice }]);
  };
  const update = (pid, patch) => setItems(items.map(i => i.productId === pid ? { ...i, ...patch } : i));
  const remove = (pid) => setItems(items.filter(i => i.productId !== pid));

  const save = async () => {
    if (!supplier?.trim() || items.length === 0) return;
    const payload = { supplierName: supplier, items, extra, paymentMode, status };
    try {
      const r = existing?.id
        ? await api.put(`${endpoints.purchases}/${existing.id}`, payload)
        : await api.post(endpoints.purchases, payload);
      onSaved(r.data, !!existing?.id);
    } catch {}
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={existing ? `Edit purchase #${existing.id}` : 'New purchase'}
      subtitle="Received stock updates inventory automatically"
      size="lg"
      footer={<>
        <button className="btn-secondary" onClick={onClose}>Cancel</button>
        <button className="btn-primary" disabled={!supplier || items.length === 0} onClick={save}>
          {existing ? 'Save changes' : 'Receive stock'}
        </button>
      </>}
    >
      <div className="space-y-4">
        <label className="block">
          <span className="label">Supplier</span>
          <ComboBox allowFreeText value={supplier} onChange={(v) => setSupplier(v)}
            items={pastSuppliers.map(s => ({ value: s, label: s }))}
            placeholder="e.g. Globex Distribution"
            emptyLabel="No previous suppliers" />
        </label>

        <ComboBox
          value=""
          onChange={(v) => { if (v) addProduct(+v); }}
          items={products
            .filter(p => !items.find(i => i.productId === p.id))
            .map(p => ({ value: p.id, label: p.name, sub: `${p.sku} · stock ${p.stock}` }))}
          placeholder="+ Add product…"
          emptyLabel="All products added"
        />

        <div className="space-y-2">
          {items.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed border-slate-200 py-8 text-center text-sm text-slate-400">
              <Package size={20} className="mx-auto mb-2 opacity-50" />
              No items added
            </div>
          ) : items.map(it => {
            const p = products.find(x => x.id === it.productId);
            if (!p) return null;
            return (
              <div key={it.productId} className="p-3 rounded-xl border border-slate-100 bg-slate-50/50 grid grid-cols-12 gap-2 items-end">
                <div className="col-span-12 sm:col-span-5">
                  <div className="text-sm font-medium truncate">{p.name}</div>
                  <div className="text-xs text-slate-500">{p.sku}</div>
                </div>
                <label className="col-span-5 sm:col-span-3">
                  <span className="label">Qty</span>
                  <input type="number" min="1" className="input" value={it.quantity}
                    onChange={e => update(it.productId, { quantity: Math.max(1, +e.target.value) })} />
                </label>
                <label className="col-span-5 sm:col-span-3">
                  <span className="label">Unit cost</span>
                  <input type="number" step="0.01" className="input" value={it.unitCost}
                    onChange={e => update(it.productId, { unitCost: +e.target.value })} />
                </label>
                <button className="btn-icon col-span-2 sm:col-span-1 text-rose-600 hover:bg-rose-50" onClick={() => remove(it.productId)}><Trash2 size={16} /></button>
              </div>
            );
          })}
        </div>

        <div className="flex justify-between pt-3 border-t border-slate-100">
          <span className="text-sm text-slate-500">Total</span>
          <span className="text-xl font-semibold tabular-nums">{money(total)}</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block col-span-2 sm:col-span-1">
            <span className="label">Payment Mode</span>
            <select className="input" value={paymentMode} onChange={e => setPaymentMode(e.target.value)}>
              <option value="CASH">Cash</option>
              <option value="CARD">Card</option>
              <option value="UPI">UPI</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CREDIT">Credit</option>
            </select>
          </label>
          <label className="block col-span-2 sm:col-span-1">
            <span className="label">Status</span>
            <select className="input" value={status} onChange={e => setStatus(e.target.value)}>
              <option value="RECEIVED">Received</option>
              <option value="PENDING">Pending</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <CustomFieldsFieldset module="purchase" values={extra} onChange={setExtra} builtIns={{ total }} />
        </div>
      </div>
    </Modal>
  );
}
