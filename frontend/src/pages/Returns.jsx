import { useEffect, useMemo, useState } from 'react';
import { Plus, Undo2, Package, Receipt, Trash2 } from 'lucide-react';
import { api, endpoints } from '../api/client.js';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import Badge from '../components/Badge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ComboBox from '../components/ComboBox.jsx';
import { SkeletonGrid } from '../components/Spinner.jsx';
import { useMoney } from '../hooks/useMoney.js';
import { useToast } from '../hooks/useToast.jsx';

export default function Returns() {
  const money = useMoney();
  const toast = useToast();
  const [returns, setReturns] = useState(null);
  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const load = () => {
    api.get(endpoints.returns).then(r => setReturns(r.data));
    api.get(endpoints.sales).then(r => setSales(r.data));
    api.get(endpoints.products).then(r => setProducts(r.data));
  };
  useEffect(load, []);

  const productName = (id) => products.find(p => p.id === id)?.name || `Product #${id}`;
  const productSku = (id) => products.find(p => p.id === id)?.sku || '';

  const totals = useMemo(() => {
    if (!returns) return { count: 0, units: 0, refund: 0 };
    return returns.reduce((acc, r) => ({
      count: acc.count + 1,
      units: acc.units + (r.quantity || 0),
      refund: acc.refund + Number(r.refundAmount || 0),
    }), { count: 0, units: 0, refund: 0 });
  }, [returns]);

  const doDelete = async () => {
    if (!deleting) return;
    try {
      await api.delete(endpoints.returnById(deleting.id));
      toast.success('Return reverted. Stock and finance re-adjusted.');
      setDeleting(null);
      load();
    } catch {}
  };

  return (
    <>
      <PageHeader
        title="Returns & refunds"
        subtitle={
          returns
            ? `${totals.count} returns · ${totals.units} units · ${money(totals.refund)} refunded`
            : 'Process product returns and refunds'
        }
        action={<button className="btn-primary" onClick={() => setCreating(true)}><Plus size={16} /> New return</button>}
      />

      {!returns ? (
        <SkeletonGrid />
      ) : returns.length === 0 ? (
        <EmptyState
          icon={Undo2}
          title="No returns yet"
          description="When a customer returns a product, record it here to adjust stock and finance automatically."
          action={<button className="btn-primary" onClick={() => setCreating(true)}><Plus size={16} /> New return</button>}
        />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Date</th>
                <th className="text-left px-4 py-3 font-medium">Product</th>
                <th className="text-left px-4 py-3 font-medium">Sale</th>
                <th className="text-right px-4 py-3 font-medium">Qty</th>
                <th className="text-right px-4 py-3 font-medium">Refund</th>
                <th className="text-left px-4 py-3 font-medium">Reason</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {returns.map(r => (
                <tr key={r.id} className="hover:bg-slate-50/50">
                  <td className="px-4 py-3 text-slate-600">{r.returnDate}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{productName(r.productId)}</div>
                    <div className="text-xs text-slate-400">{productSku(r.productId)}</div>
                  </td>
                  <td className="px-4 py-3"><Badge tone="neutral" icon={Receipt}>#{r.saleId}</Badge></td>
                  <td className="px-4 py-3 text-right tabular-nums">{r.quantity}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-semibold text-rose-600">-{money(r.refundAmount)}</td>
                  <td className="px-4 py-3 text-slate-600 truncate max-w-[240px]">{r.reason || '—'}</td>
                  <td className="px-4 py-3 text-right">
                    <button className="btn-icon text-rose-500 hover:text-rose-700" onClick={() => setDeleting(r)} aria-label="Revert">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {creating && (
        <ReturnEditor
          sales={sales}
          products={products}
          onClose={() => setCreating(false)}
          onSaved={() => { setCreating(false); load(); }}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        title="Revert this return?"
        message="Stock will be reduced again and the refund entry will be removed."
        confirmLabel="Revert"
        onClose={() => setDeleting(null)}
        onConfirm={doDelete}
      />
    </>
  );
}

function ReturnEditor({ sales, products, onClose, onSaved }) {
  const money = useMoney();
  const toast = useToast();
  const [saleId, setSaleId] = useState('');
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [refundAmount, setRefundAmount] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const sale = useMemo(() => sales.find(s => String(s.id) === String(saleId)), [sales, saleId]);
  const eligibleLines = sale?.items || [];
  const selectedLine = eligibleLines.find(it => String(it.productId) === String(productId));

  const defaultRefund = useMemo(() => {
    if (!selectedLine || !quantity) return '';
    return (Number(selectedLine.unitPrice) * Number(quantity)).toFixed(2);
  }, [selectedLine, quantity]);

  const save = async () => {
    if (!saleId || !productId || !quantity) {
      toast.error('Pick a sale, product and quantity.');
      return;
    }
    setBusy(true);
    try {
      await api.post(endpoints.returns, {
        saleId: Number(saleId),
        productId: Number(productId),
        quantity: Number(quantity),
        refundAmount: refundAmount === '' ? null : Number(refundAmount),
        reason: reason || null,
      });
      toast.success('Return recorded. Stock and finance updated.');
      onSaved();
    } catch {
    } finally {
      setBusy(false);
    }
  };

  const productLabel = (id) => {
    const p = products.find(x => x.id === id);
    return p ? `${p.name} (${p.sku})` : `#${id}`;
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Record a return"
      subtitle="Choose the original sale and the product being returned."
      size="md"
      footer={<>
        <button className="btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
        <button className="btn-primary" onClick={save} disabled={busy || !saleId || !productId}>Record return</button>
      </>}
    >
      <div className="space-y-4">
        <div>
          <span className="label">Sale</span>
          <ComboBox
            value={saleId}
            onChange={(v) => { setSaleId(v); setProductId(''); }}
            items={sales
              .filter(s => s.status !== 'CANCELLED' && (s.items || []).length > 0)
              .map(s => ({
                value: s.id,
                label: `Sale #${s.id} · ${s.saleDate}`,
                sub: `${money(s.total)} · ${s.status}`,
              }))}
            placeholder="Pick a sale"
          />
        </div>

        {sale && (
          <div>
            <span className="label">Product</span>
            <ComboBox
              value={productId}
              onChange={(v) => setProductId(v)}
              items={eligibleLines.map(it => ({
                value: it.productId,
                label: productLabel(it.productId),
                sub: `${it.quantity} × ${money(it.unitPrice)}`,
              }))}
              placeholder="Pick a product from the sale"
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="label">Quantity</span>
            <input
              type="number"
              min="1"
              max={selectedLine?.quantity || undefined}
              className="input"
              value={quantity}
              onChange={e => setQuantity(e.target.value)}
            />
            {selectedLine && <div className="text-xs text-slate-400 mt-1">Originally sold: {selectedLine.quantity}</div>}
          </label>
          <label className="block">
            <span className="label">Refund amount</span>
            <input
              type="number"
              min="0"
              step="0.01"
              className="input"
              value={refundAmount}
              placeholder={defaultRefund || '0.00'}
              onChange={e => setRefundAmount(e.target.value)}
            />
            {defaultRefund && <div className="text-xs text-slate-400 mt-1">Default: {money(defaultRefund)}</div>}
          </label>
        </div>

        <label className="block">
          <span className="label">Reason (optional)</span>
          <textarea
            className="input"
            rows="2"
            value={reason}
            onChange={e => setReason(e.target.value)}
            placeholder="Damaged, wrong item, customer changed mind…"
          />
        </label>

        {sale && selectedLine && quantity > 0 && (
          <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 space-y-1">
            <div className="flex justify-between"><span>Stock increase</span><span className="tabular-nums">+{quantity} unit(s)</span></div>
            <div className="flex justify-between"><span>Refund posted</span><span className="tabular-nums text-rose-600">-{money(refundAmount || defaultRefund)}</span></div>
            <div className="flex justify-between"><span>Sale total adjustment</span><span className="tabular-nums">-{money(refundAmount || defaultRefund)}</span></div>
          </div>
        )}
      </div>
    </Modal>
  );
}
