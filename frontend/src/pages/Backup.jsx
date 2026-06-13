import { useEffect, useRef, useState } from 'react';
import { DatabaseBackup, Download, Upload, FileText, FileSpreadsheet, FileDown, AlertTriangle } from 'lucide-react';
import { api, endpoints } from '../api/client.js';
import PageHeader from '../components/PageHeader.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { useToast } from '../hooks/useToast.jsx';

const EXPORT_TARGETS = [
  { key: 'customers', label: 'Customers' },
  { key: 'products',  label: 'Products' },
  { key: 'sales',     label: 'Sales' },
  { key: 'finance',   label: 'Finance / Ledger' },
];

export default function Backup() {
  const toast = useToast();
  const [preview, setPreview] = useState(null);
  const [restoreFile, setRestoreFile] = useState(null);
  const [restoreMode, setRestoreMode] = useState('merge');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    api.get(endpoints.backupPreview).then(r => setPreview(r.data)).catch(() => {});
  }, []);

  const downloadFile = async (url, filename) => {
    try {
      const r = await api.get(url, { responseType: 'blob' });
      const blob = new Blob([r.data]);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(a.href);
      toast.success(`${filename} downloaded.`);
    } catch {}
  };

  const runBackup = () => downloadFile(endpoints.backupDownload, `crm-backup-${new Date().toISOString().slice(0, 10)}.json`);

  const runExport = (fmt, target) => {
    const urlFn = fmt === 'csv' ? endpoints.exportCsv : fmt === 'xlsx' ? endpoints.exportXlsx : endpoints.exportPdf;
    const ext = fmt === 'xlsx' ? 'xls' : fmt;
    downloadFile(urlFn(target), `${target}.${ext}`);
  };

  const pickFile = (e) => {
    const f = e.target.files?.[0];
    setRestoreFile(f || null);
  };

  const doRestore = async () => {
    if (!restoreFile) return;
    setBusy(true);
    try {
      const text = await restoreFile.text();
      const parsed = JSON.parse(text);
      const r = await api.post(`${endpoints.backupRestore}?replace=${restoreMode === 'replace'}`, parsed);
      const loaded = r.data?.loaded || {};
      const summary = Object.entries(loaded).map(([k, v]) => `${k}: ${v}`).join(', ');
      toast.success(`Restore complete (${restoreMode}). ${summary}`);
      setConfirmOpen(false);
      setRestoreFile(null);
      if (fileRef.current) fileRef.current.value = '';
      api.get(endpoints.backupPreview).then(r => setPreview(r.data));
    } catch (e) {
      if (e instanceof SyntaxError) toast.error('Backup file is not valid JSON.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Backup & export"
        subtitle="Download your data in any format, or restore from a previous backup"
      />

      {preview && (
        <div className="card p-5 mb-5">
          <div className="flex items-center gap-2 mb-3 text-slate-500 text-xs font-medium uppercase tracking-wider">
            <DatabaseBackup size={14} /> Current snapshot
          </div>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-sm">
            {['customers','products','sales','ledger','tasks','returns'].map(k => (
              <div key={k} className="rounded-xl bg-slate-50 px-3 py-2">
                <div className="text-[10px] uppercase text-slate-400">{k}</div>
                <div className="font-semibold tabular-nums text-slate-800">{preview[k] ?? 0}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="card p-5">
          <h3 className="section-title mb-1">Full backup</h3>
          <p className="text-xs text-slate-500 mb-4">Download a JSON file with all business data. Use for disaster recovery or moving environments.</p>
          <button className="btn-primary w-full" onClick={runBackup}><Download size={16} /> Download backup (.json)</button>
        </div>

        <div className="card p-5">
          <h3 className="section-title mb-1">Restore backup</h3>
          <p className="text-xs text-slate-500 mb-4">Upload a previously downloaded backup file to restore data. Admin only.</p>
          <label className="block">
            <input ref={fileRef} type="file" accept="application/json,.json" onChange={pickFile} className="hidden" />
            <div className="btn-secondary w-full cursor-pointer justify-center" onClick={() => fileRef.current?.click()}>
              <Upload size={16} /> {restoreFile ? restoreFile.name : 'Choose backup file'}
            </div>
          </label>

          <div className="mt-3 flex gap-2 text-xs">
            <label className={`flex-1 rounded-xl border p-2 cursor-pointer ${restoreMode === 'merge' ? 'border-brand-400 bg-brand-50/50' : 'border-slate-200'}`}>
              <input type="radio" className="mr-2" checked={restoreMode === 'merge'} onChange={() => setRestoreMode('merge')} />
              <b>Merge</b> — keep existing data, add/update from file.
            </label>
            <label className={`flex-1 rounded-xl border p-2 cursor-pointer ${restoreMode === 'replace' ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'}`}>
              <input type="radio" className="mr-2" checked={restoreMode === 'replace'} onChange={() => setRestoreMode('replace')} />
              <b>Replace</b> — wipe current data first.
            </label>
          </div>

          <button
            className="btn-primary w-full mt-4"
            disabled={!restoreFile}
            onClick={() => setConfirmOpen(true)}
          >
            <Upload size={16} /> Restore now
          </button>
        </div>
      </div>

      <div className="card p-5 mt-5">
        <h3 className="section-title mb-1">Per-module exports</h3>
        <p className="text-xs text-slate-500 mb-4">Export individual tables as CSV (for Excel), Excel XML, or PDF reports.</p>
        <div className="grid md:grid-cols-2 gap-3">
          {EXPORT_TARGETS.map(t => (
            <div key={t.key} className="rounded-xl border border-slate-200 p-3 flex items-center justify-between">
              <div>
                <div className="font-medium text-sm text-slate-800">{t.label}</div>
                <div className="text-xs text-slate-400">Download in your preferred format</div>
              </div>
              <div className="flex gap-1">
                <button className="btn-icon" title="CSV" onClick={() => runExport('csv', t.key)}><FileText size={16} /></button>
                <button className="btn-icon" title="Excel" onClick={() => runExport('xlsx', t.key)}><FileSpreadsheet size={16} /></button>
                <button className="btn-icon" title="PDF" onClick={() => runExport('pdf', t.key)}><FileDown size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={restoreMode === 'replace' ? 'Replace all data?' : 'Restore from backup?'}
        message={
          restoreMode === 'replace'
            ? 'This wipes all customers, products, sales, ledger, tasks and returns, then loads from the file. This cannot be undone.'
            : 'Data from the backup file will be merged with your current data. Existing IDs will be overwritten.'
        }
        confirmLabel={restoreMode === 'replace' ? 'Wipe & restore' : 'Restore'}
        busy={busy}
        onClose={() => setConfirmOpen(false)}
        onConfirm={doRestore}
      />
    </>
  );
}
