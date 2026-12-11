import { useEffect, useMemo, useRef, useState } from 'react';
import { PROBLEMS } from '../problems/content.js';
import { load, recordMock } from './store.js';
import { useNav } from '../nav/NavContext.jsx';
import { rich } from '../learn/parts.jsx';

const PHASES = [[0, 'Requirements and scope'], [0.14, 'Estimates'], [0.28, 'API and data model'], [0.4, 'High-level design'], [0.6, 'Deep dive'], [0.85, 'Failures and trade-offs']];
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

const rubricFor = (p) => [
  ...p.req.functional.slice(0, 3).map((r) => ['Requirements', `Clarified: ${r}`]),
  ['Requirements', 'Stated non-functional needs (latency, availability, scale)'],
  ...p.estimate.rows.slice(0, 2).map((r) => ['Estimates', `Estimated ${r[0].toLowerCase()}`]),
  ['Design', 'Drew the main components and the request path'],
  ['Design', 'Defined the core API and data model'],
  ...p.deep.slice(0, 3).map((d) => ['Depth', `Covered: ${d.t}`]),
  ...p.failures.slice(0, 2).map((f) => ['Reliability', `Handled failure: ${f[0]}`]),
  ...p.tradeoffs.slice(0, 2).map((t) => ['Trade-offs', `Justified ${t[0]} over ${t[1]}`]),
];

export default function Mock() {
  const nav = useNav();
  const [pid, setPid] = useState('random');
  const [mins, setMins] = useState(35);
  const [phase, setPhase] = useState('setup'); // setup | run | score
  const [p, setP] = useState(null);
  const [left, setLeft] = useState(0);
  const [checked, setChecked] = useState({});
  const [saved, setSaved] = useState(false);
  const total = useRef(0);
  const history = load().mocks;

  const start = () => {
    const pick = pid === 'random' ? PROBLEMS[Math.floor(Math.random() * PROBLEMS.length)] : PROBLEMS.find((x) => x.id === pid);
    setP(pick); total.current = mins * 60; setLeft(mins * 60); setChecked({}); setSaved(false); setPhase('run');
  };
  useEffect(() => {
    if (phase !== 'run') return undefined;
    const t = setInterval(() => setLeft((l) => { if (l <= 1) { clearInterval(t); setPhase('score'); return 0; } return l - 1; }), 1000);
    return () => clearInterval(t);
  }, [phase]);

  const rubric = useMemo(() => (p ? rubricFor(p) : []), [p]);
  const score = rubric.length ? Math.round((Object.values(checked).filter(Boolean).length / rubric.length) * 100) : 0;

  if (phase === 'setup') {
    return (
      <div className="px-card">
        <h3>Timed mock interview</h3>
        <p className="ln-note">Get a problem, a countdown and a rubric. Talk through your design aloud (or draw it on paper), then score yourself against what a strong answer covers.</p>
        <label className="ln-field"><b>Problem</b><select value={pid} onChange={(e) => setPid(e.target.value)}><option value="random">🎲 Random</option>{PROBLEMS.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></label>
        <div className="ln-pills">{[20, 35, 45].map((m) => <button key={m} className={mins === m ? 'on' : ''} onClick={() => setMins(m)}>{m} min</button>)}</div>
        <button className="btn primary" onClick={start}>Start the clock</button>
        {history.length > 0 && <><h4>Recent mocks</h4><ul className="px-missed">{history.slice().reverse().slice(0, 5).map((h, i) => <li key={i}>{h.title}: <b>{h.score}%</b> <small>{new Date(h.at).toLocaleDateString()}</small></li>)}</ul></>}
      </div>
    );
  }
  if (phase === 'run') {
    const elapsed = total.current - left; const frac = elapsed / total.current;
    const cur = [...PHASES].reverse().find((x) => frac >= x[0]);
    return (
      <div className="px-card">
        <div className="px-timer" role="timer" aria-live="off">{fmt(left)}</div>
        <h3 className="px-q">{rich(`**${p.title}.** ${p.prompt}`)}</h3>
        <p className="ln-note">Suggested focus now: <b>{cur[1]}</b>. Ask clarifying questions first; there is no interviewer here, so answer them yourself and state your assumptions.</p>
        <div className="px-bar"><i style={{ width: `${Math.min(100, frac * 100)}%` }} /></div>
        <div className="px-actions"><button className="btn primary" onClick={() => setPhase('score')}>I am done: score me</button><button className="btn" onClick={() => setPhase('setup')}>Abort</button></div>
      </div>
    );
  }
  const groups = [...new Set(rubric.map((r) => r[0]))];
  return (
    <div className="px-card">
      <h3>Score your {p.title} answer</h3>
      <p className="ln-note">Tick only what you actually said or drew. Be strict: that is the point.</p>
      {groups.map((g) => (
        <div key={g}><h4>{g}</h4><ul className="px-rubric">{rubric.map((r, i) => r[0] === g && <li key={i}><label><input type="checkbox" checked={!!checked[i]} onChange={(e) => setChecked({ ...checked, [i]: e.target.checked })} /> {rich(r[1])}</label></li>)}</ul></div>
      ))}
      <p className="px-big">{score}%</p>
      <details className="px-details"><summary>Show a model answer</summary>{p.answer.map((a, i) => <p key={i}>{rich(a)}</p>)}</details>
      <div className="px-actions">
        <button className="btn" disabled={saved} onClick={() => { recordMock({ id: p.id, title: p.title, score }); setSaved(true); }}>{saved ? 'Saved' : 'Save result'}</button>
        <button className="btn" onClick={() => nav.go('problems', p.id)}>Open the walkthrough</button>
        <button className="btn primary" onClick={() => setPhase('setup')}>Another mock</button>
      </div>
    </div>
  );
}
