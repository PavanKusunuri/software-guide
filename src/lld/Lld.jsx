import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { rich, Quiz, Code } from '../playbook/Course.jsx';
import { PROBLEMS, SOLID, STEPS, RUBRIC } from './content.js';
import { SIMS } from './sims.jsx';
import './lld.css';

const KEY = 'scalelab.lld.done';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const PAGES = [{ id: 'method', n: 1, icon: '🧭', title: 'The 45-minute method' }, { id: 'solid', n: 2, icon: '🧱', title: 'SOLID, tested by change' }, ...PROBLEMS];
const pad = (n) => String(n).padStart(2, '0');

/* ---------- class diagram on a simple grid ---------- */
const BW = 190; const GX = 50; const GY = 54;
function ClassDiagram({ boxes, edges }) {
  const rows = Math.max(...boxes.map((b) => b[2])) + 1; const cols = Math.max(...boxes.map((b) => b[1])) + 1;
  const H = (b) => 34 + b[3].length * 17; const rowH = Array.from({ length: rows }, (_, r) => Math.max(...boxes.filter((b) => b[2] === r).map(H)));
  const at = (b) => ({ x: 10 + b[1] * (BW + GX), y: 10 + rowH.slice(0, b[2]).reduce((a, h) => a + h + GY, 0), h: H(b) });
  const W = cols * BW + (cols - 1) * GX + 20; const T = rowH.reduce((a, h) => a + h, 0) + (rows - 1) * GY + 20;
  const edge = ([a, b, type], i) => {
    const A = at(boxes[a]); const B = at(boxes[b]); const c = (r) => [r.x + BW / 2, r.y + r.h / 2]; const [ax, ay] = c(A); const [bx, by] = c(B); const dx = bx - ax; const dy = by - ay;
    const clip = (r, sx, sy) => { const k = Math.min(dx ? BW / 2 / Math.abs(dx) : Infinity, dy ? r.h / 2 / Math.abs(dy) : Infinity); return [sx * dx * k, sy * dy * k]; };
    const [ox, oy] = clip(A, 1, 1); const [px, py] = clip(B, -1, -1);
    return <line key={i} x1={ax + ox} y1={ay + oy} x2={bx + px} y2={by + py} className={`ld-e ${type}`} markerStart={type === 'has' ? 'url(#ld-has)' : undefined} markerEnd={type === 'has' ? undefined : `url(#ld-${type})`} />;
  };
  return (
    <div className="ld-diagram">
      <svg viewBox={`0 0 ${W} ${T}`} style={{ maxWidth: W * 1.15 }} role="img" aria-label={`Class diagram: ${boxes.map((b) => b[0]).join(', ')}`}>
        <defs>
          <marker id="ld-has" viewBox="0 0 16 10" refX="0" refY="5" markerWidth="13" markerHeight="9" orient="auto"><path d="M0,5L8,0L16,5L8,10z" fill="#f5c542" /></marker>
          <marker id="ld-uses" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,0L10,5L0,10" fill="none" stroke="#4cc9f0" strokeWidth="1.6" /></marker>
          <marker id="ld-is" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="11" markerHeight="11" orient="auto"><path d="M1,1L11,6L1,11z" fill="#0c0f1c" stroke="#b57bff" strokeWidth="1.4" /></marker>
        </defs>
        {boxes.map((b) => { const p = at(b); const itf = b[0].startsWith('«'); return <g key={b[0]}><rect x={p.x} y={p.y} width={BW} height={p.h} rx="9" className={`ld-box ${itf ? 'itf' : ''}`} /><line x1={p.x} x2={p.x + BW} y1={p.y + 26} y2={p.y + 26} stroke="rgba(255,255,255,.18)" /><text x={p.x + BW / 2} y={p.y + 18} textAnchor="middle" className="ld-name">{b[0]}</text>{b[3].map((m, i) => <text key={m} x={p.x + 10} y={p.y + 43 + i * 17} className="ld-mem">{m}</text>)}</g>; })}
        {edges.map(edge)}
      </svg>
      <p className="ld-key"><span className="has">◆ has</span><span className="uses">⇢ uses</span><span className="is">▷ implements</span></p>
    </div>
  );
}

function Method() {
  const [i, setI] = useState(0); const total = STEPS.reduce((a, s) => a + s.min, 0);
  return (
    <>
      <section className="pbl-callout"><b>What is being tested</b><p>Not whether you remember a class diagram. The interviewer watches how you turn a vague request into clean, working code that survives the next change.</p></section>
      <section className="pbl-sec">
        <h3><span>⏱️</span> Where the {total} minutes go</h3>
        <div className="ld-timeline">{STEPS.map((s, k) => <button key={s.t} className={k === i ? 'on' : ''} style={{ flex: s.min }} onClick={() => setI(k)} title={`${s.t}: ${s.min} minutes`}><b>{k + 1}</b><span>{s.t}</span><small>{s.min} min</small></button>)}</div>
        <div className="pb-card ld-step"><h4 className="pb-h4">{i + 1}. {STEPS[i].t}</h4><p>{STEPS[i].d}</p><p className="ld-say">{STEPS[i].say}</p></div>
      </section>
      <section className="pbl-sec">
        <h3><span>📏</span> How you are judged</h3>
        <div className="pb-servers three">{RUBRIC.map((r) => <div key={r.t} className="pb-card slim"><b className={r.c}>{r.t}</b><ul className="ld-ul">{r.d.map((x) => <li key={x}>{x}</li>)}</ul></div>)}</div>
      </section>
      <section className="pbl-sec">
        <h3><span>🧩</span> Which pattern, and when</h3>
        <div className="sx-tablewrap"><table className="pb-table"><thead><tr><th>You hear…</th><th>Think of</th><th>Seen in</th></tr></thead><tbody>
          {[['“The rule may change” (price, split, dispatch)', 'Strategy', 'Parking lot, Splitwise, elevator'], ['“It behaves differently depending on its situation”', 'State', 'Vending machine, order status'], ['“Tell others when something happens”', 'Observer', 'Notifications, stock alerts'], ['“Create the right kind from a type or config”', 'Factory', 'Payment methods, parsers'], ['“Add optional extras in any combination”', 'Decorator', 'Pizza toppings, loggers'], ['“Undo it”, “queue it”', 'Command', 'Text editor, job queue'], ['“Files and folders”, “groups in groups”', 'Composite', 'File system, menus']].map((r) => <tr key={r[1]}><td>{r[0]}</td><td><b>{r[1]}</b></td><td>{r[2]}</td></tr>)}
        </tbody></table></div>
        <p className="pbl-real">Every one of these is explained with code in the <a href="?ep=patterns">Design Patterns</a> section. Use a pattern when you can name the change it protects against. Otherwise leave it out.</p>
      </section>
    </>
  );
}

function Solid() {
  const [i, setI] = useState(0); const [hit, setHit] = useState(false); const p = SOLID[i];
  return (
    <>
      <section className="pbl-callout"><b>One question behind all five</b><p>When the next change request arrives, how much working code do I have to touch? Send the request below and compare.</p></section>
      <section className="pbl-sec">
        <div className="ld-solid">{SOLID.map((x, k) => <button key={x.s} className={k === i ? 'on' : ''} onClick={() => { setI(k); setHit(false); }}><b>{x.s}</b><span>{x.t}</span></button>)}</div>
        <div className="pbl-demo">
          <h4 className="ld-h">{p.t}</h4><p className="ld-p">{p.d}</p>
          <div className="pb-card slim ld-change"><span>📨 <b>Change request:</b> {p.change}</span><button className="pb-btn primary" onClick={() => setHit(true)} disabled={hit}>Make the change</button></div>
          <div className="pb-two ld-two">
            {[['bad', 'Before', p.bad, p.badHit, p.badNote], ['ok', 'After', p.good, p.goodHit, p.goodNote]].map(([c, l, src, h, note]) => (
              <div key={c}><Code code={{ title: l, lang: 'java', src }} />{hit && <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`pb-flag ${c === 'bad' ? 'bad' : ''}`}><b>You touch:</b> {h.join(', ')}. {note}</motion.div>}</div>
            ))}
          </div>
        </div>
      </section>
      <section className="pbl-sec pbl-two">
        <div className="pbl-box use"><h4>✅ How to use it in the interview</h4><ul><li>Say the likely change first, then the principle that protects you.</li><li>One interface at the point that varies is enough.</li><li>Prefer passing dependencies in through the constructor.</li></ul></div>
        <div className="pbl-box watch"><h4>⚠️ How it goes wrong</h4><ul><li>An interface for every class, each with one implementation.</li><li>Reciting the five names without an example.</li><li>Splitting so far that nobody can follow one request.</li></ul></div>
      </section>
    </>
  );
}

function Problem({ p, done, onPass }) {
  const Sim = SIMS[p.id];
  return (
    <>
      <section className="pbl-callout"><b>🎤 The interviewer says</b><p>{rich(p.ask)}</p></section>
      <section className="pbl-sec"><h3><span>❓</span> Clarify first</h3><div className="pbl-terms">{p.clarify.map(([q, a]) => <div key={q}><b className="ld-q">{q}</b><p>{a}</p></div>)}</div></section>
      <section className="pbl-sec"><h3><span>🎮</span> See the behaviour</h3><div className="pbl-demo"><Sim /></div></section>
      <section className="pbl-sec"><h3><span>📐</span> Classes and relations</h3><ClassDiagram boxes={p.boxes} edges={p.edges} /></section>
      <section className="pbl-sec"><h3><span>🧠</span> Decisions you should defend</h3><div className="ld-dec">{p.decisions.map(([q, a]) => <div key={q}><b>{q}</b><p>{a}</p></div>)}</div></section>
      <section className="pbl-sec"><h3><span>⌨️</span> Full solution</h3><p className="pb-hintline">Try it yourself before you scroll. This exact file is compiled and tested in the project.</p><Code code={p.code} /></section>
      <section className="pbl-sec"><h3><span>🔧</span> “Now what if…”</h3><p className="pb-hintline">Answer out loud, then open.</p><div className="pbl-asked">{p.extend.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
      <section className="pbl-sec"><div className="pbl-box watch"><h4>⚠️ Mistakes that cost the offer</h4><ul>{p.mistakes.map((m) => <li key={m}>{m}</li>)}</ul></div></section>
      <section className="pbl-sec"><h3><span>✔️</span> Quick check</h3><Quiz key={p.id} lesson={p} passed={done.includes(p.id)} onPass={onPass} /></section>
    </>
  );
}

export default function Lld() {
  const [id, setId] = useState(() => { const t = new URLSearchParams(location.search).get('t'); return (PAGES.find((p) => p.id === t) || PAGES[0]).id; });
  const [done, setDone] = useState(load);
  const go = useCallback((to) => {
    setId(to);
    try { const u = new URL(location.href); u.searchParams.set('ep', 'lld'); u.searchParams.set('t', to); history.replaceState(null, '', u); } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('lld-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);
  const pass = (x) => setDone((d) => { if (d.includes(x)) return d; const n = [...d, x]; try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* ignore */ } return n; });
  useEffect(() => { if (new URLSearchParams(location.search).get('t')) document.getElementById('lld-top')?.scrollIntoView(); }, []);
  const i = PAGES.findIndex((p) => p.id === id); const p = PAGES[i]; const prev = PAGES[i - 1]; const next = PAGES[i + 1];
  return (
    <>
      <section className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}>
          <span className="eyebrow">🧱 Low-Level Design</span>
          <h2>From a vague request to classes that survive change</h2>
          <p>Learn the <b>method</b>, feel why <b>SOLID</b> matters, then solve {PROBLEMS.length} classic problems. Each has questions to ask, a <b>simulator</b>, a class diagram, <b>complete tested Java</b> and the follow-ups you will get.</p>
        </motion.div>
        <div className="pb-progress"><i style={{ width: `${(done.length / PROBLEMS.length) * 100}%` }} /><span>{done.length} / {PROBLEMS.length} problems passed</span></div>
        <div className="ld-grid">{PAGES.map((x) => <button key={x.id} className={x.id === id ? 'on' : ''} onClick={() => go(x.id)}><span>{x.icon}</span><b>{x.title}{done.includes(x.id) && <em> ✓</em>}</b><small>{x.level ? `${x.level} · ${x.time}` : 'Start here'}</small></button>)}</div>
      </section>
      <section id="lld-top" className="section pb-layout">
        <aside className="pb-index" aria-label="Low-level design topics"><div style={{ '--cc': '#b57bff' }}>{PAGES.map((x) => <button key={x.id} className={x.id === id ? 'on' : ''} onClick={() => go(x.id)}><span>{pad(x.n)}</span><b>{x.title}</b>{done.includes(x.id) && <em>✓</em>}</button>)}</div></aside>
        <motion.article key={id} className="pbl" style={{ '--cc': '#b57bff' }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
          <header className="pbl-head"><span className="pbl-num">{pad(p.n)}</span><div><span className="pbl-cat">🧱 Low-level design</span><h2>{p.icon} {p.title}</h2>{p.tagline && <p className="pbl-tag">{p.tagline}</p>}</div></header>
          {id === 'method' ? <Method /> : id === 'solid' ? <Solid /> : <Problem p={p} done={done} onPass={pass} />}
          <nav className="pbl-nav">
            {prev ? <button onClick={() => go(prev.id)}><small>← Previous</small><b>{prev.title}</b></button> : <span />}
            {next ? <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{next.title}</b></button> : <span />}
          </nav>
        </motion.article>
      </section>
    </>
  );
}
