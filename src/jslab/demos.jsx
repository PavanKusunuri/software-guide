import { useEffect, useMemo, useRef, useState } from 'react';
import { Demo, Seg, Check, Btn, Stat, Slider } from '../playbook/ui.jsx';
import '../reactdive/rd.css';
import './jslab.css';

/* Every demo here runs the real JavaScript behind the lesson, in your browser. */

/* ───────────────────────── 1 · this ───────────────────────── */
function strictObject() {
  'use strict';
  return {
    name: 'Asha',
    regular() { return this === undefined ? 'undefined' : this.name; },
    arrow: () => (typeof this === 'undefined' ? 'undefined' : 'outer this: ' + typeof this),
  };
}
function Ctor() { this.name = 'the new object'; }
const THIS_CASES = [
  { code: 'user.regular()', note: 'Object to the left of the dot.', run: (u) => u.regular() },
  { code: 'const f = user.regular;\nf()', note: 'Extracted: nothing to the left of the dot.', run: (u) => { const f = u.regular; return f(); } },
  { code: 'f.call({ name: "Ravi" })', note: 'call chooses this and runs now.', run: (u) => u.regular.call({ name: 'Ravi' }) },
  { code: 'f.bind({ name: "Meera" })()', note: 'bind returns a function with this fixed.', run: (u) => u.regular.bind({ name: 'Meera' })() },
  { code: 'f.bind(A).call(B)', note: 'A bound function ignores a later call/bind.', run: (u) => u.regular.bind({ name: 'A (bound first)' }).call({ name: 'B' }) },
  { code: 'user.arrow()', note: 'Arrow: this comes from where it was written, not from user.', run: (u) => u.arrow() },
  { code: 'user.arrow.call({ name: "Ravi" })', note: 'call cannot change an arrow function\'s this.', run: (u) => u.arrow.call({ name: 'Ravi' }) },
  { code: 'new Ctor()', note: 'new: this is the fresh object being built.', run: () => new Ctor().name },
  { code: '[1].map(user.regular)[0]', note: 'Method passed as a callback loses its object.', run: (u) => [1].map(u.regular)[0] },
  { code: '[1].map(() => user.regular())[0]', note: 'Wrapped in an arrow: called as user.regular().', run: (u) => [1].map(() => u.regular())[0] },
];
export function ThisDemo() {
  const user = useMemo(() => strictObject(), []);
  const [i, setI] = useState(0);
  const c = THIS_CASES[i];
  const result = useMemo(() => { try { return String(c.run(user)); } catch (e) { return 'Error: ' + e.message; } }, [c, user]);
  return (
    <Demo
      stage={<>
        <pre className="jl-code">{'const user = { name: "Asha", regular() {…}, arrow: () => {…} };\n\n'}<b>{c.code}</b></pre>
        <div className="jl-result" aria-live="polite"><small>this.name / result</small><b>{result}</b></div>
        <p className="rd-note">{c.note}</p>
      </>}
      controls={<div className="jl-pick">{THIS_CASES.map((x, k) => <button key={x.code} className={k === i ? 'on' : ''} onClick={() => setI(k)}>{x.code.split('\n').pop()}</button>)}</div>}
    />
  );
}

/* ───────────────────────── 2 · closures in a loop ───────────────────────── */
function runLoop(kind, n) {
  return new Promise((resolve) => {
    const out = [];
    if (kind === 'var') { for (var i = 0; i < n; i++) setTimeout(() => out.push(i), 0); }
    if (kind === 'let') { for (let i = 0; i < n; i++) setTimeout(() => out.push(i), 0); }
    if (kind === 'iife') { for (var j = 0; j < n; j++) (function (k) { setTimeout(() => out.push(k), 0); })(j); }
    setTimeout(() => resolve(out), 30);
  });
}
const LOOPS = [
  { k: 'var', code: 'for (var i = 0; i < N; i++)\n  setTimeout(() => out.push(i), 0);', tone: 'bad' },
  { k: 'let', code: 'for (let i = 0; i < N; i++)\n  setTimeout(() => out.push(i), 0);', tone: 'ok' },
  { k: 'iife', code: 'for (var j = 0; j < N; j++)\n  (function (k) { setTimeout(() => out.push(k), 0); })(j);', tone: 'ok' },
];
export function ClosureLoopDemo() {
  const [n, setN] = useState(3);
  const [res, setRes] = useState({});
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true); setRes({});
    const all = await Promise.all(LOOPS.map((l) => runLoop(l.k, n)));
    setRes(Object.fromEntries(LOOPS.map((l, idx) => [l.k, all[idx]])));
    setBusy(false);
  };
  return (
    <Demo
      stage={<div className="jl-cases">{LOOPS.map((l) => (
        <div key={l.k} className={`jl-case ${res[l.k] ? l.tone : ''}`}>
          <pre className="jl-code">{l.code.replace('N', n)}</pre>
          <div className="jl-result"><small>callbacks pushed</small><b>{res[l.k] ? res[l.k].join(', ') : busy ? 'running…' : '—'}</b></div>
        </div>))}
      </div>}
      controls={<>
        <Slider label="Loop count N" value={n} onChange={setN} min={2} max={6} />
        <Btn tone="primary" onClick={run} disabled={busy}>Run all three versions</Btn>
      </>}
      note="These run real setTimeout callbacks, then print what each one saw."
    />
  );
}

/* ───────────────────────── 3 · equality ───────────────────────── */
const VALUES = [
  { l: '0', v: 0 }, { l: '-0', v: -0 }, { l: '""', v: '' }, { l: '"0"', v: '0' }, { l: 'false', v: false }, { l: 'true', v: true },
  { l: 'null', v: null }, { l: 'undefined', v: undefined }, { l: 'NaN', v: NaN }, { l: '[]', v: [] }, { l: '{}', v: {} }, { l: '"abc"', v: 'abc' }, { l: '1', v: 1 }, { l: '"1"', v: '1' }, { l: '[0]', v: [0] },
];
const yn = (b) => (b ? 'true' : 'false');
export function EqualityDemo() {
  const [a, setA] = useState(2); // "" ... index
  const [b, setB] = useState(0);
  const A = VALUES[a]; const B = VALUES[b];
  const loose = A.v == B.v;
  const strict = A.v === B.v;
  const is = Object.is(A.v, B.v);
  const Sel = ({ value, onChange, label }) => (
    <label className="jl-sel"><span>{label}</span><select value={value} onChange={(e) => onChange(Number(e.target.value))}>{VALUES.map((x, i) => <option key={x.l} value={i}>{x.l}</option>)}</select></label>
  );
  return (
    <Demo
      stage={<>
        <div className="jl-eq"><Sel label="A" value={a} onChange={setA} /><Sel label="B" value={b} onChange={setB} /></div>
        <div className="jl-three">
          <div className={`jl-result ${loose ? 'ok' : ''}`}><small>{A.l} == {B.l}</small><b>{yn(loose)}</b></div>
          <div className={`jl-result ${strict ? 'ok' : ''}`}><small>{A.l} === {B.l}</small><b>{yn(strict)}</b></div>
          <div className={`jl-result ${is ? 'ok' : ''}`}><small>Object.is({A.l}, {B.l})</small><b>{yn(is)}</b></div>
        </div>
        <b className="rd-sub">Truthiness: does if (value) run?</b>
        <div className="jl-truth">{VALUES.map((x) => <span key={x.l} className={x.v ? 'yes' : 'no'}>{x.l}<i>{x.v ? 'truthy' : 'falsy'}</i></span>)}</div>
      </>}
      note="All results are computed live with the real operators."
    />
  );
}

/* ───────────────────────── 4 · copying ───────────────────────── */
function makeSource(withFn) {
  const o = { name: 'Asha', address: { city: 'Pune' }, tags: ['js', 'react'], joined: new Date(2024, 0, 15), nickname: undefined };
  if (withFn) o.greet = () => 'hi';
  return o;
}
function show(o) {
  return JSON.stringify(o, function (k, v) {
    const raw = this[k];
    if (raw === undefined) return '«undefined»';
    if (raw instanceof Date) return `«Date ${raw.getFullYear()}-${String(raw.getMonth() + 1).padStart(2, '0')}»`;
    if (typeof raw === 'function') return '«function»';
    return v;
  }, 1);
}
function copyWith(method, src) {
  if (method === 'assign') return { copy: src };
  if (method === 'spread') return { copy: { ...src } };
  if (method === 'json') return { copy: JSON.parse(JSON.stringify(src)) };
  try { return { copy: structuredClone(src) }; } catch (e) { return { copy: null, err: `${e.name}: ${e.message}` }; }
}
export function CopyDemo() {
  const [method, setMethod] = useState('spread');
  const [withFn, setWithFn] = useState(false);
  const [gen, force] = useState(0);
  const world = useMemo(() => { const src = makeSource(withFn); return { src, ...copyWith(method, src) }; }, [method, withFn, gen]); // eslint-disable-line react-hooks/exhaustive-deps -- gen rebuilds a fresh pair on Reset
  const { src, copy, err } = world;
  const [, bump] = useState(0);
  const mutate = () => { if (copy) { copy.address.city = 'Goa'; copy.tags.push('node'); bump((v) => v + 1); } };
  const shared = copy && copy.address === src.address;
  return (
    <Demo
      stage={<>
        <div className="rd-two">
          <div className="rd-box"><div className="rd-box-head"><b>original</b></div><pre className="jl-code sm">{show(src)}</pre></div>
          <div className="rd-box"><div className="rd-box-head"><b>copy ({method})</b></div>{err ? <p className="rd-ok bad">{err}</p> : <pre className="jl-code sm">{show(copy)}</pre>}</div>
        </div>
        <div className="rd-actions"><Btn tone="primary" onClick={mutate} disabled={!copy}>Mutate the copy's nested value</Btn><Btn onClick={() => force((v) => v + 1)}>Reset</Btn></div>
      </>}
      controls={<>
        <Seg label="Copy method" value={method} onChange={setMethod} options={[{ v: 'assign', l: 'b = a' }, { v: 'spread', l: '{ ...a }' }, { v: 'json', l: 'JSON round-trip' }, { v: 'structured', l: 'structuredClone' }]} />
        <Check label="Add a function property (greet)" checked={withFn} onChange={setWithFn} />
      </>}
      stats={<><Stat label="original.address.city" value={src.address.city} tone={src.address.city === 'Pune' ? 'ok' : 'bad'} /><Stat label="Nested object shared?" value={copy ? (shared ? 'yes' : 'no') : '—'} tone={shared ? 'bad' : 'ok'} /></>}
    />
  );
}

/* ───────────────────────── 5 · promise combinators ───────────────────────── */
const TASKS = [{ n: 'A', ms: 300 }, { n: 'B', ms: 600 }, { n: 'C', ms: 900 }];
const COMBOS = ['all', 'allSettled', 'race', 'any'];
function startTask(t, ok) { return new Promise((res, rej) => setTimeout(() => (ok[t.n] ? res(`${t.n} ok`) : rej(new Error(`${t.n} failed`))), t.ms)); }
export function CombinatorDemo() {
  const [ok, setOk] = useState({ A: true, B: true, C: true });
  const [out, setOut] = useState({});
  const [busy, setBusy] = useState(false);
  const run = () => {
    setBusy(true); setOut({});
    const t0 = performance.now();
    const mk = () => TASKS.map((t) => startTask(t, ok));
    const finish = (k, text, good) => setOut((o) => ({ ...o, [k]: { text, good, at: Math.round(performance.now() - t0) } }));
    const jobs = [
      Promise.all(mk()).then((v) => finish('all', `[${v.join(', ')}]`, true), (e) => finish('all', `rejected: ${e.message}`, false)),
      Promise.allSettled(mk()).then((v) => finish('allSettled', v.map((r) => (r.status === 'fulfilled' ? '✓' : '✗')).join(' '), true)),
      Promise.race(mk()).then((v) => finish('race', v, true), (e) => finish('race', `rejected: ${e.message}`, false)),
      Promise.any(mk()).then((v) => finish('any', v, true), (e) => finish('any', `${e.constructor.name}: all failed`, false)),
    ];
    Promise.all(jobs).then(() => setBusy(false));
  };
  const flip = (n) => setOk((o) => ({ ...o, [n]: !o[n] }));
  return (
    <Demo
      stage={<>
        <div className="jl-tasks">{TASKS.map((t) => <button key={t.n} className={ok[t.n] ? 'ok' : 'bad'} onClick={() => flip(t.n)} disabled={busy}>Task {t.n}<small>{t.ms} ms</small><b>{ok[t.n] ? 'succeeds' : 'fails'}</b></button>)}</div>
        <div className="jl-combos">{COMBOS.map((c) => (
          <div key={c} className={`jl-combo ${out[c] ? (out[c].good ? 'ok' : 'bad') : ''}`}>
            <b>Promise.{c}</b>
            <span>{out[c] ? out[c].text : busy ? 'waiting…' : '—'}</span>
            <small>{out[c] ? `settled at ${out[c].at} ms` : ''}</small>
          </div>))}
        </div>
      </>}
      controls={<><Btn tone="primary" onClick={run} disabled={busy}>{busy ? 'Running…' : 'Run (real timers)'}</Btn><p className="rd-note">Click a task to flip it between succeed and fail first.</p></>}
    />
  );
}

/* ───────────────────────── 6 · debounce vs throttle ───────────────────────── */
function debounce(fn, wait) { let timer; return (...a) => { clearTimeout(timer); timer = setTimeout(() => fn(...a), wait); }; }
function throttle(fn, interval) { let last = -Infinity; return (...a) => { const now = performance.now(); if (now - last >= interval) { last = now; fn(...a); } }; }
export function DebounceDemo() {
  const [wait, setWait] = useState(300);
  const [view, setView] = useState({ ev: [], deb: [], thr: [], span: 1000 });
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const fire = (offsets) => {
    timers.current.forEach(clearTimeout); timers.current = [];
    const t0 = performance.now();
    const rel = () => Math.round(performance.now() - t0);
    const span = Math.max(...offsets) + wait + 150;
    setView({ ev: [], deb: [], thr: [], span });
    const add = (k) => () => setView((v) => ({ ...v, [k]: [...v[k], rel()] }));
    const d = debounce(add('deb'), wait); const t = throttle(add('thr'), wait);
    offsets.forEach((o) => timers.current.push(setTimeout(() => { add('ev')(); d(); t(); }, o)));
  };
  const burst = () => fire(Array.from({ length: 20 }, (_, i) => i * 40));
  const single = () => fire(Array.from({ length: 5 }, (_, i) => i * Math.round(wait * 1.6)));
  const Row = ({ label, pts, tone }) => (
    <div className="jl-row"><span>{label}<em>{pts.length}</em></span><div className="jl-track">{pts.map((p, i) => <i key={i} className={tone} style={{ left: `${(p / view.span) * 100}%` }} />)}</div></div>
  );
  return (
    <Demo
      stage={<>
        <Row label="Every event" pts={view.ev} tone="raw" />
        <Row label="Debounced" pts={view.deb} tone="deb" />
        <Row label="Throttled" pts={view.thr} tone="thr" />
        <p className="rd-note">Each dot is a real call made by the real function, placed by its time since the first event.</p>
      </>}
      controls={<>
        <Slider label="wait / interval" value={wait} onChange={setWait} min={100} max={800} step={50} fmt={(v) => `${v} ms`} />
        <div className="rd-actions"><Btn tone="primary" onClick={burst}>Burst of 20 events (40 ms apart)</Btn><Btn onClick={single}>5 single events (spaced out)</Btn></div>
      </>}
      stats={<><Stat label="Events" value={view.ev.length} /><Stat label="Debounced calls" value={view.deb.length} tone="ok" /><Stat label="Throttled calls" value={view.thr.length} tone="ok" /></>}
    />
  );
}

export const JL_DEMOS = {
  'js-this': ThisDemo,
  'js-closure-loop': ClosureLoopDemo,
  'js-equality': EqualityDemo,
  'js-copy': CopyDemo,
  'js-promise-combinators': CombinatorDemo,
  'js-debounce-throttle': DebounceDemo,
};
