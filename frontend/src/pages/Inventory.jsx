import { useEffect, useMemo, useState } from 'react';
import { Plus, Package, AlertTriangle, Pencil, Trash2, Upload, Search, X } from 'lucide-react';
import { api, endpoints } from '../api/client.js';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ComboBox from '../components/ComboBox.jsx';
import Badge from '../components/Badge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { SkeletonGrid } from '../components/Spinner.jsx';
import { useMoney } from '../hooks/useMoney.js';
import { useSettings } from '../hooks/useSettings.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { useToast } from '../hooks/useToast.jsx';
import { CustomFieldsFieldset, CustomFieldsDisplay } from '../components/CustomFields.jsx';

const blank = (reorder = 5) => ({ sku: '', name: '', category: '', unitPrice: 0, costPrice: 0, stock: 0, reorderLevel: reorder, extra: {} });

export default function Inventory() {
  const { settings } = useSettings();
  const money = useMoney();
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === 'ADMIN';
  const [items, setItems] = useState(null);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [importing, setImporting] = useState(false);

  const load = () => api.get(endpoints.products).then(r => setItems(r.data));
  useEffect(() => { load(); }, []);

  const categories = useMemo(() => {
    if (!items) return [];
    const set = new Set(items.map(p => (p.category || '').trim()).filter(Boolean));
    return [...set].sort().map(c => ({ value: c, label: c }));
  }, [items]);

  const filtered = useMemo(() => {
    if (!items) return [];
    const qv = q.toLowerCase().trim();
    if (!qv) return items;
    return items.filter(p =>
      [p.name, p.sku, p.category].some(v => (v || '').toLowerCase().includes(qv))
    );
  }, [items, q]);

  const save = async () => {
    if (!editing?.name?.trim() || !editing?.sku?.trim()) { toast.error('SKU and name are required.'); return; }
    try {
      if (editing.id) {
        await api.put(`${endpoints.products}/${editing.id}`, editing);
        toast.success(`Product "${editing.name}" updated.`);
      } else {
        await api.post(endpoints.products, editing);
        toast.success(`Product "${editing.name}" created.`);
      }
      setEditing(null); load();
    } catch {}
  };

  const doDelete = async () => {
    const name = deleting?.name;
    try {
      await api.delete(`${endpoints.products}/${deleting.id}`);
      toast.success(`Deleted "${name}".`);
      setDeleting(null); load();
    } catch {}
  };

  const doImport = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) { toast.error('Please choose a .csv file.'); return; }
    setImporting(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const r = await api.post(endpoints.productImport, fd, {
        headers: { 'Content-Type': 'multipart/form-data' }, silent: true,
      });
      const total = (r.data.created || 0) + (r.data.updated || 0);
      toast.success(`Imported ${total} product${total === 1 ? '' : 's'} (${r.data.created} new, ${r.data.updated} updated, ${r.data.skipped} skipped).`);
      await load();
    } catch (e) {
      toast.error(`Import failed: ${e.response?.data?.message || e.message}`);
    } finally {
      setImporting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Inventory"
        subtitle={`${items ? items.length : 0} products · ${items ? items.filter(p => p.stock <= p.reorderLevel).length : 0} low stock`}
        action={<>
          <label className="btn-secondary cursor-pointer">
            <Upload size={16} /> {importing ? 'Importing…' : 'Import CSV'}
            <input type="file" accept=".csv" className="hidden"
              onChange={e => { doImport(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
          <button className="btn-primary" onClick={() => setEditing(blank(settings?.defaultReorderLevel ?? 5))}>
            <Plus size={16} /> Add product
          </button>
        </>}
      />

      <div className="relative mb-5 max-w-md">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        <input
          className="input pl-10 pr-10"
          placeholder="Search by name, SKU, or category…"
          value={q}
          onChange={e => setQ(e.target.value)}
        />
        {q && (
          <button onClick={() => setQ('')} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600">
            <X size={14} />
          </button>
        )}
      </div>

      {items === null ? (
        <SkeletonGrid count={8} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Package}
          title={q ? 'No matches' : 'No products yet'}
          description={q ? `Nothing matches "${q}". Try another keyword or clear the search.` : 'Add your first product or import from CSV to get started.'}
          action={!q && <button className="btn-primary" onClick={() => setEditing(blank(settings?.defaultReorderLevel ?? 5))}>
            <Plus size={16} /> Add product
          </button>}
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(p => {
            const low = p.stock <= p.reorderLevel;
            const outOfStock = p.stock === 0;
            return (
              <div key={p.id} className="card card-hover p-5 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 grid place-items-center">
                    <Package size={18} />
                  </div>
                  {outOfStock ? <Badge tone="danger" icon={AlertTriangle}>Out of stock</Badge>
                    : low ? <Badge tone="warning" icon={AlertTriangle}>Low stock</Badge>
                    : null}
                </div>
                <div className="mt-3">
                  <div className="font-medium text-slate-900 leading-snug">{p.name}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{p.sku}{p.category ? ` · ${p.category}` : ''}</div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase tracking-wider">Price</div>
                    <div className="font-semibold text-slate-900">{money(p.unitPrice)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400 uppercase tracking-wider">Stock</div>
                    <div className={`font-semibold ${outOfStock ? 'text-rose-600' : low ? 'text-amber-600' : 'text-slate-900'}`}>{p.stock}</div>
                  </div>
                </div>
                <CustomFieldsDisplay module="product" values={p.extra || {}} builtIns={{ unitPrice: p.unitPrice, costPrice: p.costPrice, stock: p.stock, reorderLevel: p.reorderLevel }} />
                <div className="mt-auto pt-4 flex justify-end gap-1 border-t border-slate-100 mt-4">
                  <button className="btn-ghost btn-sm" onClick={() => setEditing({ ...p, extra: p.extra || {} })}><Pencil size={14} /> Edit</button>
                  {isAdmin && <button className="btn-ghost btn-sm text-rose-600 hover:bg-rose-50" onClick={() => setDeleting(p)}><Trash2 size={14} /> Delete</button>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Edit product' : 'New product'}
        subtitle={editing?.id ? `SKU ${editing.sku}` : 'Fill in the product details'}
        size="lg"
        footer={<>
          <button className="btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
          <button className="btn-primary" onClick={save} disabled={!editing?.name || !editing?.sku}>Save product</button>
        </>}
      >
        {editing && (
          <div className="grid grid-cols-2 gap-4">
            <Field label="SKU" required>
              <input className="input" value={editing.sku} onChange={e => setEditing({ ...editing, sku: e.target.value })} />
            </Field>
            <Field label="Category">
              <ComboBox allowFreeText value={editing.category || ''}
                onChange={(v) => setEditing({ ...editing, category: v })}
                items={categories}
                placeholder="e.g. Electronics" />
            </Field>
            <div className="col-span-2">
              <Field label="Name" required>
                <input className="input" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} />
              </Field>
            </div>
            <Field label="Unit price"><input type="number" step="0.01" className="input" value={editing.unitPrice} onChange={e => setEditing({ ...editing, unitPrice: +e.target.value })} /></Field>
            <Field label="Cost price"><input type="number" step="0.01" className="input" value={editing.costPrice} onChange={e => setEditing({ ...editing, costPrice: +e.target.value })} /></Field>
            <Field label="Stock"><input type="number" className="input" value={editing.stock} onChange={e => setEditing({ ...editing, stock: +e.target.value })} /></Field>
            <Field label="Reorder level"><input type="number" className="input" value={editing.reorderLevel} onChange={e => setEditing({ ...editing, reorderLevel: +e.target.value })} /></Field>
            <CustomFieldsFieldset
              module="product"
              values={editing.extra || {}}
              onChange={(extra) => setEditing({ ...editing, extra })}
              builtIns={{ unitPrice: editing.unitPrice, costPrice: editing.costPrice, stock: editing.stock, reorderLevel: editing.reorderLevel }}
            />
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={doDelete}
        title="Delete product"
        message={`Delete "${deleting?.name}"? This cannot be undone.`}
      />
    </>
  );
}

function Field({ label, required, children }) {
  return <label className="block"><span className="label">{label}{required && <span className="text-rose-500 ml-0.5">*</span>}</span>{children}</label>;
}
