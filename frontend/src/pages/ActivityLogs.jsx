import { useEffect, useState, useCallback } from 'react';
import { FileClock, RefreshCw, Filter } from 'lucide-react';
import { api, endpoints } from '../api/client.js';
import PageHeader from '../components/PageHeader.jsx';
import Badge from '../components/Badge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { SkeletonGrid } from '../components/Spinner.jsx';

const ACTION_TONES = {
  CREATE:       'success',
  UPDATE:       'info',
  DELETE:       'danger',
  STOCK_ADJUST: 'warning',
  RETURN:       'warning',
  LOGIN:        'neutral',
  LOGOUT:       'neutral',
};

const ACTIONS = ['', 'CREATE', 'UPDATE', 'DELETE', 'STOCK_ADJUST', 'RETURN'];
const ENTITIES = ['', 'Customer', 'Product', 'Sale', 'LedgerEntry', 'Task', 'SaleReturn', 'Backup', 'Restore'];

export default function ActivityLogs() {
  const [data, setData] = useState(null);
  const [filters, setFilters] = useState({ user: '', action: '', entity: '', from: '', to: '' });
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const params = {};
      Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v; });
      params.page = page;
      params.size = 50;
      const r = await api.get(endpoints.auditLogs, { params });
      setData(r.data);
    } finally {
      setBusy(false);
    }
  }, [filters, page]);

  useEffect(() => { load(); }, [load]);

  const reset = () => {
    setFilters({ user: '', action: '', entity: '', from: '', to: '' });
    setPage(0);
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.size)) : 1;

  return (
    <>
      <PageHeader
        title="Activity log"
        subtitle={data ? `${data.total} entries` : 'Audit trail of critical actions'}
        action={
          <button className="btn-secondary" onClick={() => load()} disabled={busy}>
            <RefreshCw size={14} className={busy ? 'animate-spin' : ''} /> Refresh
          </button>
        }
      />

      <div className="card p-4 mb-4">
        <div className="flex items-center gap-2 mb-3 text-slate-500 text-xs font-medium">
          <Filter size={14} /> Filters
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <input
            className="input"
            placeholder="User"
            value={filters.user}
            onChange={e => { setPage(0); setFilters(f => ({ ...f, user: e.target.value })); }}
          />
          <select
            className="input"
            value={filters.action}
            onChange={e => { setPage(0); setFilters(f => ({ ...f, action: e.target.value })); }}
          >
            {ACTIONS.map(a => <option key={a} value={a}>{a || 'Any action'}</option>)}
          </select>
          <select
            className="input"
            value={filters.entity}
            onChange={e => { setPage(0); setFilters(f => ({ ...f, entity: e.target.value })); }}
          >
            {ENTITIES.map(e => <option key={e} value={e}>{e || 'Any entity'}</option>)}
          </select>
          <input
            type="date"
            className="input"
            value={filters.from}
            onChange={e => { setPage(0); setFilters(f => ({ ...f, from: e.target.value })); }}
          />
          <input
            type="date"
            className="input"
            value={filters.to}
            onChange={e => { setPage(0); setFilters(f => ({ ...f, to: e.target.value })); }}
          />
        </div>
        <div className="mt-3 flex justify-end">
          <button className="btn-secondary" onClick={reset}>Clear filters</button>
        </div>
      </div>

      {!data ? (
        <SkeletonGrid />
      ) : data.items.length === 0 ? (
        <EmptyState icon={FileClock} title="No activity matches your filters" description="Try a broader date range or clear filters." />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Time</th>
                  <th className="text-left px-4 py-3 font-medium">User</th>
                  <th className="text-left px-4 py-3 font-medium">Action</th>
                  <th className="text-left px-4 py-3 font-medium">Entity</th>
                  <th className="text-left px-4 py-3 font-medium">Message</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map(row => (
                  <tr key={row.id} className="hover:bg-slate-50/40">
                    <td className="px-4 py-2.5 whitespace-nowrap tabular-nums text-slate-600">
                      {new Date(row.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-800">{row.username}</td>
                    <td className="px-4 py-2.5"><Badge tone={ACTION_TONES[row.actionType] || 'neutral'}>{row.actionType}</Badge></td>
                    <td className="px-4 py-2.5">
                      <span className="text-slate-700">{row.entityName}</span>
                      {row.entityId != null && <span className="text-slate-400 text-xs ml-1">#{row.entityId}</span>}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{row.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-xs text-slate-500">
            <span>Page {page + 1} of {totalPages}</span>
            <div className="flex gap-2">
              <button className="btn-secondary" disabled={page === 0} onClick={() => setPage(p => Math.max(0, p - 1))}>Prev</button>
              <button className="btn-secondary" disabled={page + 1 >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
