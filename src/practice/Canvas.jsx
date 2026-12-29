import { useState } from 'react';
import { PROBLEMS } from '../problems/content.js';
import { PALETTE, TIERS } from './canvasData.js';
import { recordScore } from './store.js';
import { rich } from '../learn/parts.jsx';

export default function Canvas() {
  const [pid, setPid] = useState(PROBLEMS[0].id);
  const p = PROBLEMS.find((x) => x.id === pid);
  const [placed, setPlaced] = useState([]);
  const [res, setRes] = useState(null);
  const toggle = (id) => { setRes(null); setPlaced((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id])); };
  const reset = (id) => { setPid(id); setPlaced([]); setRes(null); };
  const check = () => {
    const needs = p.canvas.needs.map(([id, why]) => ({ id, why, ok: placed.includes(id) }));
    const extras = placed.filter((id) => !p.canvas.needs.some((n) => n[0] === id));
    const fine = extras.filter((id) => p.canvas.good.includes(id));
    const odd = extras.filter((id) => !p.canvas.good.includes(id));
    const score = Math.max(0, Math.round(((needs.filter((n) => n.ok).length - odd.length * 0.5) / needs.length) * 100));
    recordScore('canvas', p.id, score);
    setRes({ needs, fine, odd, score });
  };
  return (
    <div className="px-card">
      <h3>Architecture canvas</h3>
      <p className="ln-note">Pick the building blocks you would use, then check them against the reference design. Choose a problem:</p>
      <label className="ln-field"><select value={pid} onChange={(e) => reset(e.target.value)}>{PROBLEMS.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></label>
      <div className="px-scenario">{rich(p.prompt)}</div>
      {TIERS.map(([tier, label]) => (
        <div key={tier} className="px-tier"><small>{label}</small>
          <div className="px-chips">{Object.entries(PALETTE).filter(([, v]) => v[2] === tier).map(([id, v]) => (
            <button key={id} className={placed.includes(id) ? 'on' : ''} aria-pressed={placed.includes(id)} onClick={() => toggle(id)}>{v[0]} {v[1]}</button>))}</div>
        </div>
      ))}
      <div className="px-actions"><button className="btn primary" onClick={check} disabled={!placed.length}>Check my design ({placed.length} blocks)</button><button className="btn" onClick={() => reset(pid)}>Clear</button></div>
      {res && (
        <div className="px-why ok" aria-live="polite">
          <b>Coverage: {res.score}%</b>
          <ul className="px-rubric">
            {res.needs.map((n) => <li key={n.id} className={n.ok ? 'good' : 'missed'}>{n.ok ? '✅' : '⚠️ Missing:'} <b>{PALETTE[n.id][1]}</b> <small>{n.why}</small></li>)}
          </ul>
          {res.fine.length > 0 && <p>👍 Reasonable extras: {res.fine.map((id) => PALETTE[id][1]).join(', ')}.</p>}
          {res.odd.length > 0 && <p>🤔 Be ready to justify: {res.odd.map((id) => PALETTE[id][1]).join(', ')}. The reference design does not need {res.odd.length > 1 ? 'them' : 'it'} at this stage.</p>}
        </div>
      )}
    </div>
  );
}
