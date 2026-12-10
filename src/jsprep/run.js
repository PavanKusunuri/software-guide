/* Tiny in-browser (and in-Node) code runner used by the "Run" buttons and by scripts/verify-jsprep.mjs.
   It captures console output, waits for timers, and formats values like Node's console on a single line. */

export function show(v, depth = 0, seen = new Set()) {
  if (typeof v === 'string') return depth ? `'${v}'` : v;
  if (typeof v === 'bigint') return `${v}n`;
  if (typeof v === 'symbol') return v.toString();
  if (typeof v === 'function') {
    const n = v.name;
    const cls = /^class\b/.test(Function.prototype.toString.call(v));
    return cls ? `[class ${n || '(anonymous)'}]` : n ? `[Function: ${n}]` : '[Function (anonymous)]';
  }
  if (v === null || typeof v !== 'object') return Object.is(v, -0) ? '-0' : String(v);
  if (seen.has(v)) return '[Circular]';
  if (v instanceof Error) return `${v.name}: ${v.message}`;
  if (v instanceof Date) return v.toISOString();
  if (v instanceof RegExp) return String(v);
  if (v instanceof Promise) return 'Promise { <pending> }';
  if (depth > 2) return Array.isArray(v) ? '[Array]' : '[Object]';
  seen.add(v);
  let out;
  if (Array.isArray(v)) {
    out = v.length ? `[ ${v.map((x) => show(x, depth + 1, seen)).join(', ')} ]` : '[]';
  } else if (v instanceof Map) {
    out = `Map(${v.size}) {${v.size ? ' ' : ''}${[...v].map(([k, x]) => `${show(k, depth + 1, seen)} => ${show(x, depth + 1, seen)}`).join(', ')}${v.size ? ' ' : ''}}`;
  } else if (v instanceof Set) {
    out = `Set(${v.size}) {${v.size ? ' ' : ''}${[...v].map((x) => show(x, depth + 1, seen)).join(', ')}${v.size ? ' ' : ''}}`;
  } else if (v instanceof WeakMap || v instanceof WeakSet) {
    out = `${v.constructor.name} { <items unknown> }`;
  } else {
    const keys = Reflect.ownKeys(v).filter((k) => Object.getOwnPropertyDescriptor(v, k).enumerable);
    const ctor = Object.getPrototypeOf(v) === null ? '[Object: null prototype] ' : v.constructor && v.constructor !== Object ? `${v.constructor.name} ` : '';
    const body = keys.map((k) => {
      const d = Object.getOwnPropertyDescriptor(v, k);
      const key = typeof k === 'symbol' ? `[${k.toString()}]` : /^[A-Za-z_$][\w$]*$/.test(k) ? k : `'${k}'`;
      const val = 'value' in d ? show(d.value, depth + 1, seen) : d.get && d.set ? '[Getter/Setter]' : d.get ? '[Getter]' : '[Setter]';
      return `${key}: ${val}`;
    });
    out = body.length ? `${ctor}{ ${body.join(', ')} }` : `${ctor}{}`;
  }
  seen.delete(v);
  return out;
}

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

export async function runCode(src, { limit = 3000 } = {}) {
  const lines = [];
  const push = (...a) => lines.push(a.map((x) => show(x)).join(' '));
  const con = { log: push, info: push, warn: push, error: push, table: push };
  let pending = 0;
  const realST = globalThis.setTimeout.bind(globalThis);
  const realCT = globalThis.clearTimeout.bind(globalThis);
  const live = new Map();
  const st = (fn, ms, ...args) => {
    pending++;
    const id = realST(() => { live.delete(id); pending--; try { fn(...args); } catch (e) { lines.push(`Uncaught ${show(e)}`); } }, ms);
    live.set(id, true);
    return id;
  };
  const ct = (id) => { if (live.delete(id)) pending--; realCT(id); };
  const started = Date.now();
  const tick = (ms = 0) => new Promise((r) => realST(r, ms));
  try {
    const fn = new AsyncFunction('console', 'setTimeout', 'clearTimeout', src);
    await fn(con, st, ct);
    await tick();
    while (pending > 0 && Date.now() - started < limit) await tick(5);
    await tick();
  } catch (e) {
    lines.push(`Uncaught ${show(e)}`);
  }
  for (const id of live.keys()) realCT(id);
  return lines.join('\n');
}
