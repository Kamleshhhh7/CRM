import { useEffect, useState } from 'react';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { api, endpoints } from '../api/client.js';
import PageHeader from '../components/PageHeader.jsx';
import { FullPageSpinner } from '../components/Spinner.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { BarChart3 } from 'lucide-react';
import { useMoney } from '../hooks/useMoney.js';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];

export default function Reports() {
  const money = useMoney();
  const [trend, setTrend] = useState(null);
  const [top, setTop] = useState(null);
  const [kpi, setKpi] = useState(null);

  useEffect(() => {
    api.get(endpoints.salesTrend, { params: { days: 30 } }).then(r => setTrend(r.data));
    api.get(endpoints.topProducts).then(r => setTop(r.data));
    api.get(endpoints.dashboard).then(r => setKpi(r.data));
  }, []);

  if (!trend || !top || !kpi) return <FullPageSpinner />;

  const hasSales = top.length > 0;

  return (
    <>
      <PageHeader title="Reports" subtitle="Insights across sales, products, and profitability" />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Kv label="Total sales" value={money(kpi.totalSales)} tone="brand" />
        <Kv label="Gross profit" value={money(kpi.grossProfit)} tone="emerald" />
        <Kv label="Total expenses" value={money(kpi.totalExpenses)} tone="rose" />
        <Kv label="Stock value" value={money(kpi.stockValue)} tone="slate" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5 lg:col-span-2">
          <h3 className="section-title mb-4">30-day sales</h3>
          {trend.every(t => !t.total) ? (
            <div className="py-20 text-center text-sm text-slate-400">No sales in the last 30 days.</div>
          ) : (
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <LineChart data={trend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={d => d.slice(5)} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} width={52} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} formatter={(v) => [money(v), 'Total']} />
                  <Line type="monotone" dataKey="total" stroke="#4f46e5" strokeWidth={2.5} dot={false} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card p-5">
          <h3 className="section-title mb-4">Top products by volume</h3>
          {hasSales ? (
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer>
                <BarChart data={top}>
                  <CartesianGrid stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                  <Bar dataKey="quantity" fill="#6366f1" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState icon={BarChart3} title="Nothing to show yet" description="Record some sales to see charts." />
          )}
        </div>

        <div className="card p-5">
          <h3 className="section-title mb-4">Product mix</h3>
          {hasSales ? (
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={top} dataKey="quantity" nameKey="name" outerRadius={100} innerRadius={55} strokeWidth={2}>
                    {top.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState icon={BarChart3} title="Nothing to show yet" description="Record some sales to see charts." />
          )}
        </div>
      </div>
    </>
  );
}

function Kv({ label, value, tone }) {
  const bar = {
    brand: 'from-brand-500', emerald: 'from-emerald-500',
    rose: 'from-rose-500', slate: 'from-slate-500',
  }[tone] || 'from-brand-500';
  return (
    <div className="card p-4 relative overflow-hidden">
      <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${bar} to-transparent`} />
      <div className="text-[10px] text-slate-400 uppercase tracking-wider">{label}</div>
      <div className="text-lg font-semibold tracking-tightish mt-1 tabular-nums">{value}</div>
    </div>
  );
}
