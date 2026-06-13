import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, Search, X, Users, ShoppingCart, Receipt, ArrowUpRight, ArrowDownRight, Plus, Eye, Download, Landmark, Activity } from 'lucide-react';
import { api, endpoints } from '../api/client.js';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import Avatar from '../components/Avatar.jsx';
import Badge from '../components/Badge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { SkeletonGrid } from '../components/Spinner.jsx';
import { useMoney } from '../hooks/useMoney.js';
import { useToast } from '../hooks/useToast.jsx';

export default function Outstanding() {
  const money = useMoney();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('customers');
  const [customers, setCustomers] = useState(null);
  const [sales, setSales] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [query, setQuery] = useState('');
  const [payOpen, setPayOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [pay, setPay] = useState({ amount: '', method: 'Cash', note: '' });
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const [c, s, l] = await Promise.all([
        api.get(endpoints.customers),
        api.get(endpoints.sales),
        api.get(endpoints.ledger),
      ]);
      setCustomers(c.data || []);
      setSales(s.data || []);
      setLedger(l.data || []);
    } catch (err) {}
  };

  useEffect(() => { load(); }, []);

  // Filtered Customers with outstanding credit balance
  const creditCustomers = useMemo(() => {
    if (!customers) return [];
    return customers.filter(c => +c.creditBalance > 0);
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return creditCustomers;
    return creditCustomers.filter(c =>
      [c.name, c.email, c.phone].some(v => (v || '').toLowerCase().includes(q))
    );
  }, [creditCustomers, query]);

  // Filtered Unpaid Sales (Credit Sales)
  const unpaidSales = useMemo(() => {
    return sales.filter(s => s.status === 'CREDIT');
  }, [sales]);

  const filteredSales = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return unpaidSales;
    return unpaidSales.filter(s => {
      const cust = customers?.find(c => c.id === s.customerId);
      return (
        String(s.id).includes(q) ||
        (cust?.name || '').toLowerCase().includes(q) ||
        (s.notes || '').toLowerCase().includes(q)
      );
    });
  }, [unpaidSales, customers, query]);

  // Recent Collections
  const collections = useMemo(() => {
    return ledger.filter(e => e.refType === 'CUSTOMER_PAYMENT' || e.category === 'Customer payment');
  }, [ledger]);

  const filteredCollections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return collections;
    return collections.filter(e =>
      (e.note || '').toLowerCase().includes(q)
    );
  }, [collections, query]);

  // Key metrics
  const totalOutstanding = useMemo(() => {
    return creditCustomers.reduce((s, c) => s + (+c.creditBalance || 0), 0);
  }, [creditCustomers]);

  const totalCollected = useMemo(() => {
    return collections.reduce((s, e) => s + (+e.amount || 0), 0);
  }, [collections]);

  const totalSalesAmount = useMemo(() => {
    return sales.reduce((s, sale) => s + (+sale.total || 0), 0);
  }, [sales]);

  const totalCollectedAllOver = useMemo(() => {
    const paidSales = sales.filter(s => s.status === 'PAID').reduce((s, sale) => s + (+sale.total || 0), 0);
    const customerPayments = collections.reduce((s, e) => s + (+e.amount || 0), 0);
    return paidSales + customerPayments;
  }, [sales, collections]);

  const openPayModal = (cust) => {
    setSelectedCustomer(cust);
    setPay({ amount: '', method: 'Cash', note: '' });
    setPayOpen(true);
  };

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    const amount = Number(pay.amount);
    if (!(amount > 0)) { toast.error('Amount must be greater than 0.'); return; }
    if (amount > Number(selectedCustomer.creditBalance)) {
      toast.error(`Amount exceeds outstanding balance (${money(selectedCustomer.creditBalance)}).`);
      return;
    }
    setBusy(true);
    try {
      await api.post(endpoints.customerPayments(selectedCustomer.id), { amount, method: pay.method, note: pay.note });
      toast.success(`Recorded payment of ${money(amount)} from ${selectedCustomer.name}.`);
      setPayOpen(false);
      await load();
    } catch {} finally { setBusy(false); }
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

  return (
    <>
      <PageHeader
        title="Outstanding"
        subtitle="Track outstanding customer credit, unpaid sales, and payment collections"
      />

      {/* KPI Dashboard */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="card card-hover p-5 border-l-4 border-l-amber-500 flex items-center justify-between transition-all duration-300 hover:scale-[1.02] active:scale-[0.99]">
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Outstanding</div>
            <div className="text-3xl font-bold text-amber-600 mt-2 tabular-nums">{money(totalOutstanding)}</div>
            <div className="text-xs text-slate-400 mt-1">{creditCustomers.length} active customer balances</div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 grid place-items-center">
            <CreditCard size={22} />
          </div>
        </div>

        <div className="card card-hover p-5 border-l-4 border-l-emerald-500 flex items-center justify-between transition-all duration-300 hover:scale-[1.02] active:scale-[0.99]">
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Collected</div>
            <div className="text-3xl font-bold text-emerald-600 mt-2 tabular-nums">{money(totalCollected)}</div>
            <div className="text-xs text-slate-400 mt-1">{collections.length} lifetime collections</div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 grid place-items-center">
            <Landmark size={22} />
          </div>
        </div>

        <div className="card card-hover p-5 border-l-4 border-l-brand-500 flex items-center justify-between transition-all duration-300 hover:scale-[1.02] active:scale-[0.99]">
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Unpaid Sales</div>
            <div className="text-3xl font-bold text-brand-600 mt-2 tabular-nums">{unpaidSales.length}</div>
            <div className="text-xs text-slate-400 mt-1">Pending invoice settlements</div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-600 grid place-items-center">
            <ShoppingCart size={22} />
          </div>
        </div>

        <div className="card card-hover p-5 border-l-4 border-l-indigo-500 flex items-center justify-between transition-all duration-300 hover:scale-[1.02] active:scale-[0.99]">
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">All-Over Sales Summary</div>
            <div className="text-2xl font-bold text-indigo-600 mt-2 tabular-nums">{money(totalSalesAmount)}</div>
            <div className="text-xs text-slate-400 mt-1.5 space-y-0.5">
              <div>Collected: <span className="font-semibold text-emerald-600 tabular-nums">{money(totalCollectedAllOver)}</span></div>
              <div>Remaining: <span className="font-semibold text-amber-600 tabular-nums">{money(totalOutstanding)}</span></div>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 grid place-items-center">
            <Activity size={22} />
          </div>
        </div>
      </div>

      {/* Tabs and Search */}
      <div className="flex flex-col md:flex-row md:items-center gap-3 mb-5 justify-between">
        <div className="flex items-center gap-1.5 p-0.5 bg-slate-100 rounded-lg self-start">
          {[
            { key: 'customers',   label: 'Customers', count: creditCustomers.length, icon: Users },
            { key: 'invoices',    label: 'Unpaid Invoices', count: unpaidSales.length, icon: ShoppingCart },
            { key: 'collections', label: 'Collections', count: collections.length, icon: Receipt },
          ].map(tab => (
            <button
              key={tab.key}
              type="button"
              onClick={() => { setActiveTab(tab.key); setQuery(''); }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition inline-flex items-center gap-1.5 active:scale-95 ${
                activeTab === tab.key ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <tab.icon size={14} />
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${activeTab === tab.key ? 'bg-slate-100 text-slate-700' : 'bg-slate-200/60 text-slate-500'}`}>{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="relative flex-1 md:max-w-md">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-9 pr-9"
            placeholder={
              activeTab === 'customers' ? 'Search by customer name, phone…' :
              activeTab === 'invoices' ? 'Search by sale #, customer name…' :
              'Search recent collection notes…'
            }
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
            ><X size={14} /></button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      {customers === null ? <SkeletonGrid count={6} /> :
       activeTab === 'customers' ? (
         filteredCustomers.length === 0 ? (
           <EmptyState
             icon={Users}
             title={query ? 'No matching customers' : 'No outstanding balances'}
             description={query ? `No customer with outstanding credit matches "${query}".` : 'All customers are fully paid up!'}
           />
         ) : (
           <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
             {filteredCustomers.map(c => (
               <div key={c.id} className="card card-hover p-5 flex flex-col transition-all duration-300 hover:scale-[1.01]">
                 <div className="flex items-center gap-3">
                   <Avatar name={c.name} size="lg" />
                   <div className="min-w-0 flex-1">
                     <Link to={`/customers/${c.id}`} className="font-semibold truncate hover:text-brand-600 transition block text-slate-900">{c.name}</Link>
                     <div className="text-xs text-slate-400">#{c.id}</div>
                   </div>
                 </div>
                 <div className="mt-4 space-y-1 text-xs text-slate-500">
                   {c.phone && <div>Phone: <span className="text-slate-700 font-medium">{c.phone}</span></div>}
                   {c.email && <div className="truncate">Email: <span className="text-slate-700 font-medium">{c.email}</span></div>}
                 </div>
                 <div className="mt-auto pt-4 border-t border-slate-100 flex items-end justify-between mt-4">
                   <div>
                     <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Unpaid Amount</div>
                     <div className="font-bold text-lg text-amber-600 mt-0.5 tabular-nums">
                       {money(c.creditBalance)}
                     </div>
                   </div>
                   <div className="flex gap-1.5">
                     <button className="btn-primary btn-sm px-3 py-2 flex items-center gap-1 active:scale-95" onClick={() => openPayModal(c)}>
                       <Plus size={12} /> Record Payment
                     </button>
                     <Link to={`/customers/${c.id}`} className="btn-secondary btn-sm p-2 active:scale-95"><Eye size={13} /></Link>
                   </div>
                 </div>
               </div>
             ))}
           </div>
         )
       ) : activeTab === 'invoices' ? (
         filteredSales.length === 0 ? (
           <EmptyState
             icon={ShoppingCart}
             title={query ? 'No matching invoices' : 'No credit sales'}
             description={query ? `No pending credit sales match "${query}".` : 'No outstanding credit sales recorded.'}
           />
         ) : (
           <div className="card overflow-hidden">
             <div className="overflow-x-auto">
               <table className="w-full text-sm">
                 <thead className="bg-slate-50/70 border-b border-slate-100">
                   <tr className="text-[11px] uppercase tracking-wider text-slate-500">
                     <th className="text-left font-semibold px-4 py-3">Sale #</th>
                     <th className="text-left font-semibold px-4 py-3">Date</th>
                     <th className="text-left font-semibold px-4 py-3">Customer</th>
                     <th className="text-left font-semibold px-4 py-3">Status</th>
                     <th className="text-right font-semibold px-4 py-3">Total Amount</th>
                     <th className="text-right font-semibold px-4 py-3 w-px whitespace-nowrap">Actions</th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-slate-100">
                   {filteredSales.map(s => {
                     const customer = customers.find(c => c.id === s.customerId);
                     return (
                       <tr key={s.id} className="hover:bg-slate-50/60 transition duration-150">
                         <td className="px-4 py-3 font-semibold text-slate-800">#{s.id}</td>
                         <td className="px-4 py-3 text-slate-500 tabular-nums">{s.saleDate}</td>
                         <td className="px-4 py-3">
                           {customer ? (
                             <Link to={`/customers/${customer.id}`} className="font-medium hover:text-brand-600 text-slate-800">{customer.name}</Link>
                           ) : (
                             <span className="text-slate-400">Walk-in</span>
                           )}
                         </td>
                         <td className="px-4 py-3"><Badge tone="warning">{s.status}</Badge></td>
                         <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">{money(s.total)}</td>
                         <td className="px-4 py-3 text-right whitespace-nowrap">
                           <div className="inline-flex gap-1">
                             <button className="btn-icon" onClick={() => downloadInvoice(s)} title="Download invoice"><Download size={14} /></button>
                             <Link to={`/customers/${s.customerId}`} className="btn-icon" title="View Customer"><Eye size={14} /></Link>
                           </div>
                         </td>
                       </tr>
                     );
                   })}
                 </tbody>
               </table>
             </div>
           </div>
         )
       ) : (
         filteredCollections.length === 0 ? (
           <EmptyState
             icon={Receipt}
             title={query ? 'No matching collections' : 'No collections recorded'}
             description={query ? `No recorded payment matches "${query}".` : 'No customer credit payments have been collected yet.'}
           />
         ) : (
           <div className="card overflow-hidden">
             <div className="overflow-x-auto">
               <table className="w-full text-sm">
                 <thead className="bg-slate-50/70 border-b border-slate-100">
                   <tr className="text-[11px] uppercase tracking-wider text-slate-500">
                     <th className="text-left font-semibold px-4 py-3">Date</th>
                     <th className="text-left font-semibold px-4 py-3">Details</th>
                     <th className="text-left font-semibold px-4 py-3">Payment Method</th>
                     <th className="text-right font-semibold px-4 py-3">Amount Paid</th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-slate-100">
                   {filteredCollections.map(e => (
                     <tr key={e.id} className="hover:bg-slate-50/60 transition duration-150">
                       <td className="px-4 py-3 text-slate-500 tabular-nums">{e.entryDate || e.date}</td>
                       <td className="px-4 py-3 font-medium text-slate-800">
                         <div className="flex items-center gap-2">
                           <div className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-600 grid place-items-center"><ArrowDownRight size={12} /></div>
                           <span>{e.note}</span>
                         </div>
                       </td>
                       <td className="px-4 py-3">
                         <Badge tone="neutral">{e.method || 'Cash'}</Badge>
                       </td>
                       <td className="px-4 py-3 text-right font-bold tabular-nums text-emerald-600">+{money(e.amount)}</td>
                     </tr>
                   ))}
                 </tbody>
               </table>
             </div>
           </div>
         )
       )}

      {/* Record Payment Modal */}
      {selectedCustomer && (
        <Modal
          open={payOpen}
          onClose={() => setPayOpen(false)}
          title="Record Payment"
          subtitle={`From ${selectedCustomer.name}`}
          footer={<>
            <button className="btn-secondary" onClick={() => setPayOpen(false)} disabled={busy}>Cancel</button>
            <button className="btn-primary" onClick={handlePaySubmit} disabled={busy || !(+pay.amount > 0)}>Save payment</button>
          </>}
        >
          <form onSubmit={handlePaySubmit} className="space-y-4">
            <label className="block">
              <span className="label">Amount</span>
              <input type="number" step="0.01" min="0.01" className="input text-lg font-bold" value={pay.amount}
                onChange={e => setPay({ ...pay, amount: e.target.value })} autoFocus placeholder="₹0.00" />
              <div className="help">Outstanding balance: <span className="font-semibold text-slate-700">{money(selectedCustomer.creditBalance)}</span></div>
            </label>
            <div>
              <span className="label">Method</span>
              <div className="grid grid-cols-3 gap-2">
                {['Cash', 'Bank', 'UPI'].map(m => (
                  <button key={m} type="button" onClick={() => setPay({ ...pay, method: m })}
                    className={`px-3 py-2.5 rounded-xl border text-sm font-semibold transition active:scale-95 ${
                      pay.method === m ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}>{m}</button>
                ))}
              </div>
            </div>
            <label className="block">
              <span className="label">Note</span>
              <input className="input" value={pay.note} onChange={e => setPay({ ...pay, note: e.target.value })} placeholder="e.g. Cleared partial invoice" />
            </label>
          </form>
        </Modal>
      )}
    </>
  );
}
