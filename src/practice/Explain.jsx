import { useMemo, useState } from 'react';
import { LESSONS } from '../playbook/content/index.js';
import { PROBLEMS } from '../problems/content.js';
import { shuffle } from './bank.js';
import { load, recordScore } from './store.js';
import { useNav } from '../nav/NavContext.jsx';
import { rich } from '../learn/parts.jsx';

const build = () => [
  ...LESSONS.map((l) => ({ key: `playbook:${l.id}`, ep: 'playbook', id: l.id, title: l.title, prompt: `Explain **${l.title}** to a teammate in about 60 seconds: what problem it solves, how it works, and when you would not use it.`,
    model: [l.problem, ...(l.idea || []).slice(0, 1)], rubric: [...l.terms.slice(0, 3).map((t) => `Used the term **${t.t}** correctly`), `Named a trade-off or risk: ${l.watch?.[0] || ''}`, `Gave a situation to use it: ${l.use?.[0] || ''}`] })),
  ...PROBLEMS.map((p) => ({ key: `problems:${p.id}`, ep: 'problems', id: p.id, title: p.title, prompt: `Give the 3-minute answer to **"${p.prompt}"** out loud: requirements, scale, architecture, the hardest part, and one trade-off.`,
    model: p.answer, rubric: [`Clarified requirements (${p.req.functional.slice(0, 2).join('; ')})`, 'Did a back-of-envelope estimate', 'Drew the main components and the request path', `Went deep on: ${p.deep[0].t}`, `Named a trade-off: ${p.tradeoffs[0][0]} vs ${p.tradeoffs[0][1]}`] })),
];

export default function Explain() {
  const nav = useNav();
  const all = useMemo(build, []);
  const [cur, setCur] = useState(() => shuffle(all)[0]);
  const [text, setText] = useState('');
  const [reveal, setReveal] = useState(false);
  const [checked, setChecked] = useState({});
  const [saved, setSaved] = useState(null);
  const state = load();
  const done = Object.keys(state.explain).length;
  const score = cur.rubric.length ? Math.round((Object.values(checked).filter(Boolean).length / cur.rubric.length) * 100) : 0;
  const next = () => { setCur(shuffle(all.filter((a) => a.key !== cur.key))[0]); setText(''); setReveal(false); setChecked({}); setSaved(null); };
  const save = () => { recordScore('explain', cur.key, score); setSaved(score); };
  return (
    <div className="px-card">
      <div className="px-top"><span>Explain it · {done} of {all.length} scored</span><span className="ln-chip">{cur.title}</span></div>
      <h3 className="px-q">{rich(cur.prompt)}</h3>
      <label className="ln-field"><b>Your answer</b> <small>Optional: typing forces clarity. Speaking aloud is even better.</small>
        <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write or say your explanation, then reveal the model answer." /></label>
      {!reveal ? <button className="btn primary" onClick={() => setReveal(true)}>Reveal model answer and rubric</button> : (
        <>
          <div className="px-why ok"><b>Model answer</b>{(Array.isArray(cur.model) ? cur.model : [cur.model]).map((m, i) => <p key={i}>{rich(m)}</p>)}</div>
          <h4>Score yourself honestly</h4>
          <ul className="px-rubric">{cur.rubric.map((r, i) => <li key={i}><label><input type="checkbox" checked={!!checked[i]} onChange={(e) => setChecked({ ...checked, [i]: e.target.checked })} /> {rich(r)}</label></li>)}</ul>
          <p className="ln-note">Score: <b>{score}%</b>{saved !== null && ' (saved)'}</p>
          <div className="px-actions"><button className="btn" onClick={() => nav.go(cur.ep, cur.id)}>Study the lesson</button><button className="btn" onClick={save} disabled={saved !== null}>Save score</button><button className="btn primary" onClick={next}>Next prompt →</button></div>
        </>
      )}
    </div>
  );
}
