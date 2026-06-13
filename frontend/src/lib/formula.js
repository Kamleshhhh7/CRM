const IDENT = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

export function evalFormula(expr, ctx) {
  if (!expr || typeof expr !== 'string') return '';
  try {
    const keys = Object.keys(ctx || {}).filter(k => IDENT.test(k));
    const values = keys.map(k => {
      const v = ctx[k];
      if (v === '' || v == null) return 0;
      const n = Number(v);
      return Number.isFinite(n) ? n : 0;
    });
    // eslint-disable-next-line no-new-func
    const fn = new Function(...keys, `"use strict"; return (${expr});`);
    const out = fn(...values);
    if (typeof out === 'number' && Number.isFinite(out)) {
      return Math.round(out * 100) / 100;
    }
    if (out == null) return '';
    return String(out);
  } catch {
    return '';
  }
}
