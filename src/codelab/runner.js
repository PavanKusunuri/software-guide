import jsrt from './jsrt.js?raw';
import pyrt from './pyrt.js?raw';

/* Wiring appended to the shared JS runtime to make a worker script. */
const JS_WORKER = `${jsrt}
self.onmessage = async function (e) {
  var id = e.data.id;
  try {
    postMessage({ id: id, type: 'started' });
    await clRunJs(e.data.code, function (level, args) { postMessage({ id: id, type: 'out', level: level, text: clFormatArgs(args) }); });
    postMessage({ id: id, type: 'done' });
  } catch (err) {
    var name = err && err.name ? err.name : 'Error';
    postMessage({ id: id, type: 'error', text: name + ': ' + (err && err.message !== undefined ? err.message : String(err)) });
  }
};`;

const LANES = {
  js: { src: JS_WORKER, limit: 5000, worker: null, chain: Promise.resolve() },
  py: { src: pyrt, limit: 10000, worker: null, chain: Promise.resolve() },
};

let nextId = 1;

function spawn(lane) {
  const url = URL.createObjectURL(new Blob([lane.src], { type: 'text/javascript' }));
  lane.worker = new Worker(url);
  URL.revokeObjectURL(url);
  return lane.worker;
}

/**
 * Run a snippet in a sandboxed Web Worker (no access to the page or its DOM).
 * Runs of the same language are queued one after another.
 * Events: onOut({level,text}), onStatus('starting'|'loading'|'running')
 * Resolves with { ok, error?, timedOut? }.
 */
export function runCode(lang, code, { onOut, onStatus } = {}) {
  const lane = LANES[lang];
  const job = () => new Promise((resolve) => {
    const id = nextId++;
    let timer = null;
    let w;
    try { w = lane.worker || spawn(lane); } catch (e) { resolve({ ok: false, error: 'Could not start a worker: ' + e.message }); return; }
    const finish = (res) => {
      clearTimeout(timer);
      w.removeEventListener('message', onMsg);
      w.removeEventListener('error', onErr);
      resolve(res);
    };
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        w.terminate(); lane.worker = null;
        finish({ ok: false, timedOut: true, error: `Stopped: the snippet ran for more than ${lane.limit / 1000} seconds (infinite loop?).` });
      }, lane.limit);
    };
    const onMsg = (e) => {
      const m = e.data;
      if (m.id !== id) return;
      if (m.type === 'status') onStatus?.(m.text);
      else if (m.type === 'started') { onStatus?.('running'); arm(); }
      else if (m.type === 'out') onOut?.({ level: m.level, text: m.text });
      else if (m.type === 'done') finish({ ok: true });
      else if (m.type === 'error') finish({ ok: false, error: m.text });
    };
    const onErr = (e) => {
      lane.worker = null;
      finish({ ok: false, error: e.message || 'The runtime failed to start (are you offline?).' });
    };
    w.addEventListener('message', onMsg);
    w.addEventListener('error', onErr);
    onStatus?.(lang === 'py' ? 'starting' : 'running');
    w.postMessage({ id, code });
    if (lang === 'js') arm();
  });
  const p = lane.chain.then(job, job);
  lane.chain = p.catch(() => {});
  return p;
}

/* Start downloading the Python runtime early (used when a Python snippet scrolls into view). */
export function warmPython() {
  const lane = LANES.py;
  if (lane.worker || lane.warming) return;
  lane.warming = true;
  runCode('py', 'pass');
}
