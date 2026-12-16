import { useState } from 'react';
import { FLAWS } from './flaws.js';
import { load, recordScore } from './store.js';
import { shuffle } from './bank.js';
import { rich } from '../learn/parts.jsx';

export default function Flaw() {
  const [idx, setIdx] = useState(0);
  const f = FLAWS[idx];
  const [opts, setOpts] = useState(() => shuffle(f.options));
  const [sel, setSel] = useState({});
  const [done, setDone] = useState(false);
  const total = Object.keys(load().flaws).length;
  const go = (n) => { const nf = FLAWS[n]; setIdx(n); setOpts(shuffle(nf.options)); setSel({}); setDone(false); };
  const check = () => {
    const real = opts.filter((o) => o[1]).length;
    const good = opts.filter((o, i) => o[1] && sel[i]).length;
    const wrongPicks = opts.filter((o, i) => !o[1] && sel[i]).length;
    recordScore('flaws', f.id, Math.max(0, Math.round(((good - wrongPicks) / real) * 100)));
    setDone(true);
  };
  return (
    <div className="px-card">
      <div className="px-top"><span>Design {idx + 1} of {FLAWS.length} · {total} attempted</span><span className="ln-chip">{f.title}</span></div>
      <div className="px-scenario">{rich(f.design)}</div>
      <h4>Which of these are real problems with this design?</h4>
      <ul className="px-rubric">
        {opts.map((o, i) => (
          <li key={i} className={done ? (o[1] ? (sel[i] ? 'good' : 'missed') : sel[i] ? 'bad' : '') : ''}>
            <label><input type="checkbox" disabled={done} checked={!!sel[i]} onChange={(e) => setSel({ ...sel, [i]: e.target.checked })} /> {rich(o[0])}</label>
            {done && <small>{o[1] ? (sel[i] ? '✅ Real flaw. ' : '⚠️ You missed this one. ') : sel[i] ? '❌ Not a flaw. ' : '✓ Correctly skipped. '}{rich(o[2])}</small>}
          </li>
        ))}
      </ul>
      <div className="px-actions">
        {!done ? <button className="btn primary" onClick={check}>Check my answer</button> : <button className="btn primary" onClick={() => go((idx + 1) % FLAWS.length)}>Next design →</button>}
        {idx > 0 && <button className="btn" onClick={() => go(idx - 1)}>← Previous</button>}
      </div>
    </div>
  );
}
