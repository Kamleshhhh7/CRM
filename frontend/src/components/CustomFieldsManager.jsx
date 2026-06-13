import { useState } from 'react';
import { Plus, Pencil, Trash2, Calculator, Type, Hash, Sparkles } from 'lucide-react';
import { useCustomFields } from '../hooks/useCustomFields.jsx';
import { useToast } from '../hooks/useToast.jsx';
import Modal from './Modal.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';
import Badge from './Badge.jsx';
import EmptyState from './EmptyState.jsx';

const MODULES = [
  { key: 'product',  label: 'Products',  hint: 'Available variables: unitPrice, costPrice, stock, reorderLevel' },
  { key: 'customer', label: 'Customers', hint: 'Available variables: creditBalance' },
  { key: 'sale',     label: 'Sales',     hint: 'Available variables: total, profit' },
  { key: 'purchase', label: 'Purchases', hint: 'Available variables: total' },
];

const TYPES = [
  { key: 'TEXT',    label: 'Text',    icon: Type,       hint: 'A short string (e.g. batch number)' },
  { key: 'NUMBER',  label: 'Number',  icon: Hash,       hint: 'Numeric, usable in formulas' },
  { key: 'FORMULA', label: 'Formula', icon: Calculator, hint: 'Auto-computed from other fields' },
];

export default function CustomFieldsManager() {
  const { byModule, create, update, remove } = useCustomFields();
  const toast = useToast();
  const [activeMod, setActiveMod] = useState('product');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const modInfo = MODULES.find(m => m.key === activeMod);
  const fields = byModule(activeMod);

  const openNew = () => setEditing({ module: activeMod, label: '', fieldType: 'TEXT', formula: '', position: fields.length });
  const save = async () => {
    if (!editing?.label?.trim()) { toast.error('Label is required.'); return; }
    if (editing.fieldType === 'FORMULA' && !editing.formula?.trim()) {
      toast.error('Formula expression is required.'); return;
    }
    try {
      if (editing.id) {
        await update(editing.id, editing);
        toast.success(`Field "${editing.label}" updated.`);
      } else {
        await create(editing);
        toast.success(`Field "${editing.label}" added.`);
      }
      setEditing(null);
    } catch {}
  };
  const doDelete = async () => {
    const name = deleting?.label;
    try {
      await remove(deleting.id);
      toast.success(`Field "${name}" deleted.`);
      setDeleting(null);
    } catch {}
  };

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 grid place-items-center">
            <Sparkles size={16} />
          </div>
          <div>
            <h3 className="section-title">Custom fields</h3>
            <p className="text-xs text-slate-500 mt-0.5">Text, number, or formula fields for any module.</p>
          </div>
        </div>
        <button className="btn-primary" onClick={openNew}><Plus size={16} /> Add field</button>
      </div>

      <div className="flex flex-wrap gap-1 mb-4 p-1 bg-slate-100 rounded-xl">
        {MODULES.map(m => {
          const count = byModule(m.key).length;
          return (
            <button
              key={m.key}
              type="button"
              onClick={() => setActiveMod(m.key)}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-sm rounded-lg transition ${
                activeMod === m.key ? 'bg-white shadow-soft font-medium text-slate-900' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {m.label}
              {count > 0 && <Badge tone={activeMod === m.key ? 'brand' : 'neutral'}>{count}</Badge>}
            </button>
          );
        })}
      </div>

      <p className="text-xs text-slate-400 mb-4 font-mono bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
        {modInfo?.hint}
      </p>

      {fields.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title={`No custom fields for ${modInfo?.label}`}
          description="Add a field to capture data beyond the built-ins."
          action={<button className="btn-primary" onClick={openNew}><Plus size={16} /> Add field</button>}
        />
      ) : (
        <div className="space-y-2">
          {fields.map(f => {
            const t = TYPES.find(x => x.key === f.fieldType);
            const TypeIcon = t?.icon || Type;
            return (
              <div key={f.id} className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:border-slate-200 hover:bg-slate-50/60 transition">
                <div className={`w-10 h-10 rounded-xl grid place-items-center ${
                  f.fieldType === 'FORMULA' ? 'bg-brand-50 text-brand-600' : 'bg-slate-100 text-slate-600'
                }`}>
                  <TypeIcon size={16} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate flex items-center gap-2">
                    {f.label}
                    <Badge tone={f.fieldType === 'FORMULA' ? 'brand' : 'neutral'}>{f.fieldType.toLowerCase()}</Badge>
                  </div>
                  <div className="text-xs text-slate-500 truncate font-mono mt-0.5">
                    {f.fieldKey}
                    {f.fieldType === 'FORMULA' && f.formula && <> = <span className="text-brand-600">{f.formula}</span></>}
                  </div>
                </div>
                <button className="btn-icon" onClick={() => setEditing(f)} title="Edit"><Pencil size={14} /></button>
                <button className="btn-icon text-rose-600 hover:bg-rose-50" onClick={() => setDeleting(f)} title="Delete"><Trash2 size={14} /></button>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Edit custom field' : 'New custom field'}
        subtitle={`For ${MODULES.find(m => m.key === editing?.module)?.label || ''}`}
        footer={<>
          <button className="btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
          <button className="btn-primary" onClick={save}
            disabled={!editing?.label || (editing?.fieldType === 'FORMULA' && !editing?.formula)}>
            Save
          </button>
        </>}
      >
        {editing && (
          <div className="space-y-4">
            <label className="block">
              <span className="label">Field label</span>
              <input className="input" value={editing.label}
                onChange={e => setEditing({ ...editing, label: e.target.value })}
                placeholder="e.g. Margin, Batch number, Tax amount" />
            </label>

            <div>
              <span className="label">Type</span>
              <div className="grid grid-cols-3 gap-2">
                {TYPES.map(t => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setEditing({ ...editing, fieldType: t.key })}
                    className={`p-3 rounded-xl border text-center transition ${
                      editing.fieldType === t.key ? 'border-brand-500 bg-brand-50 shadow-sm' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <t.icon size={18} className={`mx-auto mb-1.5 ${editing.fieldType === t.key ? 'text-brand-600' : 'text-slate-500'}`} />
                    <div className={`text-sm font-medium ${editing.fieldType === t.key ? 'text-brand-700' : 'text-slate-700'}`}>{t.label}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{t.hint}</div>
                  </button>
                ))}
              </div>
            </div>

            {editing.fieldType === 'FORMULA' && (
              <label className="block">
                <span className="label">Formula</span>
                <input
                  className="input font-mono"
                  value={editing.formula || ''}
                  onChange={e => setEditing({ ...editing, formula: e.target.value })}
                  placeholder="unitPrice - costPrice"
                />
                <div className="help font-mono">{MODULES.find(m => m.key === editing.module)?.hint}</div>
              </label>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={doDelete}
        title="Delete custom field"
        message={`Delete "${deleting?.label}"? Existing data in this field will remain but no longer be shown.`}
      />
    </div>
  );
}
