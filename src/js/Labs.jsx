import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Seg, Slider, Check, Btn } from '../playbook/ui.jsx';

/* ---------- shared bits ---------- */
const show = (v) => {
  if (typeof v === 'string') return JSON.stringify(v);
  if (v === undefined) return 'undefined';
  if (typeof v === 'number' && Object.is(v, -0)) return '-0';
  if (typeof v === 'bigint') return `${v}n`;
  if (typeof v === 'function') return 'ƒ';
  if (Array.isArray(v)) return `[${v.map(show).join(', ')}]`;
  if (v && typeof v === 'object') {
    if (v instanceof Error) return `${v.name}: ${v.message}`;
    return `{ ${Object.entries(v).map(([k, x]) => `${k}: ${show(x)}`).join(', ')} }`;
  }
  return String(v);
};

const Chip = ({ children, tone = '', k }) => (
  <motion.span layout key={k} className={`jl-chip ${tone}`} initial={{ opacity: 0, scale: 0.6, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.5 }} transition={{ type: 'spring', stiffness: 420, damping: 28 }}>
    {children}
  </motion.span>
);

function Chips({ items, tones = [], label }) {
  return (
    <div className="jl-chips" aria-label={label}>
      <AnimatePresence initial={false} mode="popLayout">
        {items.map((v, i) => <Chip key={`${i}-${show(v)}`} tone={tones[i] || ''}>{show(v)}</Chip>)}
      </AnimatePresence>
      {items.length === 0 && <i className="jt-empty">empty array</i>}
    </div>
  );
}

/* =========================================================== ARRAY LAB */
const num = (a) => a.every((x) => typeof x === 'number');
const AM = [
  { g: 'Change it', n: 'push', code: 'arr.push(99)', run: (a) => a.push(99), note: 'Adds to the end. Returns the NEW LENGTH.' },
  { g: 'Change it', n: 'pop', code: 'arr.pop()', run: (a) => a.pop(), note: 'Removes the last item and returns it.' },
  { g: 'Change it', n: 'unshift', code: 'arr.unshift(0)', run: (a) => a.unshift(0), note: 'Adds to the front (slow on big arrays: everything shifts). Returns the new length.' },
  { g: 'Change it', n: 'shift', code: 'arr.shift()', run: (a) => a.shift(), note: 'Removes the first item and returns it.' },
  { g: 'Change it', n: 'splice', code: 'arr.splice(1, 2, "a", "b")', run: (a) => a.splice(1, 2, 'a', 'b'), note: 'Cuts out 2 items at index 1, inserts "a","b". Returns the REMOVED items.' },
  { g: 'Change it', n: 'reverse', code: 'arr.reverse()', run: (a) => a.reverse(), note: 'Reverses in place and returns the same array.' },
  { g: 'Change it', n: 'sort()', code: 'arr.sort()', run: (a) => a.sort(), note: '⚠️ Default sort compares as TEXT: 10 comes before 9. Try [10, 9, 1, 100].' },
  { g: 'Change it', n: 'sort(fn)', code: 'arr.sort((a, b) => a - b)', run: (a) => a.sort((x, y) => x - y), note: 'Numeric sort. The callback returns negative / zero / positive.' },
  { g: 'Change it', n: 'fill', code: 'arr.fill(0)', run: (a) => a.fill(0), note: 'Overwrites every slot.' },
  { g: 'Copy it', n: 'slice', code: 'arr.slice(1, 3)', run: (a) => a.slice(1, 3), note: 'Copy of items from index 1 up to (not including) 3. Original untouched.' },
  { g: 'Copy it', n: 'concat', code: 'arr.concat([7, 8])', run: (a) => a.concat([7, 8]), note: 'New array: this one followed by the extras.' },
  { g: 'Copy it', n: 'map', code: 'arr.map((x) => x * 2)', run: (a) => a.map((x) => x * 2), note: 'One output per input. Same length, new values.' },
  { g: 'Copy it', n: 'filter', code: 'arr.filter((x) => x > 2)', run: (a) => a.filter((x) => x > 2), note: 'Keeps only items where the callback returns truthy.' },
  { g: 'Copy it', n: 'flatMap', code: 'arr.flatMap((x) => [x, x * 10])', run: (a) => a.flatMap((x) => [x, x * 10]), note: 'map then flatten one level. Handy for "one in, many out".' },
  { g: 'Copy it', n: 'toSorted', code: 'arr.toSorted((a, b) => a - b)', run: (a) => a.toSorted((x, y) => x - y), note: 'ES2023: a sort that returns a copy. Original untouched.' },
  { g: 'Copy it', n: 'toReversed', code: 'arr.toReversed()', run: (a) => a.toReversed(), note: 'ES2023: reverse without mutating.' },
  { g: 'Copy it', n: 'with', code: 'arr.with(1, 99)', run: (a) => a.with(1, 99), note: 'ES2023: copy with one index replaced.' },
  { g: 'Search', n: 'find', code: 'arr.find((x) => x > 3)', run: (a) => a.find((x) => x > 3), note: 'First matching item, or undefined.' },
  { g: 'Search', n: 'findIndex', code: 'arr.findIndex((x) => x > 3)', run: (a) => a.findIndex((x) => x > 3), note: 'Index of the first match, or -1.' },
  { g: 'Search', n: 'findLast', code: 'arr.findLast((x) => x > 3)', run: (a) => a.findLast((x) => x > 3), note: 'ES2023: search from the end.' },
  { g: 'Search', n: 'includes', code: 'arr.includes(4)', run: (a) => a.includes(4), note: 'true/false. Unlike indexOf it can find NaN.' },
  { g: 'Search', n: 'indexOf', code: 'arr.indexOf(1)', run: (a) => a.indexOf(1), note: 'First index of an exact (===) match, or -1.' },
  { g: 'Search', n: 'at', code: 'arr.at(-1)', run: (a) => a.at(-1), note: 'ES2022: negative indexes count from the end. at(-1) = last.' },
  { g: 'Test', n: 'some', code: 'arr.some((x) => x > 4)', run: (a) => a.some((x) => x > 4), note: 'true if AT LEAST ONE passes. Stops early.' },
  { g: 'Test', n: 'every', code: 'arr.every((x) => x > 0)', run: (a) => a.every((x) => x > 0), note: 'true only if ALL pass. Stops at the first failure. (true for an empty array!)' },
  { g: 'Reduce to one', n: 'reduce', code: 'arr.reduce((sum, x) => sum + x, 0)', run: (a) => a.reduce((s, x) => s + x, 0), note: 'Folds the array into ONE value, carrying an accumulator.' },
  { g: 'Reduce to one', n: 'join', code: 'arr.join(" - ")', run: (a) => a.join(' - '), note: 'Glue items into a string.' },
  { g: 'Reduce to one', n: 'forEach', code: 'arr.forEach((x) => console.log(x))', run: (a) => { a.forEach(() => {}); }, note: 'Just loops. Always returns undefined: you cannot chain on it or await it.' },
];

function parseList(text) {
  const parts = text.split(',').map((s) => s.trim()).filter((s) => s !== '');
  return parts.map((p) => (p !== '' && !Number.isNaN(Number(p)) ? Number(p) : p));
}

export function ArrayLab() {
  const [text, setText] = useState('3, 1, 4, 1, 5');
  const [m, setM] = useState('map');
  const arr = useMemo(() => parseList(text), [text]);
  const method = AM.find((x) => x.n === m);
  const result = useMemo(() => {
    const copy = arr.slice();
    let ret; let err = null;
    try { ret = method.run(copy); } catch (e) { err = e; }
    const mutated = JSON.stringify(copy) !== JSON.stringify(arr);
    return { ret, err, copy, mutated };
  }, [arr, method]);
  const groups = [...new Set(AM.map((x) => x.g))];
  const retIsArr = Array.isArray(result.ret);
  return (
    <div className="jl">
      <label className="jl-field"><span>arr =</span>
        <input value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} aria-label="Array items, comma separated" />
        <small>comma-separated: edit it!</small>
      </label>
      <div className="jl-groups">
        {groups.map((g) => (
          <div key={g}><small>{g}</small>
            <div className="jl-pills">{AM.filter((x) => x.g === g).map((x) => <button key={x.n} className={m === x.n ? 'on' : ''} onClick={() => setM(x.n)}>{x.n}</button>)}</div>
          </div>
        ))}
      </div>
      <pre className="jl-code"><code>{`const arr = [${arr.map(show).join(', ')}];\n${method.code}`}</code></pre>
      <div className="jl-io">
        <div><h5>arr BEFORE</h5><Chips items={arr} label="before" /></div>
        <div className="jl-arrow">➜</div>
        <div><h5>RETURNED VALUE</h5>
          {result.err ? <span className="jl-err">{result.err.name}: {result.err.message}</span>
            : retIsArr ? <Chips items={result.ret} tones={result.ret.map(() => 'ok')} label="returned" />
              : <span className="jl-scalar">{show(result.ret)}</span>}
        </div>
      </div>
      <div className={`jl-mut ${result.mutated ? 'bad' : 'ok'}`}>
        {result.mutated
          ? <>⚠️ <b>Mutates</b> the original. arr AFTER: <code>{show(result.copy)}</code></>
          : <>✅ <b>Does not mutate</b> the original. arr is still <code>{show(arr)}</code></>}
      </div>
      <p className="pb-note">{method.note}</p>
    </div>
  );
}

/* ========================================================== STRING LAB */
const SM = [
  { n: 'length', code: () => 's.length', run: (s) => s.length, note: 'A property, not a method (no parentheses). Counts UTF-16 code units, so some emoji count as 2.' },
  { n: 'toUpperCase', code: () => 's.toUpperCase()', run: (s) => s.toUpperCase(), note: 'Returns a NEW string. Strings are immutable: they can never be changed in place.' },
  { n: 'toLowerCase', code: () => 's.toLowerCase()', run: (s) => s.toLowerCase(), note: 'Great for case-insensitive comparison (or use localeCompare / Intl.Collator).' },
  { n: 'trim', code: () => 's.trim()', run: (s) => s.trim(), note: 'Removes whitespace at both ends. Also trimStart() / trimEnd().' },
  { n: 'slice', args: [{ l: 'start', d: '0' }, { l: 'end', d: '5' }], code: (a) => `s.slice(${a[0]}, ${a[1]})`, run: (s, a, b) => s.slice(a, b), hl: (s, a, b) => rng(s, a, b, true), note: 'From start up to (not including) end. Negative numbers count from the end.' },
  { n: 'substring', args: [{ l: 'start', d: '7' }, { l: 'end', d: '17' }], code: (a) => `s.substring(${a[0]}, ${a[1]})`, run: (s, a, b) => s.substring(a, b), hl: (s, a, b) => rng(s, a, b, false), note: 'Like slice, but negatives become 0 and swapped arguments are fixed. Prefer slice.' },
  { n: 'at', args: [{ l: 'index', d: '-1' }], code: (a) => `s.at(${a[0]})`, run: (s, i) => s.at(i), hl: (s, i) => { const k = i < 0 ? s.length + i : i; return k >= 0 && k < s.length ? [k, k + 1] : null; }, note: 'ES2022: supports negative indexes. s.at(-1) is the last character.' },
  { n: 'charAt', args: [{ l: 'index', d: '1' }], code: (a) => `s.charAt(${a[0]})`, run: (s, i) => s.charAt(i), hl: (s, i) => (i >= 0 && i < s.length ? [i, i + 1] : null), note: 'Character at an index ("" if out of range). s[i] gives undefined instead.' },
  { n: 'indexOf', args: [{ l: 'search', d: 'a', t: 's' }], code: (a) => `s.indexOf(${show(a[0])})`, run: (s, q) => s.indexOf(q), hl: (s, q) => { const k = s.indexOf(q); return k >= 0 && q ? [k, k + q.length] : null; }, note: 'Index of the first match, or -1.' },
  { n: 'includes', args: [{ l: 'search', d: 'Java', t: 's' }], code: (a) => `s.includes(${show(a[0])})`, run: (s, q) => s.includes(q), note: 'true / false: case-sensitive.' },
  { n: 'startsWith', args: [{ l: 'prefix', d: 'Hell', t: 's' }], code: (a) => `s.startsWith(${show(a[0])})`, run: (s, q) => s.startsWith(q), note: 'Does the string begin with this?' },
  { n: 'endsWith', args: [{ l: 'suffix', d: 'ld', t: 's' }], code: (a) => `s.endsWith(${show(a[0])})`, run: (s, q) => s.endsWith(q), note: 'Does the string end with this?' },
  { n: 'replace', args: [{ l: 'find', d: 'o', t: 's' }, { l: 'with', d: '0', t: 's' }], code: (a) => `s.replace(${show(a[0])}, ${show(a[1])})`, run: (s, f, w) => s.replace(f, w), note: 'With a string pattern only the FIRST match is replaced.' },
  { n: 'replaceAll', args: [{ l: 'find', d: 'o', t: 's' }, { l: 'with', d: '0', t: 's' }], code: (a) => `s.replaceAll(${show(a[0])}, ${show(a[1])})`, run: (s, f, w) => s.replaceAll(f, w), note: 'ES2021: replaces EVERY match.' },
  { n: 'split', args: [{ l: 'separator', d: ' ', t: 's' }], code: (a) => `s.split(${show(a[0])})`, run: (s, sep) => s.split(sep), note: 'String → array. split("") gives characters; split(",") is CSV-ish.' },
  { n: 'repeat', args: [{ l: 'times', d: '2' }], code: (a) => `s.repeat(${a[0]})`, run: (s, n) => s.repeat(n), note: 'Repeats the string n times.' },
  { n: 'padStart', args: [{ l: 'length', d: '26' }, { l: 'fill', d: '*', t: 's' }], code: (a) => `s.padStart(${a[0]}, ${show(a[1])})`, run: (s, n, f) => s.padStart(n, f), note: 'Pads the front until the length is reached. Great for "007" style numbers.' },
  { n: 'padEnd', args: [{ l: 'length', d: '26' }, { l: 'fill', d: '.', t: 's' }], code: (a) => `s.padEnd(${a[0]}, ${show(a[1])})`, run: (s, n, f) => s.padEnd(n, f), note: 'Pads the end.' },
  { n: 'match (regex)', args: [{ l: 'regex', d: '[A-Z]', t: 's' }], code: (a) => `s.match(/${a[0]}/g)`, run: (s, r) => { try { return s.match(new RegExp(r, 'g')); } catch { return 'invalid regex'; } }, note: 'With the g flag: array of all matches, or null if none.' },
  { n: 'charCodeAt', args: [{ l: 'index', d: '0' }], code: (a) => `s.charCodeAt(${a[0]})`, run: (s, i) => s.charCodeAt(i), hl: (s, i) => (i >= 0 && i < s.length ? [i, i + 1] : null), note: 'The UTF-16 number of a character (NaN if out of range).' },
  { n: 'localeCompare', args: [{ l: 'other', d: 'Zebra', t: 's' }], code: (a) => `s.localeCompare(${show(a[0])})`, run: (s, o) => Math.sign(s.localeCompare(o)), note: 'Negative / 0 / positive (shown as -1, 0, 1). The right way to sort human text.' },
];
function rng(s, a, b, neg) {
  const len = s.length;
  let x = Number(a); let y = b === '' || b === undefined ? len : Number(b);
  if (neg) { if (x < 0) x = Math.max(0, len + x); if (y < 0) y = Math.max(0, len + y); x = Math.min(x, len); y = Math.min(y, len); } else { x = Math.min(Math.max(0, x || 0), len); y = Math.min(Math.max(0, y || 0), len); if (x > y) [x, y] = [y, x]; }
  return x < y ? [x, y] : null;
}

export function StringLab() {
  const [s, setS] = useState('Hello, JavaScript World');
  const [m, setM] = useState('slice');
  const method = SM.find((x) => x.n === m);
  const [vals, setVals] = useState({});
  const argDefs = method.args || [];
  const argv = argDefs.map((d, i) => vals[`${m}${i}`] ?? d.d);
  const parsed = argDefs.map((d, i) => (d.t === 's' ? argv[i] : argv[i] === '' ? undefined : Number(argv[i])));
  let out; let err = null;
  try { out = method.run(s, ...parsed); } catch (e) { err = e; }
  const range = method.hl && !err ? method.hl(s, ...parsed) : null;
  const chars = [...s].slice(0, 48);
  return (
    <div className="jl">
      <label className="jl-field"><span>s =</span><input value={s} onChange={(e) => setS(e.target.value)} spellCheck={false} aria-label="The string" /><small>type anything</small></label>
      <div className="jl-cells" aria-label="Characters with indexes">
        {chars.map((c, i) => <span key={i} className={range && i >= range[0] && i < range[1] ? 'hit' : ''}><b>{c === ' ' ? '␣' : c}</b><i>{i}</i></span>)}
      </div>
      <div className="jl-pills">{SM.map((x) => <button key={x.n} className={m === x.n ? 'on' : ''} onClick={() => setM(x.n)}>{x.n}</button>)}</div>
      {argDefs.length > 0 && (
        <div className="jl-args">
          {argDefs.map((d, i) => (
            <label key={i}><span>{d.l}</span><input value={argv[i]} onChange={(e) => setVals((v) => ({ ...v, [`${m}${i}`]: e.target.value }))} spellCheck={false} /></label>
          ))}
        </div>
      )}
      <pre className="jl-code"><code>{`const s = ${show(s)};\n${method.code(argv)}`}</code></pre>
      <div className="jl-result">
        <span>returns</span>
        <AnimatePresence mode="wait" initial={false}>
          <motion.b key={show(out) + (err ? 'e' : '')} className={err ? 'jl-err' : ''} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{err ? `${err.name}: ${err.message}` : show(out)}</motion.b>
        </AnimatePresence>
      </div>
      <p className="pb-note">{method.note}</p>
    </div>
  );
}

/* ==================================================== PIPELINE (HOF) LAB */
const MAPS = {
  double: { l: 'x * 2', f: (x) => x * 2 },
  square: { l: 'x ** 2', f: (x) => x ** 2 },
  plus: { l: 'x + 10', f: (x) => x + 10 },
};
export function PipelineLab() {
  const [mk, setMk] = useState('double');
  const [min, setMin] = useState(6);
  const src = [1, 2, 3, 4, 5, 6];
  const mapped = src.map(MAPS[mk].f);
  const kept = mapped.map((x) => x >= min);
  const filtered = mapped.filter((x) => x >= min);
  const total = filtered.reduce((s, x) => s + x, 0);
  return (
    <div className="pb-demo">
      <div className="pb-demo-grid">
        <div className="pb-stage jl-pipe">
          <div><h5>1 · source</h5><Chips items={src} label="source" /></div>
          <div className="jl-stage"><code>.map((x) =&gt; {MAPS[mk].l})</code></div>
          <div><h5>2 · mapped: same length, new values</h5><Chips items={mapped} tones={mapped.map(() => 'key')} label="mapped" /></div>
          <div className="jl-stage"><code>.filter((x) =&gt; x &gt;= {min})</code></div>
          <div><h5>3 · filtered: some dropped</h5>
            <div className="jl-chips">{mapped.map((x, i) => <span key={i} className={`jl-chip ${kept[i] ? 'ok' : 'gone'}`}>{x}</span>)}</div>
          </div>
          <div className="jl-stage"><code>.reduce((sum, x) =&gt; sum + x, 0)</code></div>
          <div><h5>4 · reduced to ONE value</h5><motion.div key={total} className="jl-scalar" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>{total}</motion.div></div>
        </div>
        <div className="pb-controls">
          <Seg label="map callback" value={mk} onChange={setMk} options={Object.entries(MAPS).map(([v, o]) => ({ v, l: o.l }))} />
          <Slider label="filter keeps x ≥" value={min} onChange={setMin} min={0} max={40} />
          <p className="pb-hintline">Three <b>higher-order functions</b> in a row. Each takes a small callback and returns a <b>new</b> array; the source never changes.</p>
        </div>
      </div>
    </div>
  );
}

/* ========================================================== DEBOUNCE LAB */
export function DebounceLab() {
  const [ev, setEv] = useState([]);
  const [deb, setDeb] = useState([]);
  const [thr, setThr] = useState([]);
  const [wait, setWait] = useState(600);
  const t0 = useRef(performance.now());
  const dTimer = useRef(null);
  const lastThr = useRef(-1e9);
  const [auto, setAuto] = useState(false);
  const now = () => Math.round(performance.now() - t0.current);
  const fire = () => {
    const t = now();
    setEv((e) => [...e, t].slice(-30));
    clearTimeout(dTimer.current);
    dTimer.current = setTimeout(() => setDeb((d) => [...d, now()].slice(-30)), wait);
    if (t - lastThr.current >= wait) { lastThr.current = t; setThr((d) => [...d, t].slice(-30)); }
  };
  useEffect(() => () => clearTimeout(dTimer.current), []);
  useEffect(() => {
    if (!auto) return undefined;
    let stop = false; let n = 0;
    const tick = () => { if (stop) return; fire(); n += 1; if (n < 14) setTimeout(tick, 110); else setAuto(false); };
    tick();
    return () => { stop = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto]);
  const reset = () => { clearTimeout(dTimer.current); setEv([]); setDeb([]); setThr([]); t0.current = performance.now(); lastThr.current = -1e9; };
  const span = Math.max(3000, ...ev, ...deb, ...thr);
  const Row = ({ title, list, tone }) => (
    <div className="jl-tl"><h5>{title} <b>{list.length}×</b></h5>
      <div className="jl-track">{list.map((t, i) => <i key={i} className={tone} style={{ left: `${(t / span) * 100}%` }} />)}</div></div>
  );
  return (
    <div className="pb-demo">
      <div className="pb-demo-grid">
        <div className="pb-stage">
          <Row title="Raw events (every keystroke / scroll)" list={ev} tone="warn" />
          <Row title="debounce(fn, wait): runs once things go quiet" list={deb} tone="ok" />
          <Row title="throttle(fn, wait): at most once per wait" list={thr} tone="key" />
          <div className="jl-btnrow">
            <Btn tone="go" onClick={fire}>⌨️ Fire one event</Btn>
            <Btn onClick={() => setAuto(true)} disabled={auto}>⚡ Burst of 14 fast events</Btn>
            <Btn onClick={reset} small>Reset</Btn>
          </div>
        </div>
        <div className="pb-controls">
          <Slider label="wait" value={wait} onChange={setWait} min={200} max={1500} step={100} fmt={(v) => `${v} ms`} />
          <p className="pb-hintline"><b>Debounce</b> waits for silence (search-as-you-type). <b>Throttle</b> lets one call through per window (scroll, resize). Both are <b>higher-order functions</b>: they take a function and return a wrapped one.</p>
        </div>
      </div>
    </div>
  );
}

/* ====================================================== PROMISE COMBINATORS */
const TASKS = ['A', 'B', 'C'];
export function CombinatorLab() {
  const [fn, setFn] = useState('all');
  const [d, setD] = useState([300, 600, 900]);
  const [fail, setFail] = useState([false, false, false]);
  const [run, setRun] = useState(0);
  const [done, setDone] = useState(true);
  const MAX = 1000;
  const items = TASKS.map((n, i) => ({ n, t: d[i], bad: fail[i] }));
  const first = (arr) => arr.reduce((a, b) => (b.t < a.t ? b : a));
  const res = useMemo(() => {
    const ok = items.filter((x) => !x.bad); const bad = items.filter((x) => x.bad);
    const val = (x) => `"${x.n}"`;
    if (fn === 'all') return bad.length ? { at: first(bad).t, ok: false, text: `rejects with the FIRST error: "${first(bad).n} failed"`, win: [first(bad).n] } : { at: Math.max(...d), ok: true, text: `resolves with [${items.map(val).join(', ')}] (in input order)`, win: TASKS };
    if (fn === 'allSettled') return { at: Math.max(...d), ok: true, text: `never rejects. Resolves with [${items.map((x) => `{${x.bad ? 'rejected' : 'fulfilled'}: ${x.n}}`).join(', ')}]`, win: TASKS };
    if (fn === 'race') { const w = first(items); return { at: w.t, ok: !w.bad, text: w.bad ? `rejects: the fastest ("${w.n}") failed, and that decides it` : `resolves with ${val(w)}: the fastest to SETTLE wins`, win: [w.n] }; }
    if (ok.length) { const w = first(ok); return { at: w.t, ok: true, text: `resolves with ${val(w)}: the first to SUCCEED (failures are ignored)`, win: [w.n] }; }
    return { at: Math.max(...d), ok: false, text: 'rejects with AggregateError: every promise failed', win: TASKS };
  }, [fn, d, fail]); // eslint-disable-line react-hooks/exhaustive-deps
  const play = () => { setDone(false); setRun((r) => r + 1); };
  return (
    <div className="pb-demo">
      <div className="pb-demo-grid">
        <div className="pb-stage">
          <pre className="jl-code"><code>{`const result = await Promise.${fn}([taskA(), taskB(), taskC()]);`}</code></pre>
          <div className="jl-lanes">
            {items.map((x) => (
              <div key={x.n} className="jl-lane"><span>task {x.n}</span>
                <div className="jl-lane-bar"><i className={x.bad ? 'bad' : 'ok'} style={{ width: `${(x.t / MAX) * 100}%` }}>{x.bad ? `✗ fails @${x.t}ms` : `✓ done @${x.t}ms`}</i></div>
              </div>
            ))}
            <div className="jl-sweep"><motion.u key={run} initial={{ left: '0%' }} animate={{ left: done ? `${(res.at / MAX) * 100}%` : `${(res.at / MAX) * 100}%` }} transition={{ duration: run ? res.at / 500 : 0, ease: 'linear' }} onAnimationComplete={() => setDone(true)} /></div>
          </div>
          <div className={`jl-res ${res.ok ? 'ok' : 'bad'}`}>{done ? <><b>{res.ok ? '✅' : '❌'} @ {res.at} ms</b> · Promise.{fn} {res.text}</> : <i>running…</i>}</div>
          <div className="jl-btnrow"><Btn tone="go" onClick={play}>▶ Run it</Btn></div>
        </div>
        <div className="pb-controls">
          <Seg label="Combinator" value={fn} onChange={(v) => { setFn(v); setDone(true); }} options={['all', 'allSettled', 'race', 'any'].map((v) => ({ v, l: v }))} />
          {TASKS.map((n, i) => (
            <div key={n}>
              <Slider label={`task ${n} time`} value={d[i]} min={100} max={1000} step={100} fmt={(v) => `${v} ms`} onChange={(v) => setD((a) => a.map((x, k) => (k === i ? v : x)))} />
              <Check label={`task ${n} fails`} checked={fail[i]} onChange={(v) => setFail((a) => a.map((x, k) => (k === i ? v : x)))} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================== LOOP LAB */
export function LoopLab() {
  const [mode, setMode] = useState('var');
  const code = {
    var: `for (var i = 0; i < 3; i++) {\n  setTimeout(() => console.log(i), 0);\n}`,
    let: `for (let i = 0; i < 3; i++) {\n  setTimeout(() => console.log(i), 0);\n}`,
    iife: `for (var i = 0; i < 3; i++) {\n  ((j) => {\n    setTimeout(() => console.log(j), 0);\n  })(i);\n}`,
  }[mode];
  const boxes = mode === 'var' ? [{ n: 'i', v: 3 }] : [{ n: 'i (copy 1)', v: 0 }, { n: 'i (copy 2)', v: 1 }, { n: 'i (copy 3)', v: 2 }];
  const out = mode === 'var' ? [3, 3, 3] : [0, 1, 2];
  return (
    <div className="pb-demo">
      <div className="pb-demo-grid">
        <div className="pb-stage">
          <pre className="jl-code"><code>{code}</code></pre>
          <div><h5>Variables that exist when the timers fire</h5>
            <div className="jl-chips">{boxes.map((b) => <motion.span key={mode + b.n} className="jl-chip key" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>{b.n} = <b>{b.v}</b></motion.span>)}</div></div>
          <div><h5>Console output</h5>
            <div className="jl-chips">{out.map((v, i) => <motion.span key={mode + i} className={`jl-chip ${mode === 'var' ? 'bad' : 'ok'}`} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.12 }}>{v}</motion.span>)}</div></div>
        </div>
        <div className="pb-controls">
          <Seg label="Loop style" value={mode} onChange={setMode} options={[{ v: 'var', l: 'var' }, { v: 'let', l: 'let' }, { v: 'iife', l: 'var + IIFE' }]} />
          <p className="pb-hintline">{mode === 'var' ? <><b>var is function-scoped</b>: one shared <code>i</code>. By the time the timers run the loop has finished and i is 3.</> : mode === 'let' ? <><b>let is block-scoped</b>: each iteration gets its OWN fresh <code>i</code>, and each callback closes over its own copy.</> : <>The old fix: an IIFE creates a new function scope per iteration so <code>j</code> captures the value. <code>let</code> made this trick unnecessary.</>}</p>
        </div>
      </div>
    </div>
  );
}

/* ========================================================== COERCION LAB */
const VALS = [
  { l: '0', v: 0 }, { l: '1', v: 1 }, { l: '"0"', v: '0' }, { l: '"1"', v: '1' }, { l: '""', v: '' }, { l: '"a"', v: 'a' },
  { l: 'true', v: true }, { l: 'false', v: false }, { l: 'null', v: null }, { l: 'undefined', v: undefined }, { l: 'NaN', v: NaN },
  { l: '[]', v: [] }, { l: '[0]', v: [0] }, { l: '{}', v: {} },
];
export function CoercionLab() {
  const [a, setA] = useState('0');
  const [b, setB] = useState('""');
  const A = VALS.find((x) => x.l === a).v; const B = VALS.find((x) => x.l === b).v;
  // eslint-disable-next-line eqeqeq
  const rows = [['a == b', A == B], ['a === b', A === B], ['Object.is(a, b)', Object.is(A, B)], ['a + b', A + B], ['Boolean(a)', Boolean(A)], ['Boolean(b)', Boolean(B)]];
  const Pick = ({ label, value, set }) => (
    <div className="jl-pickcol"><h5>{label}</h5><div className="jl-pills">{VALS.map((x) => <button key={x.l} className={value === x.l ? 'on' : ''} onClick={() => set(x.l)}>{x.l}</button>)}</div></div>
  );
  return (
    <div className="pb-demo">
      <div className="jl-two"><Pick label="a =" value={a} set={setA} /><Pick label="b =" value={b} set={setB} /></div>
      <div className="jl-table">
        {rows.map(([k, v]) => (
          <div key={k} className={typeof v === 'boolean' ? (v ? 'yes' : 'no') : ''}><code>{k}</code><b>{show(v)}</b></div>
        ))}
      </div>
      <p className="pb-note">Try a = <code>0</code>, b = <code>""</code> (== says true!), then <code>null</code> vs <code>undefined</code>, then <code>NaN</code> vs <code>NaN</code> (only Object.is says true) and <code>[]</code> + <code>{'{}'}</code>. This is why teams standardise on <code>===</code>.</p>
    </div>
  );
}

/* ===================================================== EVENT BUBBLING LAB */
const LAYERS = ['outer', 'middle', 'inner'];
export function BubbleLab() {
  const [capOuter, setCapOuter] = useState(false);
  const [stopMid, setStopMid] = useState(false);
  const [seq, setSeq] = useState([]);
  const [at, setAt] = useState(-1);
  const timer = useRef(null);
  const click = (e) => {
    e.stopPropagation();
    // Outer has ONE click listener: capture phase if ticked, otherwise bubble phase.
    const s = [];
    if (capOuter) s.push({ id: 'outer', ph: 'capture' });
    s.push({ id: 'inner', ph: 'target' });
    s.push({ id: 'middle', ph: 'bubble' });
    if (!capOuter && !stopMid) s.push({ id: 'outer', ph: 'bubble' });
    setSeq(s); setAt(-1);
    clearInterval(timer.current);
    let k = -1;
    timer.current = setInterval(() => { k += 1; setAt(k); if (k >= s.length - 1) clearInterval(timer.current); }, 650);
  };
  useEffect(() => () => clearInterval(timer.current), []);
  const live = at >= 0 ? seq[at] : null;
  return (
    <div className="pb-demo">
      <div className="pb-demo-grid">
        <div className="pb-stage">
          <div className={`jl-box outer ${live?.id === 'outer' ? 'on' : ''}`}><span>outer &lt;div&gt;</span>
            <div className={`jl-box middle ${live?.id === 'middle' ? 'on' : ''}`}><span>middle &lt;div&gt;</span>
              <button className={`jl-box inner ${live?.id === 'inner' ? 'on' : ''}`} onClick={click}>👆 click the inner button</button>
            </div>
          </div>
          <ol className="jl-seq">{seq.map((s, i) => <li key={i} className={i <= at ? `on ${s.ph}` : ''}><b>{s.id}</b> handler runs <em>({s.ph})</em></li>)}{!seq.length && <li>Click the button to see which handlers run, and in what order.</li>}</ol>
        </div>
        <div className="pb-controls">
          <Check label="Outer listens in the capture phase" hint="addEventListener('click', fn, true)" checked={capOuter} onChange={setCapOuter} />
          <Check label="Middle calls stopPropagation()" hint="the event never reaches outer" checked={stopMid} onChange={setStopMid} />
          <p className="pb-hintline">A click travels <b>down</b> from window to the target (<b>capture</b>), fires on the target, then <b>bubbles up</b>. Most listeners use the bubble phase, which is what makes event delegation possible.</p>
        </div>
      </div>
    </div>
  );
}

/* ================================================== OPTIONAL CHAIN / ?? LAB */
export function ChainLab() {
  const [u, setU] = useState('none');
  const [c, setC] = useState('0');
  const users = { full: { name: 'Asha', address: { street: '1 Main St' } }, none: { name: 'Ben' }, nul: null };
  const user = users[u];
  let plain; try { plain = user.address.street; } catch (e) { plain = `${e.name}: ${e.message}`; }
  const safe = user?.address?.street;
  const vals = { 0: 0, '""': '', null: null, undef: undefined, five: 5 };
  const count = vals[c];
  return (
    <div className="pb-demo">
      <div className="jl-two">
        <div className="jl-card"><h4>Optional chaining <code>?.</code></h4>
          <Seg label="user is…" value={u} onChange={setU} options={[{ v: 'full', l: 'has address' }, { v: 'none', l: 'no address' }, { v: 'nul', l: 'null' }]} />
          <div className="jl-table"><div className={typeof plain === 'string' && plain.includes('Error') ? 'no' : 'yes'}><code>user.address.street</code><b>{show(plain)}</b></div><div className="yes"><code>user?.address?.street</code><b>{show(safe)}</b></div></div>
        </div>
        <div className="jl-card"><h4>Nullish coalescing <code>??</code></h4>
          <Seg label="count is…" value={c} onChange={setC} options={[{ v: '0', l: '0' }, { v: '""', l: '""' }, { v: 'null', l: 'null' }, { v: 'undef', l: 'undefined' }, { v: 'five', l: '5' }]} />
          <div className="jl-table"><div className={count === 0 || count === '' ? 'no' : 'yes'}><code>count || 10</code><b>{show(count || 10)}</b></div><div className="yes"><code>count ?? 10</code><b>{show(count ?? 10)}</b></div></div>
          <p className="pb-hintline"><code>||</code> replaces ANY falsy value (0 and "" too). <code>??</code> replaces only <b>null / undefined</b>.</p>
        </div>
      </div>
    </div>
  );
}

/* ============================================================ DESTRUCTURE LAB */
const DS = [
  { id: 'obj', t: 'Object', code: "const { name, age: years, city = 'Unknown', ...rest } = user;", src: "const user = { name: 'Asha', age: 30, role: 'dev', team: 'web' };",
    run: () => { const user = { name: 'Asha', age: 30, role: 'dev', team: 'web' }; const { name, age: years, city = 'Unknown', ...rest } = user; return [['name', 'user.name', name], ['years', 'user.age (renamed)', years], ['city', 'missing → default', city], ['rest', 'everything left over', rest]]; }, note: 'Match by property NAME, not position. `age: years` renames, `= x` supplies a default, `...rest` collects the leftovers.' },
  { id: 'arr', t: 'Array', code: 'const [first, , third = 0, ...others] = list;', src: 'const list = [10, 20, undefined, 40, 50];',
    run: () => { const list = [10, 20, undefined, 40, 50]; const [first, , third = 0, ...others] = list; return [['first', 'list[0]', first], ['(skipped)', 'list[1] ignored by the empty slot', '—'], ['third', 'list[2] is undefined → default', third], ['others', 'list[3…] collected', others]]; }, note: 'Match by POSITION. Commas skip items. Defaults apply only for `undefined`.' },
  { id: 'nest', t: 'Nested', code: 'const { user: { name, tags: [firstTag] } } = response;', src: "const response = { user: { name: 'Ben', tags: ['admin', 'dev'] } };",
    run: () => { const response = { user: { name: 'Ben', tags: ['admin', 'dev'] } }; const { user: { name, tags: [firstTag] } } = response; return [['name', 'response.user.name', name], ['firstTag', 'response.user.tags[0]', firstTag]]; }, note: 'Patterns can nest. Note `user` and `tags` themselves do NOT become variables, only the leaves do.' },
  { id: 'swap', t: 'Swap', code: '[a, b] = [b, a];', src: 'let a = 1, b = 2;',
    run: () => { let a = 1; let b = 2; [a, b] = [b, a]; return [['a', 'was b', a], ['b', 'was a', b]]; }, note: 'The right side builds a temporary array first, then it is unpacked: no temp variable needed.' },
  { id: 'fn', t: 'Parameters', code: "function connect({ host = 'localhost', port = 80 } = {}) { … }\nconnect({ port: 8080 });", src: '// named options with defaults',
    run: () => { function connect({ host = 'localhost', port = 80 } = {}) { return { host, port }; } const r = connect({ port: 8080 }); return [['host', 'not passed → default', r.host], ['port', 'passed', r.port]]; }, note: 'Destructuring in the parameter list gives you "named arguments". The `= {}` makes connect() with no argument work.' },
];
export function DestructureLab() {
  const [id, setId] = useState('obj');
  const d = DS.find((x) => x.id === id);
  const rows = d.run();
  return (
    <div className="pb-demo">
      <div className="jl-pills">{DS.map((x) => <button key={x.id} className={id === x.id ? 'on' : ''} onClick={() => setId(x.id)}>{x.t}</button>)}</div>
      <pre className="jl-code"><code>{`${d.src}\n${d.code}`}</code></pre>
      <div className="jl-map">
        <AnimatePresence mode="popLayout" initial={false}>
          {rows.map(([v, from, val]) => (
            <motion.div layout key={id + v} className="jl-maprow" initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
              <code className="v">{v}</code><span className="from">← {from}</span><b>{show(val)}</b>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <p className="pb-note">{d.note}</p>
    </div>
  );
}
