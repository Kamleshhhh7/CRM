import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Area, AreaChart,
} from 'recharts';
import { DollarSign, TrendingUp, Package, Users, AlertTriangle, Wallet, Layers, ShoppingCart, ArrowRight, CalendarClock, Clock, CreditCard } from 'lucide-react';
import { api, endpoints } from '../api/client.js';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import Badge from '../components/Badge.jsx';
import { FullPageSpinner } from '../components/Spinner.jsx';
import { num } from '../lib/format.js';
import { useMoney } from '../hooks/useMoney.js';
import { useAuth } from '../hooks/useAuth.jsx';

export default function Dashboard() {
  const money = useMoney();
  const { user } = useAuth();
  const [kpi, setKpi] = useState(null);
  const [trend, setTrend] = useState([]);
  const [top, setTop] = useState([]);
  const [recentSales, setRecentSales] = useState([]);
  const [customers, setCustomers] = useState([]);

  useEffect(() => {
    api.get(endpoints.dashboard).then(r => setKpi(r.data));
    api.get(endpoints.salesTrend, { params: { days: 14 } }).then(r => setTrend(r.data));
    api.get(endpoints.topProducts).then(r => setTop(r.data));
    api.get(endpoints.sales).then(r => setRecentSales((r.data || []).slice(0, 5)));
    api.get(endpoints.customers).then(r => setCustomers(r.data || []));
  }, []);

  if (!kpi) return <FullPageSpinner />;

  const greeting = hourGreeting();

  return (
    <>
      <PageHeader
        title={`${greeting}, ${(user?.name || user?.username || 'there').split(' ')[0]}`}
        subtitle="Here's what's happening with your business today."
      />

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
        <StatCard
          label="Today's sales"
          value={money(kpi.todaysSales)}
          hint={`${num(kpi.todaysSalesCount || 0)} transactions today`}
          tone="brand"
          icon={CalendarClock}
        />
        <StatCard
          label="Today's profit"
          value={money(kpi.todaysProfit)}
          hint="Revenue − COGS (today)"
          tone="emerald"
          icon={Clock}
        />
        <StatCard
          label="Pending payments"
          value={money(kpi.pendingPayments)}
          hint="Unpaid customer credit"
          tone="amber"
          icon={CreditCard}
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total sales" value={money(kpi.totalSales)} hint={`${num(kpi.salesCount)} transactions`} tone="brand" icon={DollarSign} />
        <StatCard label="Gross profit" value={money(kpi.grossProfit)} hint="Sales − COGS" tone="emerald" icon={TrendingUp} />
        <StatCard label="Net profit" value={money(kpi.netProfit)} hint="Sales − expenses" tone="sky" icon={Wallet} />
        <StatCard label="Expenses" value={money(kpi.totalExpenses)} hint="All time" tone="rose" icon={Wallet} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Stock value" value={money(kpi.stockValue)} hint="At cost price" tone="slate" icon={Package} />
        <StatCard label="Low stock" value={num(kpi.lowStockCount)} hint="Below reorder level" tone="amber" icon={AlertTriangle} />
        <StatCard label="Customers" value={num(kpi.customerCount)} hint="Total on file" tone="brand" icon={Users} />
        <StatCard label="Products" value={num(top.length || '—')} hint="Top-selling today" tone="sky" icon={Layers} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="section-title">Sales — last 14 days</h3>
              <p className="text-xs text-slate-500 mt-0.5">Daily revenue in your currency</p>
            </div>
          </div>
          <div style={{ width: '100%', height: 280 }}>
            <ResponsiveContainer>
              <AreaChart data={trend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"   stopColor="#6366f1" stopOpacity={0.32}/>
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={d => d.slice(5)} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} width={48} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(15,23,42,.08)', fontSize: 12 }}
                  labelStyle={{ color: '#0f172a', fontWeight: 500 }}
                  formatter={(v) => [money(v), 'Total']}
                />
                <Area type="monotone" dataKey="total" stroke="#4f46e5" strokeWidth={2.5} fill="url(#g1)" dot={false} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Top products</h3>
            <span className="text-xs text-slate-400">by units</span>
          </div>
          {top.length === 0 ? (
            <div className="text-sm text-slate-400 py-16 text-center">No sales yet.</div>
          ) : (
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer>
                <BarChart data={top} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid stroke="#f1f5f9" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} width={110} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                  <Bar dataKey="quantity" fill="#6366f1" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="section-title">Recent sales</h3>
            <p className="text-xs text-slate-500 mt-0.5">Latest 5 transactions</p>
          </div>
          <Link to="/sales" className="text-xs text-brand-600 hover:text-brand-700 font-medium inline-flex items-center gap-1">
            View all <ArrowRight size={12} />
          </Link>
        </div>
        {recentSales.length === 0 ? (
          <div className="text-sm text-slate-400 py-8 text-center">No sales yet.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentSales.map(s => {
              const customer = customers.find(c => c.id === s.customerId);
              const tone = s.status === 'PAID' ? 'success' : s.status === 'CREDIT' ? 'warning' : 'neutral';
              const itemCount = (s.items || []).reduce((a, b) => a + (b.quantity || 0), 0);
              return (
                <div key={s.id} className="flex items-center gap-3 py-3 px-2 rounded-xl transition-all duration-200 hover:bg-slate-50">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 grid place-items-center shrink-0">
                    <ShoppingCart size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-slate-900">Sale #{s.id}</span>
                      <Badge tone={tone}>{s.status}</Badge>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 truncate">
                      {customer?.name || 'Walk-in'} · {s.saleDate} · {itemCount} item{itemCount === 1 ? '' : 's'}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-semibold tabular-nums text-sm">{money(s.total)}</div>
                    <div className="text-xs text-emerald-600 tabular-nums">+{money(s.profit)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

function hourGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}
