/* Builds src/codelab/generated.json by RUNNING every Code Lab snippet for real.
 *
 *   node scripts/gen-codelab.mjs
 *
 * For each method / type / OOP topic it records
 *   - code : the runnable snippet, with `// value` comments added to every console.log / print line
 *   - out  : the real output (shown as sample output before the reader presses Run)
 *   - viz  : before / after / result snapshots that drive the animation
 * JavaScript is executed in Node with the same formatter the in-browser runner uses (src/codelab/jsrt.js);
 * Python is executed by CPython (scripts/gen_codelab.py). Any snippet that throws fails the build,
 * so the docs can never show an example that does not work.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rt = new Function(fs.readFileSync(path.join(ROOT, 'src/codelab/jsrt.js'), 'utf8') + '\nreturn { clInspect, clFormatArgs, clRunJs };')();
const { JS_TYPES, PY_TYPES, PY_DATATYPES, OOP_TOPICS } = await import(pathToFileURL(path.join(ROOT, 'src/codelab/catalog.js')).href);

const errors = [];
const warnings = [];
const fail = (key, msg) => errors.push(`${key}: ${msg}`);

/* ---------------------------------------------------------------- code builders */
function buildCode(lang, it) {
  const L = [];
  const py = lang === 'py';
  if (it.setup) L.push(it.setup);
  if (it.call !== undefined) {
    L.push(py ? `result = ${it.call}` : `const result = ${it.call};`);
    L.push(py ? 'print(result)' : 'console.log(result);');
  } else if (it.stmt) L.push(it.stmt);
  if (it.recv) L.push(py ? `print(${it.recv})` : `console.log(${it.recv});`);
  if (it.extra) { L.push(''); L.push(it.extra); }
  return L.join('\n');
}

/* ---------------------------------------------------------------- JavaScript side */
const chr = (c) => ({ ' ': '␣', '\n': '↵', '\t': '⇥' }[c] ?? c);
const LIMIT = 30;
const boxJs = (x) => (typeof x === 'string' ? (x === '' ? '""' : x) : rt.clInspect(x, { quote: true }));
const cap = (items) => ({ items: items.slice(0, LIMIT), ...(items.length > LIMIT ? { more: true } : {}) });
function snapJs(v) {
  const text = rt.clInspect(v, { quote: true });
  if (Array.isArray(v)) return { k: 'arr', ...cap(Array.from(v, boxJs)), text };
  if (typeof v === 'string') return { k: 'str', ...cap(Array.from(v).map(chr)), text };
  if (v instanceof Map) return { k: 'map', ...cap([...v].map(([a, b]) => [boxJs(a), boxJs(b)])), text };
  if (v instanceof Set) return { k: 'set', ...cap([...v].map(boxJs)), text };
  if (v && typeof v === 'object' && [Object.prototype, null].includes(Object.getPrototypeOf(v))) {
    const keys = Reflect.ownKeys(v).filter((k) => Object.prototype.propertyIsEnumerable.call(v, k));
    return { k: 'map', ...cap(keys.map((k) => [String(k), boxJs(v[k])])), text };
  }
  return { k: 'val', text };
}

async function vizJs(it) {
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  const hasCall = it.call !== undefined;
  const body = `${it.setup || ''}
const __pre = ${it.recv ? `__snap(${it.recv})` : 'null'};
${hasCall ? `const __res = ${it.call};` : ''}
${it.stmt || ''}
const __post = ${it.recv ? `__snap(${it.recv})` : 'null'};
return { pre: __pre, post: __post, res: ${hasCall ? '__snap(__res)' : 'null'} };`;
  return new AsyncFunction('__snap', 'console', body)(snapJs, new Proxy({}, { get: () => () => {} }));
}

async function runJs(code, mode) {
  const lines = code.split('\n');
  const marked = lines.map((ln, i) => (/^\s*console\.log\(/.test(ln) ? ln.replace('console.log(', `console.log(__m(${i}), `) : ln));
  const per = new Map();
  const out = [];
  await rt.clRunJs(marked.join('\n'), (level, args, line) => {
    const raw = rt.clFormatArgs(args);
    out.push(raw);
    if (line != null) {
      if (!per.has(line)) per.set(line, []);
      per.get(line).push({ raw, rep: args.map((a) => rt.clInspect(a, { quote: true })).join(' ') });
    }
  });
  const texts = new Map();
  lines.forEach((ln, i) => {
    const calls = per.get(i);
    if (!calls || calls.length !== 1 || ln.includes('//')) return;
    let t = mode === 'repr' ? calls[0].rep : calls[0].raw;
    if (t.includes('\n')) { if (mode === 'repr') t = t.replace(/\n/g, '\\n'); else return; }
    if (t.length > 90) return;
    texts.set(i, t);
  });
  /* align the comments of each run of consecutive annotated lines */
  const idx = [...texts.keys()].sort((a, b) => a - b);
  for (let a = 0; a < idx.length;) {
    let b = a;
    while (b + 1 < idx.length && idx[b + 1] === idx[b] + 1) b++;
    const group = idx.slice(a, b + 1);
    const col = Math.min(Math.max(...group.map((i) => lines[i].length)) + 2, 52);
    group.forEach((i) => { lines[i] = lines[i] + ' '.repeat(Math.max(2, col - lines[i].length)) + '// ' + texts.get(i); });
    a = b + 1;
  }
  return { code: lines.join('\n'), out: out.join('\n') };
}

/* ---------------------------------------------------------------- collect tasks */
const results = {};
const pyTasks = [];

function checkItem(type, it, key) {
  for (const f of ['c', 'n', 'sig', 'd', 'ret', 'tip']) if (typeof it[f] !== 'string' || !it[f]) fail(key, `missing field "${f}"`);
  if (typeof it.mut !== 'boolean') fail(key, 'missing boolean "mut"');
  if (!type.groups.some((g) => g.id === it.c)) fail(key, `unknown group "${it.c}"`);
  if (it.call === undefined && !it.stmt) fail(key, 'needs call or stmt');
}

const seen = new Set();
for (const type of JS_TYPES) {
  for (const it of type.items) {
    const key = `js.${type.id}.${it.n}`;
    if (seen.has(key)) fail(key, 'duplicate name');
    seen.add(key);
    checkItem(type, it, key);
    try {
      const viz = await vizJs(it);
      const { code, out } = await runJs(buildCode('js', it), 'repr');
      results[key] = { code, out, viz };
      if (viz.pre && viz.post && it.recv) {
        const changed = JSON.stringify(viz.pre.items ?? viz.pre.text) !== JSON.stringify(viz.post.items ?? viz.post.text);
        if (changed !== it.mut && !it.mutNote) warnings.push(`${key}: mut=${it.mut} but snapshots ${changed ? 'differ' : 'are identical'}`);
      }
    } catch (e) { fail(key, e.stack || String(e)); }
  }
}
for (const type of PY_TYPES) {
  for (const it of type.items) {
    const key = `py.${type.id}.${it.n}`;
    if (seen.has(key)) fail(key, 'duplicate name');
    seen.add(key);
    checkItem(type, it, key);
    pyTasks.push({ key, code: buildCode('py', it), mode: 'repr', viz: { setup: it.setup, call: it.call, stmt: it.stmt, recv: it.recv }, mut: it.mut, hasRecv: !!it.recv, mutNote: it.mutNote });
  }
}
for (const t of PY_DATATYPES.types) pyTasks.push({ key: `pytypes.${t.id}`, code: t.code, mode: 'raw' });
for (const o of OOP_TOPICS) {
  for (const lang of ['js', 'py']) {
    const key = `oop.${o.id}.${lang}`;
    if (typeof o[lang] !== 'string') { fail(key, 'missing snippet'); continue; }
    if (lang === 'py') pyTasks.push({ key, code: o[lang], mode: 'raw' });
    else try { results[key] = await runJs(o[lang], 'raw'); } catch (e) { fail(key, e.stack || String(e)); }
  }
}

/* ---------------------------------------------------------------- Python tasks */
if (pyTasks.length) {
  const r = spawnSync('python3', ['-I', path.join(ROOT, 'scripts/gen_codelab.py')], {
    input: JSON.stringify(pyTasks), encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, PYTHONHASHSEED: '0', PYTHONIOENCODING: 'utf-8' },
  });
  if (r.status !== 0) { console.error(r.stderr); process.exit(1); }
  const byKey = Object.fromEntries(pyTasks.map((t) => [t.key, t]));
  for (const res of JSON.parse(r.stdout)) {
    if (res.error) { fail(res.key, res.error); continue; }
    const { key, ...rest } = res;
    results[key] = rest;
    const t = byKey[key];
    if (t.hasRecv && rest.viz?.pre && rest.viz?.post) {
      const changed = JSON.stringify(rest.viz.pre.items ?? rest.viz.pre.text) !== JSON.stringify(rest.viz.post.items ?? rest.viz.post.text);
      if (changed !== t.mut && !t.mutNote) warnings.push(`${key}: mut=${t.mut} but snapshots ${changed ? 'differ' : 'are identical'}`);
    }
  }
}

/* ---------------------------------------------------------------- write */
warnings.forEach((w) => console.warn('warn  ', w));
if (errors.length) {
  errors.forEach((e) => console.error('ERROR ', e));
  console.error(`\n${errors.length} snippet(s) failed; generated.json not written.`);
  process.exit(1);
}
const sorted = Object.fromEntries(Object.keys(results).sort().map((k) => [k, results[k]]));
fs.writeFileSync(path.join(ROOT, 'src/codelab/generated.json'), JSON.stringify(sorted));
console.log(`ok: ${Object.keys(sorted).length} snippets run, ${warnings.length} warning(s)`);
