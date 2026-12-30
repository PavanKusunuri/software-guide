import { useMemo, useState } from 'react';
import { b62, fnv, rng } from './logic.js';
import { fmt } from '../sim/netflix.js';

const STRATS = {
  counter: { label: '🔢 Counter → base62', note: 'A global counter hands out 1, 2, 3… and each number is written in base62. No collisions, ever. The catch: keys are guessable (anyone can walk through them) and the counter must be shared safely.' },
  random: { label: '🎲 Random key', note: 'Draw a random key; if it is already taken, draw again. Simple and unguessable, but retries grow as the keyspace fills up.' },
  hash: { label: '#️⃣ Hash the URL', note: 'Hash the long URL and keep the first characters. The same URL always gives the same key, which makes de-duplication free. Different URLs can still collide, so you must check and re-hash.' },
};

export default function KeyLab() {
  const [strat, setStrat] = useState('random');
  const [cells, setCells] = useState(256);
  const [count, setCount] = useState(0);
  const [seed, setSeed] = useState(1);

  // Replaying from scratch each time keeps the result a pure function of the controls.
  const run = useMemo(() => {
    const r = rng(seed);
    const taken = new Map();
    let collisions = 0; let attempts = 0; let dropped = 0;
    const last = [];
    for (let i = 0; i < count; i++) {
      if (taken.size >= cells) { dropped++; continue; }
      let cell; let salt = 0; let tries = 0;
      do {
        tries++;
        if (strat === 'counter') cell = i % cells;
        else if (strat === 'random') cell = Math.floor(r() * cells);
        else cell = fnv(`https://example.com/page/${seed}/${i}#${salt++}`) % cells;
        if (taken.has(cell)) collisions++;
      } while (taken.has(cell));
      attempts += tries;
      taken.set(cell, i);
      last.push(i);
    }
    return { taken, collisions, attempts, dropped, last: last.slice(-5) };
  }, [strat, cells, count, seed]);

  const used = run.taken.size;
  const avg = count - run.dropped ? run.attempts / (count - run.dropped) : 1;
  const side = Math.ceil(Math.sqrt(cells));

  return (
    <div className="panel us-lab">
      <div className="us-title"><h3>🔑 Make a short key: three ways</h3></div>
      <p className="us-blurb">Imagine a tiny key space with {cells} slots (real ones hold trillions). Add links and watch the strategies fill it. Every red flash is a <b>collision</b>: the key was already taken.</p>
      <div className="us-row">
        {Object.entries(STRATS).map(([id, s]) => (
          <button key={id} className={`chip ${strat === id ? 'on' : ''}`} onClick={() => { setStrat(id); setCount(0); }}>{s.label}</button>
        ))}
      </div>
      <p className="us-note">{STRATS[strat].note}</p>

      <div className="us-controls">
        <label>Key space: {cells} slots<input type="range" min="64" max="1024" step="64" value={cells} onChange={(e) => { setCells(+e.target.value); setCount(0); }} /></label>
        <div className="us-row">
          {[10, 50, 100].map((n) => <button key={n} className="btn small" onClick={() => setCount((c) => c + n)}>+{n} links</button>)}
          <button className="btn small ghost" onClick={() => { setCount(0); setSeed((s) => s + 1); }}>↺ Reset</button>
        </div>
      </div>

      <div className="us-grid" style={{ gridTemplateColumns: `repeat(${side}, 1fr)` }} aria-label="Key space">
        {Array.from({ length: cells }, (_, c) => <i key={c} className={run.taken.has(c) ? 'used' : ''} />)}
      </div>

      <div className="us-stats">
        <div><small>Space used</small><b>{fmt((used / cells) * 100, 0)}%</b></div>
        <div><small>Collisions</small><b className={run.collisions ? 'red' : 'green'}>{run.collisions}</b></div>
        <div><small>Avg. tries per link</small><b>{avg.toFixed(2)}</b></div>
        <div><small>Links refused (full)</small><b className={run.dropped ? 'red' : ''}>{run.dropped}</b></div>
      </div>
      <p className="us-note">Last keys handed out: {run.last.length ? run.last.map((i) => <code key={i}>{b62(strat === 'counter' ? 125000 + i : fnv(`${seed}-${i}`), 7)}</code>) : '—'}
        {strat === 'counter' && run.last.length > 1 ? ' ← look how predictable the sequence is.' : ''}</p>
      <div className="us-lesson"><b>What to notice:</b> random and hash get slower as the space fills (tries per link climb past 2 near 80% full), while the counter never retries. At scale you avoid that cliff by making the key space enormous — 7 base62 characters is 3.5 trillion keys — or by handing each app server a private block of counter values.</div>
    </div>
  );
}
