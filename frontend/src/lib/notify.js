let notifier = null;

export function setNotifier(fn) { notifier = fn; }

export function notify(type, message) {
  if (notifier && message) notifier(type, message);
}

export function extractMessage(err, fallback = 'Request failed') {
  if (!err) return fallback;
  const r = err.response;
  if (r) {
    const d = r.data;
    if (d && typeof d === 'object' && d.message) return d.message;
    if (typeof d === 'string' && d) return d;
    return `HTTP ${r.status}${r.statusText ? ': ' + r.statusText : ''}`;
  }
  if (err.code === 'ERR_NETWORK') return 'Network error — is the backend running?';
  return err.message || fallback;
}
