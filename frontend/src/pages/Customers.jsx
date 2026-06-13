import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Mail, Phone, MapPin, Pencil, Trash2, Eye, Search, X, Users as UsersIcon } from 'lucide-react';
import { api, endpoints } from '../api/client.js';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Avatar from '../components/Avatar.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { SkeletonGrid } from '../components/Spinner.jsx';
import { useMoney } from '../hooks/useMoney.js';
import { useToast } from '../hooks/useToast.jsx';
import { CustomFieldsFieldset, CustomFieldsDisplay } from '../components/CustomFields.jsx';

const blank = { name: '', email: '', phone: '', address: '', creditBalance: 0, extra: {} };

export default function Customers() {
  const money = useMoney();
  const toast = useToast();
  const [list, setList] = useState(null);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const load = () => api.get(endpoints.customers).then(r => setList(r.data));
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    if (!list) return [];
    const qv = q.toLowerCase().trim();
    if (!qv) return list;
    return list.filter(c =>
      [c.name, c.email, c.phone, c.address].some(v => (v || '').toLowerCase().includes(qv))
    );
  }, [list, q]);

  const save = async () => {
    if (!editing?.name?.trim()) { toast.error('Name is required.'); return; }
    try {
      if (editing.id) {
        await api.put(`${endpoints.customers}/${editing.id}`, editing);
        toast.success(`Customer "${editing.name}" updated.`);
      } else {
        await api.post(endpoints.customers, editing);
        toast.success(`Customer "${editing.name}" added.`);
      }
      setEditing(null); load();
    } catch {}
  };

  const doDelete = async () => {
    const name = deleting?.name;
    try {
      await api.delete(`${endpoints.customers}/${deleting.id}`);
      toast.success(`Deleted "${name}".`);
      setDeleting(null); load();
    } catch {}
  };

  const totalCredit = list ? list.reduce((s, c) => s + (+c.creditBalance || 0), 0) : 0;
  const withCredit = list ? list.filter(c => +c.creditBalance > 0).length : 0;

  return (
    <>
      <PageHeader
        title="Customers"
        subtitle={list ? `${list.length} customers · ${withCredit} with outstanding credit (${money(totalCredit)})` : 'Contacts and outstanding credit'}
        action={<button className="btn-primary" onClick={() => setEditing({ ...blank })}><Plus size={16} /> Add customer</button>}
      />

      <div className="relative mb-5 max-w-md">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        <input className="input pl-10 pr-10" placeholder="Search name, email, phone…" value={q} onChange={e => setQ(e.target.value)} />
        {q && <button onClick={() => setQ('')} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"><X size={14} /></button>}
      </div>

      {list === null ? (
        <SkeletonGrid count={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={UsersIcon}
          title={q ? 'No matches' : 'No customers yet'}
          description={q ? `Nothing matches "${q}".` : 'Add your first customer to start tracking sales and credit.'}
          action={!q && <button className="btn-primary" onClick={() => setEditing({ ...blank })}><Plus size={16} /> Add customer</button>}
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(c => (
            <div key={c.id} className="card card-hover p-5 flex flex-col">
              <div className="flex items-center gap-3">
                <Avatar name={c.name} size="lg" />
                <div className="min-w-0 flex-1">
                  <Link to={`/customers/${c.id}`} className="font-medium truncate hover:text-brand-600 transition block">{c.name}</Link>
                  <div className="text-xs text-slate-400">#{c.id}</div>
                </div>
              </div>
              <div className="mt-4 space-y-1.5 text-sm text-slate-600">
                {c.email && <Row icon={Mail}>{c.email}</Row>}
                {c.phone && <Row icon={Phone}>{c.phone}</Row>}
                {c.address && <Row icon={MapPin}>{c.address}</Row>}
              </div>
              <CustomFieldsDisplay module="customer" values={c.extra || {}} builtIns={{ creditBalance: c.creditBalance }} />
              <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between">
                <div className="flex-1">
                  <div className="text-[9px] text-slate-400 uppercase tracking-wider font-semibold">Unpaid Amount</div>
                  <div className={`font-bold text-sm ${+c.creditBalance > 0 ? 'text-amber-600' : 'text-slate-400'} tabular-nums`}>
                    {money(c.creditBalance)}
                  </div>
                </div>
                <div className="flex gap-1">
                  <Link to={`/customers/${c.id}`} className="btn-ghost btn-sm" title="Open"><Eye size={14} /></Link>
                  <button className="btn-ghost btn-sm" onClick={() => setEditing({ ...c, extra: c.extra || {} })} title="Edit"><Pencil size={14} /></button>
                  <button className="btn-ghost btn-sm text-rose-600 hover:bg-rose-50" onClick={() => setDeleting(c)} title="Delete"><Trash2 size={14} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Edit customer' : 'New customer'}
        size="lg"
        footer={<>
          <button className="btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
          <button className="btn-primary" onClick={save} disabled={!editing?.name}>Save</button>
        </>}
      >
        {editing && (
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2"><Field label="Name" required><input className="input" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} /></Field></div>
            <Field label="Email"><input type="email" className="input" value={editing.email || ''} onChange={e => setEditing({ ...editing, email: e.target.value })} /></Field>
            <Field label="Phone"><input className="input" value={editing.phone || ''} onChange={e => setEditing({ ...editing, phone: e.target.value })} /></Field>
            <div className="col-span-2"><Field label="Address"><input className="input" value={editing.address || ''} onChange={e => setEditing({ ...editing, address: e.target.value })} /></Field></div>
            <Field label="Unpaid Amount (Outstanding) (₹)">
              <input type="number" step="0.01" className="input" value={editing.creditBalance ?? 0}
                onChange={e => setEditing({ ...editing, creditBalance: +e.target.value })} />
            </Field>
            <CustomFieldsFieldset module="customer" values={editing.extra || {}}
              onChange={(extra) => setEditing({ ...editing, extra })}
              builtIns={{ creditBalance: editing.creditBalance }} />
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={doDelete}
        title="Delete customer"
        message={`Delete "${deleting?.name}"? This cannot be undone.`}
      />
    </>
  );
}

function Row({ icon: Icon, children }) {
  return <div className="flex items-center gap-2 min-w-0"><Icon size={14} className="text-slate-400 shrink-0" /><span className="truncate">{children}</span></div>;
}
function Field({ label, required, children }) {
  return <label className="block"><span className="label">{label}{required && <span className="text-rose-500 ml-0.5">*</span>}</span>{children}</label>;
}
