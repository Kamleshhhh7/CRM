import { useMemo } from 'react';
import { useCustomFields } from '../hooks/useCustomFields.jsx';
import { evalFormula } from '../lib/formula.js';
import { Calculator } from 'lucide-react';

export function CustomFieldsFieldset({ module, values = {}, onChange, builtIns = {} }) {
  const { byModule } = useCustomFields();
  const fields = byModule(module);

  const computed = useMemo(() => {
    const ctx = { ...builtIns };
    for (const f of fields) {
      if (f.fieldType === 'FORMULA') {
        ctx[f.fieldKey] = evalFormula(f.formula, ctx);
      } else {
        const raw = values[f.fieldKey];
        ctx[f.fieldKey] = f.fieldType === 'NUMBER' ? Number(raw) || 0 : raw ?? '';
      }
    }
    return ctx;
  }, [fields, values, builtIns]);

  if (fields.length === 0) return null;

  const set = (key, v) => onChange({ ...values, [key]: v });

  return (
    <div className="col-span-2 mt-2 pt-4 border-t border-slate-100">
      <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2.5">Custom fields</div>
      <div className="grid grid-cols-2 gap-3">
        {fields.map(f => (
          <label key={f.id} className="block">
            <span className="label flex items-center gap-1">
              {f.label}
              {f.fieldType === 'FORMULA' && <Calculator size={11} className="text-brand-500" />}
            </span>
            {f.fieldType === 'TEXT' && (
              <input className="input" value={values[f.fieldKey] ?? ''} onChange={e => set(f.fieldKey, e.target.value)} />
            )}
            {f.fieldType === 'NUMBER' && (
              <input type="number" step="any" className="input" value={values[f.fieldKey] ?? ''} onChange={e => set(f.fieldKey, e.target.value)} />
            )}
            {f.fieldType === 'FORMULA' && (
              <input className="input bg-slate-50 text-slate-700 font-medium" value={computed[f.fieldKey] ?? ''} readOnly title={f.formula} />
            )}
          </label>
        ))}
      </div>
    </div>
  );
}

export function CustomFieldsDisplay({ module, values = {}, builtIns = {} }) {
  const { byModule } = useCustomFields();
  const fields = byModule(module);

  const computed = useMemo(() => {
    const ctx = { ...builtIns };
    for (const f of fields) {
      if (f.fieldType === 'FORMULA') ctx[f.fieldKey] = evalFormula(f.formula, ctx);
      else ctx[f.fieldKey] = values[f.fieldKey] ?? '';
    }
    return ctx;
  }, [fields, values, builtIns]);

  const visible = fields.filter(f => {
    const v = computed[f.fieldKey];
    return v !== '' && v != null;
  });

  if (visible.length === 0) return null;

  return (
    <div className="mt-3 pt-3 border-t border-slate-100 space-y-1 text-xs">
      {visible.map(f => (
        <div key={f.id} className="flex justify-between gap-2">
          <span className="text-slate-500 truncate flex items-center gap-1">
            {f.fieldType === 'FORMULA' && <Calculator size={10} className="text-brand-400" />}
            {f.label}
          </span>
          <span className="font-medium text-slate-700 truncate tabular-nums">{computed[f.fieldKey]}</span>
        </div>
      ))}
    </div>
  );
}
