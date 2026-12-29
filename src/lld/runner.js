/* Runs user code in a Web Worker so an infinite loop cannot freeze the page.
   The code is the body of an async function receiving (log, check, sleep). */
const WORKER_SRC = `
self.onmessage = async (e) => {
  const logs = []; const checks = [];
  const fmt = (a) => a.map((x) => {
    if (typeof x === 'string') return x;
    try { return JSON.stringify(x, (k, v) => (typeof v === 'bigint' ? String(v) : v instanceof Map ? Object.fromEntries(v) : v instanceof Set ? [...v] : v)); } catch (err) { return String(x); }
  }).join(' ');
  const log = (...a) => { if (logs.length < 400) logs.push(fmt(a)); };
  const check = (name, ok) => { checks.push({ name: String(name), ok: !!ok }); };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
    await new AsyncFunction('log', 'check', 'sleep', e.data)(log, check, sleep);
    self.postMessage({ logs, checks });
  } catch (err) {
    self.postMessage({ logs, checks, error: String((err && err.stack) || err).split('\\n').slice(0, 4).join('\\n') });
  }
};`;

export function runCode(code, timeoutMs = 5000) {
  return new Promise((resolve) => {
    let worker; let url;
    const done = (r) => { try { worker && worker.terminate(); url && URL.revokeObjectURL(url); } catch { /* ignore */ } resolve(r); };
    try {
      url = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
      worker = new Worker(url);
    } catch (err) {
      done({ logs: [], checks: [], error: 'This browser blocked the code runner (Web Workers unavailable).' });
      return;
    }
    const t = setTimeout(() => done({ logs: [], checks: [], error: `Stopped after ${timeoutMs / 1000}s: the code took too long (infinite loop?).` }), timeoutMs);
    worker.onmessage = (e) => { clearTimeout(t); done(e.data); };
    worker.onerror = (e) => { clearTimeout(t); done({ logs: [], checks: [], error: e.message || 'Script error' }); };
    worker.postMessage(code);
  });
}
