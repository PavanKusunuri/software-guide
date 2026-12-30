import { useState } from 'react';
import { rich } from '../playbook/kit.jsx';

/* ---------- step-through list ---------- */
export function Stepper({ steps }) {
  const [at, setAt] = useState(0);
  return (
    <div className="bs-demo">
      <ol className="bs-steps">
        {steps.map(([t, d], i) => (
          <li key={t} className={i === at ? 'on' : i < at ? 'done' : ''} aria-current={i === at ? 'step' : undefined}>
            <button onClick={() => setAt(i)}><span>{i + 1}</span><b>{t}</b></button>
            {i <= at && <p>{d}</p>}
          </li>
        ))}
      </ol>
      <div className="bs-row">
        <button className="btn" onClick={() => setAt(Math.max(0, at - 1))} disabled={at === 0}>← Back</button>
        {at < steps.length - 1
          ? <button className="btn primary" onClick={() => setAt(at + 1)}>Next step →</button>
          : <button className="btn" onClick={() => setAt(0)}>↺ Start again</button>}
      </div>
    </div>
  );
}

/* ---------- how much slower is each place? ---------- */
const LADDER = [
  ['Read from memory (RAM)', 100, '100 ns', 'under 2 minutes'],
  ['Read from a fast disk (SSD)', 1e5, '0.1 ms', 'about 1 day'],
  ['Round trip inside one data centre', 5e5, '0.5 ms', 'about 6 days'],
  ['Find data on a spinning disk', 1e7, '10 ms', 'about 4 months'],
  ['Round trip across an ocean and back', 1.5e8, '150 ms', 'about 5 years'],
];
function Ladder() {
  const [human, setHuman] = useState(false);
  return (
    <div className="bs-demo">
      <label className="bs-check"><input type="checkbox" checked={human} onChange={(e) => setHuman(e.target.checked)} /> Slow time down: pretend 1 nanosecond lasts 1 second</label>
      {LADDER.map(([label, ns, real, slow]) => (
        <div key={label} className="bs-bar">
          <span>{label}</span>
          <i><em style={{ width: `${(Math.log10(ns) / Math.log10(1.5e8)) * 100}%` }} /></i>
          <b>{human ? slow : real}</b>
        </div>
      ))}
      <small>Rough, typical figures. The bars use a squeezed (logarithmic) scale, or the first ones would be invisible.</small>
    </div>
  );
}

/* ---------- average vs percentiles ---------- */
function Percentiles() {
  const [slowCount, setSlow] = useState(2);
  const [slowMs, setMs] = useState(3000);
  const times = Array.from({ length: 100 }, (_, i) => (i < slowCount ? slowMs : 80 + ((i * 37) % 41)));
  const sorted = [...times].sort((a, b) => a - b);
  const pct = (p) => sorted[p - 1];
  const avg = Math.round(times.reduce((a, b) => a + b, 0) / 100);
  return (
    <div className="bs-demo">
      <label className="bs-range"><span>Slow requests out of 100: <b>{slowCount}</b></span><input type="range" min="0" max="20" value={slowCount} onChange={(e) => setSlow(+e.target.value)} /></label>
      <label className="bs-range"><span>How slow they are: <b>{slowMs} ms</b></span><input type="range" min="500" max="5000" step="500" value={slowMs} onChange={(e) => setMs(+e.target.value)} /></label>
      <div className="bs-dots" aria-hidden="true">{times.map((t, i) => <i key={i} className={t > 200 ? 'slow' : ''} />)}</div>
      <div className="bs-stats">
        <div><b>{avg} ms</b><span>average</span></div>
        <div><b>{pct(50)} ms</b><span>p50</span></div>
        <div><b>{pct(95)} ms</b><span>p95</span></div>
        <div><b>{pct(99)} ms</b><span>p99</span></div>
      </div>
      <small>Try 2 slow requests: p95 still looks perfect, p99 does not.</small>
    </div>
  );
}

/* ---------- two workers, one counter ---------- */
const UNSAFE = [
  ['A reads the counter (0)', 0, 'A'], ['B reads the counter (0)', 0, 'B'],
  ['A writes 0 + 1', 1, 'A'], ['B writes 0 + 1: A\'s work is lost', 1, 'B'],
];
const SAFE = [
  ['A takes the lock', 0, 'A'], ['B wants the lock and has to wait', 0, 'B'], ['A reads 0 and writes 1', 1, 'A'],
  ['A releases the lock; B takes it', 1, 'B'], ['B reads 1 and writes 2', 2, 'B'],
];
function Race() {
  const [lock, setLock] = useState(false);
  const [at, setAt] = useState(0);
  const plan = lock ? SAFE : UNSAFE;
  const value = at === 0 ? 0 : plan[at - 1][1];
  const done = at === plan.length;
  return (
    <div className="bs-demo">
      <p>Two workers, A and B, each want to add 1 to a shared counter.</p>
      <label className="bs-check"><input type="checkbox" checked={lock} onChange={(e) => { setLock(e.target.checked); setAt(0); }} /> Use a lock</label>
      <div className="bs-counter">Counter: <b className={done ? (value === 2 ? 'ok' : 'bad') : ''}>{value}</b></div>
      <ul className="bs-log">{plan.slice(0, at).map(([t, , who]) => <li key={t} className={who}>{t}</li>)}</ul>
      {done && <p className={value === 2 ? 'bs-ok' : 'bs-bad'}>{value === 2 ? 'Both additions counted.' : 'Two additions, but the counter says 1. That is a race condition.'}</p>}
      <button className="btn primary" onClick={() => setAt(done ? 0 : at + 1)}>{done ? '↺ Start again' : 'Next step →'}</button>
    </div>
  );
}

/* ---------- growth ---------- */
const duration = (s) => (s < 0.001 ? 'under 1 ms' : s < 1 ? `${Math.round(s * 1000)} ms` : s < 120 ? `${s.toFixed(s < 10 ? 1 : 0)} s` : `${(s / 3600).toFixed(1)} hours`);
function BigO() {
  const [e, setE] = useState(3);
  const n = 10 ** e;
  const log = Math.ceil(Math.log2(n));
  const rows = [['O(1)', 1], ['O(log n)', log], ['O(n)', n], ['O(n log n)', n * log], ['O(n²)', n * n]];
  return (
    <div className="bs-demo">
      <label className="bs-range"><span>Items: <b>{n.toLocaleString('en-US')}</b></span><input type="range" min="1" max="6" value={e} onChange={(ev) => setE(+ev.target.value)} /></label>
      <table className="bs-table">
        <thead><tr><th>Growth</th><th>Steps</th><th>Time</th></tr></thead>
        <tbody>{rows.map(([k, v]) => <tr key={k}><td><code>{k}</code></td><td>{v.toLocaleString('en-US')}</td><td>{duration(v / 1e8)}</td></tr>)}</tbody>
      </table>
      <small>Assumes 100 million simple steps a second. Move the slider to the far right.</small>
    </div>
  );
}

/* ---------- which server gets which key? ---------- */
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
const NAMES = ['ann', 'bo', 'cy', 'dee', 'eli', 'fay', 'gus', 'hal'];
const MANY = Array.from({ length: 2000 }, (_, i) => `user-${i}`);
const modulo = (n) => (key) => hash(key) % n;
function ring(n) {
  const points = [];
  for (let s = 0; s < n; s += 1) for (let v = 0; v < 100; v += 1) points.push([hash(`server-${s}-point-${v}`), s]);
  points.sort((a, b) => a[0] - b[0]);
  return (key) => {
    const h = hash(key);
    let lo = 0; let hi = points.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (points[mid][0] < h) lo = mid + 1; else hi = mid; }
    return points[lo % points.length][1];
  };
}
const moved = (a, b) => Math.round((MANY.filter((k) => a(k) !== b(k)).length / MANY.length) * 100);
function Buckets() {
  const [n, setN] = useState(4);
  const [word, setWord] = useState('ann');
  const pick = modulo(n);
  return (
    <div className="bs-demo">
      <label className="bs-range"><span>Type any key</span><input type="text" value={word} onChange={(e) => setWord(e.target.value)} /></label>
      <p><code>hash("{word}")</code> = <b>{hash(word)}</b>, and <code>% {n}</code> picks <b>server {pick(word)}</b></p>
      <label className="bs-range"><span>Servers: <b>{n}</b></span><input type="range" min="3" max="8" value={n} onChange={(e) => setN(+e.target.value)} /></label>
      <div className="bs-chips">{NAMES.map((u) => <span key={u}>{u} → {pick(u)}</span>)}</div>
      <div className="bs-stats">
        <div><b>{moved(modulo(n - 1), modulo(n))}%</b><span>keys moved by plain %, going from {n - 1} to {n}</span></div>
        <div><b>{moved(ring(n - 1), ring(n))}%</b><span>keys moved by consistent hashing</span></div>
      </div>
    </div>
  );
}

/* ---------- which layer does this belong in? ---------- */
const BINS = ['🚪 Outside interface', '🧠 Business rule', '🔌 Data and integrations'];
const CARDS = [
  ['Read the `Authorization` header', 0, 'Headers exist only because the request came over HTTP.'],
  ['A refund is allowed only within 30 days', 1, 'True whether the request came from a screen, a support tool or a job.'],
  ['`SELECT * FROM orders WHERE user_id = ?`', 2, 'SQL is how one particular store is asked.'],
  ['Answer 404 when the order does not exist', 0, 'The rule says "no such order"; choosing a status code is the front door\'s job.'],
  ['Gold members get 10% off', 1, 'The business decided it, and would still mean it with another database.'],
  ['Send the receipt through an email provider', 2, 'Talking to another company\'s service is an integration.'],
  ['An order with no items cannot be placed', 1, 'A rule about what an order is. The form may check it too, but cannot be the only check.'],
  ['Show a spinner while the order is saving', 0, 'Purely about what the person sees.'],
];
function Sorter() {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const over = at === CARDS.length;
  const [text, answer, why] = CARDS[Math.min(at, CARDS.length - 1)];
  const pick = (i) => { if (picked !== null) return; setPicked(i); if (i === answer) setScore((s) => s + 1); };
  if (over) {
    return (
      <div className="bs-demo">
        <p className={score >= 7 ? 'bs-ok' : undefined}>You placed <b>{score} of {CARDS.length}</b>. The test to use: would this still be true with a different screen and a different database? If yes, it is a business rule.</p>
        <button className="btn" onClick={() => { setAt(0); setPicked(null); setScore(0); }}>↺ Sort them again</button>
      </div>
    );
  }
  return (
    <div className="bs-demo">
      <small>Card {at + 1} of {CARDS.length}. Which kind of code is this?</small>
      <p className="bs-card">{rich(text)}</p>
      <div className="bs-row">
        {BINS.map((b, i) => (
          <button key={b} className={`bs-bin ${picked === null ? '' : i === answer ? 'right' : i === picked ? 'wrong' : ''}`} onClick={() => pick(i)}>{b}</button>
        ))}
      </div>
      {picked !== null && (
        <>
          <p className={picked === answer ? 'bs-ok' : 'bs-bad'} aria-live="polite">{picked === answer ? '✅ Yes. ' : '❌ Not this one. '}{rich(why)}</p>
          <button className="btn primary" onClick={() => { setAt(at + 1); setPicked(null); }}>{at === CARDS.length - 1 ? 'See the score' : 'Next card →'}</button>
        </>
      )}
    </div>
  );
}

export const BASIC_DEMOS = { ladder: Ladder, percentiles: Percentiles, race: Race, bigo: BigO, buckets: Buckets, sorter: Sorter };
