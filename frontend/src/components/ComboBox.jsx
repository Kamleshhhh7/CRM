import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export default function ComboBox({
  value,
  onChange,
  items = [],
  placeholder = 'Search…',
  allowFreeText = false,
  className = '',
  disabled = false,
  emptyLabel = 'No matches',
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const wrapRef = useRef(null);
  const inputRef = useRef(null);

  const current = useMemo(
    () => (!allowFreeText ? items.find(i => String(i.value) === String(value)) : null),
    [items, value, allowFreeText]
  );

  const displayValue = allowFreeText
    ? (value ?? '')
    : (open ? query : (current?.label ?? ''));

  const filtered = useMemo(() => {
    const q = (query || '').toLowerCase().trim();
    if (!q) return items;
    return items.filter(i =>
      (i.label || '').toLowerCase().includes(q) ||
      (i.sub || '').toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    function handler(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
        setQuery('');
      }
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => { setHighlight(0); }, [query, open]);

  const pick = (item) => {
    if (!item) return;
    if (allowFreeText) onChange(item.label, item);
    else onChange(item.value, item);
    setOpen(false);
    setQuery('');
    inputRef.current?.blur();
  };

  const onKeyDown = (e) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setOpen(true);
      return;
    }
    if (!open) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setHighlight(h => Math.min(h + 1, filtered.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlight(h => Math.max(h - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(filtered[highlight]); }
    else if (e.key === 'Escape') { setOpen(false); setQuery(''); }
  };

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <div className="relative">
        <input
          ref={inputRef}
          className="input pr-8"
          value={displayValue}
          placeholder={placeholder}
          disabled={disabled}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          onChange={(e) => {
            const v = e.target.value;
            setQuery(v);
            setOpen(true);
            if (allowFreeText) onChange(v, null);
          }}
        />
        <button
          type="button"
          tabIndex={-1}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
          onClick={() => { setOpen(o => !o); inputRef.current?.focus(); }}
        >
          <ChevronDown size={16} className={`transition ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {open && (
        <div className="absolute z-30 mt-1 left-0 right-0 bg-white rounded-xl border border-slate-200 shadow-card max-h-64 overflow-auto py-1">
          {filtered.length === 0 && (
            <div className="px-3 py-3 text-sm text-slate-400 text-center">
              {allowFreeText && query
                ? <>Press enter to use "<span className="font-medium text-slate-600">{query}</span>"</>
                : emptyLabel}
            </div>
          )}
          {filtered.map((item, i) => {
            const isActive = !allowFreeText && String(value) === String(item.value);
            const isHL = i === highlight;
            return (
              <button
                key={(item.value ?? item.label) + '-' + i}
                type="button"
                onMouseEnter={() => setHighlight(i)}
                onClick={() => pick(item)}
                className={`w-full flex items-center gap-2 px-3 py-2 text-left text-sm transition ${
                  isHL ? 'bg-brand-50' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="truncate">{item.label}</div>
                  {item.sub && <div className="text-xs text-slate-400 truncate">{item.sub}</div>}
                </div>
                {isActive && <Check size={14} className="text-brand-600" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
