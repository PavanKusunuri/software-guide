import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { rich, Quiz } from '../playbook/Course.jsx';
import { Btn, Slider } from '../playbook/ui.jsx';
import * as D1 from './data1.js';
import * as D2 from './data2.js';
import { LABS } from './labs.jsx';
import '../playbook/playbook.css';
import './cases.css';

const DATA = { urlshort: D1.urlshort, gdocs: D1.gdocs, crawler: D1.crawler, typeahead: D2.typeahead, notify: D2.notify, dropbox: D2.dropbox };
const KEY = 'scalelab.cases.done'; const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const W = 132; const H = 54; const pos = (n) => ({ x: 12 + n[2] * 150, y: 12 + n[3] * 88 });

function Diagram({ nodes, stage, prev, color }) {
  const isNew = (id) => !prev || !prev.nodes.includes(id); const newE = ([a, b]) => !prev || !prev.edges.some(([x, y]) => x === a && y === b);
  const line = ([a, b]) => { const A = pos(nodes[a]); const B = pos(nodes[b]); const ax = A.x + W / 2; const ay = A.y + H / 2; const dx = B.x - A.x; const dy = B.y - A.y; const k = Math.min(dx ? (W / 2 + 3) / Math.abs(dx) : 9, dy ? (H / 2 + 3) / Math.abs(dy) : 9); return [ax + dx * k, ay + dy * k, ax + dx * (1 - k), ay + dy * (1 - k)]; };
  const used = stage.nodes.map((id) => nodes[id]); const w = 24 + Math.max(...Object.values(nodes).map((n) => n[2])) * 150 + W; const h = 24 + Math.max(...Object.values(nodes).map((n) => n[3])) * 88 + H;
  return (
    <div className="ca-diagram"><svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Architecture: ${used.map((n) => n[0]).join(', ')}`}>
      <defs><marker id="ca-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,1L9,5L0,9z" fill="#9aa4bb" /></marker><marker id="ca-arrn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,1L9,5L0,9z" fill={color} /></marker></defs>
      {stage.edges.map((e) => { const [x1, y1, x2, y2] = line(e); const n = newE(e); return <motion.line key={e.join('-')} x1={x1} y1={y1} x2={x2} y2={y2} stroke={n ? color : '#69738c'} strokeWidth={n ? 2.2 : 1.5} markerEnd={`url(#${n ? 'ca-arrn' : 'ca-arr'})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} />; })}
      {stage.nodes.map((id) => { const n = nodes[id]; const p = pos(n); return <motion.g key={id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}><rect x={p.x} y={p.y} width={W} height={H} rx={n[4] === 'db' ? 18 : 10} className={`ca-node ${n[4] || ''}`} style={isNew(id) ? { stroke: color, strokeWidth: 2.4 } : undefined} /><text x={p.x + W / 2} y={p.y + (n[1] ? 23 : 32)} textAnchor="middle" className="t">{n[0]}</text>{n[1] && <text x={p.x + W / 2} y={p.y + 40} textAnchor="middle" className="s">{n[1]}</text>}</motion.g>; })}
    </svg></div>
  );
}

const Sec = ({ icon, t, sub, children }) => <section className="ca-sec"><h3><span>{icon}</span> {t}</h3>{sub && <p className="ca-sub">{sub}</p>}{children}</section>;

export default function CaseStudy({ id }) {
  const c = DATA[id]; const [st, setSt] = useState(0); const [e, setE] = useState(() => Object.fromEntries(c.est.inputs.map((i) => [i.k, i.v]))); const [done, setDone] = useState(load); const [labT, Lab] = LABS[id]; const est = c.est.calc(e); const stage = c.stages[st];
  const pass = (x) => setDone((d) => { if (d.includes(x)) return d; const n = [...d, x]; try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* ignore */ } return n; });
  useEffect(() => { document.getElementById('case-top')?.scrollIntoView(); }, []);
  return (
    <article id="case-top" className="section ca" style={{ '--cc': c.color }}>
      <header className="ca-head"><span className="eyebrow">🏛️ Case study · {c.level}</span><h2>{c.icon} {c.title}</h2><p>{c.tagline}</p></header>
      <div className="pbl-callout"><b>🎤 The interviewer says</b><p>{c.ask}</p></div>
      <Sec icon="🎯" t="1. Agree on the goal" sub="Stop here for five minutes and write your own list. Then compare.">
        <div className="ca-three"><div><h4>It must</h4><ul>{c.func.map((x) => <li key={x}>{x}</li>)}</ul></div><div><h4>And be good at</h4><ul>{c.non.map((x) => <li key={x}>{x}</li>)}</ul></div><div className="out"><h4>Not today</h4><ul>{c.out.map((x) => <li key={x}>{x}</li>)}</ul></div></div>
      </Sec>
      <Sec icon="🧮" t="2. Estimate" sub="Move the sliders and see which conclusions change.">
        <div className="pbl-demo"><div className="pb-demo-grid"><div className="pb-stage"><ol className="ca-calc">{est.rows.map(([a, f, r]) => <li key={a}><span><b>{a}</b><code>{f}</code></span><strong>{r}</strong></li>)}</ol><p className="pb-flag"><b>So:</b> {est.so}</p></div><div className="pb-controls">{c.est.inputs.map((i) => <Slider key={i.k} label={i.l} value={e[i.k]} min={i.min} max={i.max} step={i.step || 1} fmt={i.f} hint={i.h} onChange={(v) => setE({ ...e, [i.k]: v })} />)}</div></div></div>
      </Sec>
      <Sec icon="📄" t="3. API and data">
        <div className="ca-api">{c.api.map(([m, p, d]) => <div key={m + p}><b className={m}>{m}</b><code>{p}</code><span>{d}</span></div>)}</div>
        <div className="sx-tablewrap"><table className="pb-table ca-table"><thead><tr><th>Table</th><th>Key</th><th>Fields</th><th>Why</th></tr></thead><tbody>{c.schema.map((r) => <tr key={r[0]}><td><b>{r[0]}</b></td><td><code>{r[1]}</code></td><td>{r[2]}</td><td>{r[3]}</td></tr>)}</tbody></table></div>
      </Sec>
      <Sec icon="🗺️" t="4. Build the design step by step" sub="Each step repairs a problem of the one before. New parts are highlighted.">
        <div className="ca-steps">{c.stages.map((s, i) => <button key={s.t} className={i === st ? 'on' : i < st ? 'past' : ''} onClick={() => setSt(i)} aria-pressed={i === st}><b>{i + 1}</b><span>{s.t}</span></button>)}</div>
        <Diagram nodes={c.nodes} stage={stage} prev={st ? c.stages[st - 1] : null} color={c.color} />
        <motion.div key={st} className="ca-expl" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}><p><b>{stage.t}.</b> {rich(stage.d)}</p><div className="pb-row"><Btn small disabled={!st} onClick={() => setSt(st - 1)}>← Back</Btn><Btn small tone="primary" disabled={st === c.stages.length - 1} onClick={() => setSt(st + 1)}>Next step →</Btn></div></motion.div>
      </Sec>
      <Sec icon="🎮" t={`5. Lab: ${labT.toLowerCase()}`} sub="The code behind this lab is the real algorithm in a small version."><div className="pbl-demo"><Lab /></div></Sec>
      <Sec icon="🔬" t="6. Deep dives" sub="Here is where the level is decided. Take the options first, then choose.">
        <div className="ca-deep">{c.deep.map((d) => <div key={d.t}><h4>{d.t}</h4><p>{rich(d.p)}</p><p className="pick"><b>My choice:</b> {d.pick}</p></div>)}</div>
        <div className="sx-tablewrap"><table className="pb-table ca-table"><thead><tr><th>Decision</th><th>Chosen</th><th>Instead of</th><th>Because</th></tr></thead><tbody>{c.tradeoffs.map((r) => <tr key={r[0]}><td><b>{r[0]}</b></td><td className="ok">{r[1]}</td><td>{r[2]}</td><td>{r[3]}</td></tr>)}</tbody></table></div>
      </Sec>
      <Sec icon="💥" t="7. What breaks?"><div className="ca-fail">{c.failures.map(([a, b, d]) => <div key={a}><h4>{a}</h4><p className="bad">{b}</p><p>{d}</p></div>)}</div></Sec>
      <Sec icon="🎤" t="8. Follow-up questions" sub="Answer out loud, then open."><div className="pbl-asked">{c.asked.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></Sec>
      <Sec icon="📈" t="What is expected at each level"><div className="ca-three">{[['Mid-level', c.levels.mid], ['Senior', c.levels.senior], ['Staff', c.levels.staff]].map(([t, d]) => <div key={t}><h4>{t}</h4><p>{d}</p></div>)}</div></Sec>
      <Sec icon="✔️" t="Quick check"><Quiz lesson={{ id, quiz: c.quiz }} passed={done.includes(id)} onPass={pass} /></Sec>
      <p className="ca-learn"><b>Learn the parts:</b> {c.learn.map(([ep, t, l]) => <a key={t} href={`?ep=${ep}&t=${t}`}>{l}</a>)}<a href="?ep=method&t=practice">Practise with a clock</a></p>
    </article>
  );
}
