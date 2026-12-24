/* The address bar is the source of truth. Each move is a history entry, so Back works. */
export function setParams(params) {
  const next = `?${new URLSearchParams(params)}`;
  if (next === location.search) return;
  try { history.pushState(null, '', next); } catch { /* ignore */ }
}

/* Open any topic from anywhere, e.g. open({ ep: 'patterns', p: 'strategy' }). App listens for the event. */
export function open(params) {
  setParams(params);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
