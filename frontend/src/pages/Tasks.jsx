import { useEffect, useMemo, useState } from 'react';
import { Plus, CheckSquare, Square, Phone, CreditCard, Calendar, Mail, Users, Pencil, Trash2, AlarmClock } from 'lucide-react';
import { api, endpoints } from '../api/client.js';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import Badge from '../components/Badge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { SkeletonGrid } from '../components/Spinner.jsx';
import ComboBox from '../components/ComboBox.jsx';
import { useToast } from '../hooks/useToast.jsx';

const TYPE_META = {
  CALL:              { label: 'Call',             icon: Phone,      tone: 'brand'   },
  PAYMENT_FOLLOWUP:  { label: 'Payment follow-up', icon: CreditCard, tone: 'warning' },
  MEETING:           { label: 'Meeting',          icon: Users,      tone: 'info'    },
  EMAIL:             { label: 'Email',            icon: Mail,       tone: 'neutral' },
  OTHER:             { label: 'Other',            icon: CheckSquare,tone: 'neutral' },
};

const todayStr = () => new Date().toISOString().slice(0, 10);

export default function Tasks() {
  const toast = useToast();
  const [tasks, setTasks] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [filter, setFilter] = useState('PENDING');

  const load = () => {
    api.get(endpoints.tasks).then(r => setTasks(r.data));
    api.get(endpoints.customers).then(r => setCustomers(r.data));
  };
  useEffect(load, []);

  const customerName = (id) => customers.find(c => c.id === id)?.name || (id ? `Customer #${id}` : 'Unassigned');

  const filtered = useMemo(() => {
    if (!tasks) return null;
    if (filter === 'ALL') return tasks;
    if (filter === 'PENDING') return tasks.filter(t => t.status === 'PENDING');
    if (filter === 'COMPLETED') return tasks.filter(t => t.status === 'COMPLETED');
    if (filter === 'OVERDUE') return tasks.filter(t => t.status === 'PENDING' && t.dueDate && t.dueDate < todayStr());
    return tasks;
  }, [tasks, filter]);

  const counts = useMemo(() => {
    const c = { ALL: 0, PENDING: 0, COMPLETED: 0, OVERDUE: 0 };
    (tasks || []).forEach(t => {
      c.ALL += 1;
      c[t.status] = (c[t.status] || 0) + 1;
      if (t.status === 'PENDING' && t.dueDate && t.dueDate < todayStr()) c.OVERDUE += 1;
    });
    return c;
  }, [tasks]);

  const toggle = async (t) => {
    try {
      await api.patch(endpoints.taskStatus(t.id), {});
      toast.success(`Task ${t.status === 'PENDING' ? 'completed' : 'reopened'}.`);
      load();
    } catch {}
  };

  const doDelete = async () => {
    if (!deleting) return;
    try {
      await api.delete(endpoints.taskById(deleting.id));
      toast.success('Task deleted.');
      setDeleting(null);
      load();
    } catch {}
  };

  return (
    <>
      <PageHeader
        title="Tasks & follow-ups"
        subtitle={tasks ? `${counts.PENDING} pending · ${counts.OVERDUE} overdue · ${counts.COMPLETED} done` : 'Calls, payment follow-ups and reminders'}
        action={<button className="btn-primary" onClick={() => setEditing({ type: 'CALL', status: 'PENDING' })}><Plus size={16} /> New task</button>}
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {[
          ['PENDING',  'Pending',   counts.PENDING],
          ['OVERDUE',  'Overdue',   counts.OVERDUE],
          ['COMPLETED','Completed', counts.COMPLETED],
          ['ALL',      'All',       counts.ALL],
        ].map(([key, label, n]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`pill ${filter === key ? 'bg-brand-50 text-brand-700' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
          >
            {label} <span className="ml-1 text-slate-400">({n})</span>
          </button>
        ))}
      </div>

      {!tasks ? (
        <SkeletonGrid />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks in this view"
          description="Start by adding a call or payment follow-up."
          action={<button className="btn-primary" onClick={() => setEditing({ type: 'CALL', status: 'PENDING' })}><Plus size={16} /> New task</button>}
        />
      ) : (
        <div className="card divide-y divide-slate-100">
          {filtered.map(t => {
            const meta = TYPE_META[t.type] || TYPE_META.OTHER;
            const Icon = meta.icon;
            const overdue = t.status === 'PENDING' && t.dueDate && t.dueDate < todayStr();
            const isToday = t.dueDate === todayStr();
            return (
              <div key={t.id} className="flex items-start gap-3 p-4">
                <button
                  onClick={() => toggle(t)}
                  className={`mt-0.5 shrink-0 ${t.status === 'COMPLETED' ? 'text-emerald-600' : 'text-slate-300 hover:text-slate-500'}`}
                  aria-label="Toggle status"
                >
                  {t.status === 'COMPLETED' ? <CheckSquare size={22} /> : <Square size={22} />}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`font-medium text-sm ${t.status === 'COMPLETED' ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                      {t.title}
                    </span>
                    <Badge tone={meta.tone} icon={Icon}>{meta.label}</Badge>
                    {overdue && <Badge tone="danger" icon={AlarmClock}>Overdue</Badge>}
                    {!overdue && isToday && t.status === 'PENDING' && <Badge tone="warning" icon={Calendar}>Due today</Badge>}
                  </div>
                  <div className="text-xs text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1"><Users size={12} /> {customerName(t.customerId)}</span>
                    {t.dueDate && <span className="inline-flex items-center gap-1"><Calendar size={12} /> {t.dueDate}</span>}
                    {t.assignedTo && <span>· Assigned: {t.assignedTo}</span>}
                  </div>
                  {t.notes && <div className="text-xs text-slate-500 mt-1 line-clamp-2">{t.notes}</div>}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button className="btn-icon" onClick={() => setEditing(t)} aria-label="Edit"><Pencil size={16} /></button>
                  <button className="btn-icon text-rose-500 hover:text-rose-700" onClick={() => setDeleting(t)} aria-label="Delete"><Trash2 size={16} /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <TaskEditor
          task={editing}
          customers={customers}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        title="Delete task?"
        message={`"${deleting?.title}" will be removed permanently.`}
        confirmLabel="Delete"
        onClose={() => setDeleting(null)}
        onConfirm={doDelete}
      />
    </>
  );
}

function TaskEditor({ task, customers, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({
    title: task.title || '',
    type: task.type || 'CALL',
    status: task.status || 'PENDING',
    dueDate: task.dueDate || '',
    customerId: task.customerId || '',
    notes: task.notes || '',
    assignedTo: task.assignedTo || '',
  });
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!form.title.trim()) { toast.error('Title is required.'); return; }
    setBusy(true);
    try {
      const body = {
        ...form,
        customerId: form.customerId ? Number(form.customerId) : null,
        dueDate: form.dueDate || null,
      };
      if (task.id) {
        await api.put(endpoints.taskById(task.id), body);
        toast.success('Task updated.');
      } else {
        await api.post(endpoints.tasks, body);
        toast.success('Task created.');
      }
      onSaved();
    } catch {
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={task.id ? 'Edit task' : 'New task'}
      size="md"
      footer={<>
        <button className="btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
        <button className="btn-primary" onClick={save} disabled={busy}>{task.id ? 'Save' : 'Create'}</button>
      </>}
    >
      <div className="space-y-4">
        <label className="block">
          <span className="label">Title</span>
          <input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Call to confirm October delivery" autoFocus />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="label">Type</span>
            <select className="input" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
              {Object.entries(TYPE_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="label">Due date</span>
            <input type="date" className="input" value={form.dueDate || ''} onChange={e => setForm({ ...form, dueDate: e.target.value })} />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="label">Customer</span>
            <ComboBox
              value={form.customerId || ''}
              onChange={(v) => setForm({ ...form, customerId: v })}
              items={[{ value: '', label: 'Unassigned' }, ...customers.map(c => ({ value: c.id, label: c.name, sub: c.phone || c.email }))]}
              placeholder="Pick a customer"
            />
          </div>
          <label className="block">
            <span className="label">Assigned to</span>
            <input className="input" value={form.assignedTo} onChange={e => setForm({ ...form, assignedTo: e.target.value })} placeholder="Team member" />
          </label>
        </div>
        <label className="block">
          <span className="label">Notes</span>
          <textarea className="input" rows="3" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
        </label>
        {task.id && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.status === 'COMPLETED'}
              onChange={(e) => setForm({ ...form, status: e.target.checked ? 'COMPLETED' : 'PENDING' })}
            />
            Mark as completed
          </label>
        )}
      </div>
    </Modal>
  );
}
