import { useEffect, useState } from 'react';
import { Save, Building2, Coins, Package, Percent, Mail, MapPin } from 'lucide-react';
import ComboBox from '../components/ComboBox.jsx';

const CURRENCIES = [
  { code: 'USD', symbol: '$',   name: 'US Dollar' },
  { code: 'EUR', symbol: '€',   name: 'Euro' },
  { code: 'GBP', symbol: '£',   name: 'British Pound' },
  { code: 'INR', symbol: '₹',   name: 'Indian Rupee' },
  { code: 'JPY', symbol: '¥',   name: 'Japanese Yen' },
  { code: 'CNY', symbol: '¥',   name: 'Chinese Yuan' },
  { code: 'AUD', symbol: 'A$',  name: 'Australian Dollar' },
  { code: 'CAD', symbol: 'C$',  name: 'Canadian Dollar' },
  { code: 'CHF', symbol: 'Fr',  name: 'Swiss Franc' },
  { code: 'SGD', symbol: 'S$',  name: 'Singapore Dollar' },
  { code: 'HKD', symbol: 'HK$', name: 'Hong Kong Dollar' },
  { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham' },
  { code: 'SAR', symbol: '﷼',   name: 'Saudi Riyal' },
  { code: 'BRL', symbol: 'R$',  name: 'Brazilian Real' },
  { code: 'MXN', symbol: 'Mex$',name: 'Mexican Peso' },
  { code: 'ZAR', symbol: 'R',   name: 'South African Rand' },
  { code: 'NGN', symbol: '₦',   name: 'Nigerian Naira' },
  { code: 'RUB', symbol: '₽',   name: 'Russian Ruble' },
  { code: 'KRW', symbol: '₩',   name: 'South Korean Won' },
  { code: 'TRY', symbol: '₺',   name: 'Turkish Lira' },
  { code: 'THB', symbol: '฿',   name: 'Thai Baht' },
  { code: 'IDR', symbol: 'Rp',  name: 'Indonesian Rupiah' },
  { code: 'MYR', symbol: 'RM',  name: 'Malaysian Ringgit' },
  { code: 'PHP', symbol: '₱',   name: 'Philippine Peso' },
  { code: 'PKR', symbol: '₨',   name: 'Pakistani Rupee' },
  { code: 'BDT', symbol: '৳',   name: 'Bangladeshi Taka' },
  { code: 'LKR', symbol: 'Rs',  name: 'Sri Lankan Rupee' },
  { code: 'EGP', symbol: 'E£',  name: 'Egyptian Pound' },
  { code: 'ILS', symbol: '₪',   name: 'Israeli Shekel' },
];
import { useSettings } from '../hooks/useSettings.jsx';
import { useToast } from '../hooks/useToast.jsx';
import PageHeader from '../components/PageHeader.jsx';
import CustomFieldsManager from '../components/CustomFieldsManager.jsx';

export default function Settings() {
  const { settings, save } = useSettings();
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [status, setStatus] = useState('');

  useEffect(() => { if (settings) setForm(settings); }, [settings]);

  if (!form) return <div className="text-slate-400 text-sm">Loading…</div>;

  const submit = async (e) => {
    e.preventDefault();
    if (!form.companyName?.trim()) { toast.error('Company name is required.'); return; }
    setStatus('saving');
    try {
      await save(form);
      setStatus('saved');
      toast.success('Settings saved.');
      setTimeout(() => setStatus(''), 1800);
    } catch {
      setStatus('error');
    }
  };

  const set = (patch) => setForm({ ...form, ...patch });

  return (
    <>
      <PageHeader title="Settings" subtitle="Company, currency, and inventory defaults" />

      <form onSubmit={submit} className="space-y-6">
        <div className="grid gap-5 lg:grid-cols-2">
          <Section title="Company" icon={Building2}>
            <Field label="Company name" required>
              <input className="input" value={form.companyName || ''} onChange={e => set({ companyName: e.target.value })} />
            </Field>
            <Field label="Contact email">
              <input type="email" className="input" value={form.contactEmail || ''} onChange={e => set({ contactEmail: e.target.value })} />
            </Field>
            <Field label="Address">
              <textarea rows={3} className="input resize-none" value={form.address || ''} onChange={e => set({ address: e.target.value })} />
            </Field>
          </Section>

          <Section title="Currency & tax" icon={Coins}>
            <Field label="Currency">
              <ComboBox
                value={(form.currencyCode || '').toUpperCase()}
                onChange={(code) => {
                  const c = CURRENCIES.find(x => x.code === code);
                  if (c) set({ currencyCode: c.code, currencySymbol: c.symbol });
                }}
                items={CURRENCIES.map(c => ({
                  value: c.code,
                  label: `${c.symbol}   ${c.code} · ${c.name}`,
                  sub: null,
                }))}
                placeholder="Pick a currency…"
                emptyLabel="No currency matches"
              />
              <div className="help">Or type a custom code/symbol below.</div>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Currency code">
                <input className="input font-mono" value={form.currencyCode || ''} onChange={e => set({ currencyCode: e.target.value.toUpperCase() })} placeholder="USD" maxLength={4} />
              </Field>
              <Field label="Symbol">
                <input className="input text-lg text-center" value={form.currencySymbol || ''} onChange={e => set({ currencySymbol: e.target.value })} placeholder="$" />
              </Field>
            </div>
            <Field label="Tax rate (%)">
              <input type="number" step="0.01" className="input" value={form.taxRate ?? 0} onChange={e => set({ taxRate: +e.target.value })} />
              <div className="help">Applied when shown via formulas referencing <code className="text-slate-500">taxRate</code>.</div>
            </Field>
          </Section>

          <Section title="Inventory defaults" icon={Package}>
            <Field label="Default reorder level">
              <input type="number" className="input" value={form.defaultReorderLevel ?? 5} onChange={e => set({ defaultReorderLevel: +e.target.value })} />
              <div className="help">Starting value when adding a new product.</div>
            </Field>
          </Section>

          <Section title="Summary" icon={Percent}>
            <dl className="divide-y divide-slate-100">
              <KV icon={Building2} label="Company" value={form.companyName || '—'} />
              <KV icon={Coins} label="Currency" value={`${form.currencyCode || '—'} (${form.currencySymbol || ''})`} />
              <KV icon={Percent} label="Tax rate" value={`${form.taxRate ?? 0}%`} />
              <KV icon={Mail} label="Email" value={form.contactEmail || '—'} />
              <KV icon={MapPin} label="Address" value={form.address || '—'} />
            </dl>
          </Section>
        </div>

        <div className="flex items-center gap-3">
          <button type="submit" className="btn-primary" disabled={status === 'saving'}>
            <Save size={16} /> {status === 'saving' ? 'Saving…' : 'Save changes'}
          </button>
          {status === 'saved' && <span className="text-sm text-emerald-600">All saved.</span>}
        </div>

        <CustomFieldsManager />
      </form>
    </>
  );
}

function Section({ title, icon: Icon, children }) {
  return (
    <div className="card p-6 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 grid place-items-center">
          <Icon size={16} />
        </div>
        <h3 className="section-title">{title}</h3>
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Field({ label, required, children }) {
  return <label className="block"><span className="label">{label}{required && <span className="text-rose-500 ml-0.5">*</span>}</span>{children}</label>;
}

function KV({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 py-2 text-sm">
      <Icon size={14} className="text-slate-400 shrink-0" />
      <span className="text-slate-500 w-24 shrink-0">{label}</span>
      <span className="font-medium text-slate-800 truncate flex-1 text-right">{value}</span>
    </div>
  );
}

