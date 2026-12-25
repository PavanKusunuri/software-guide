import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { rich, Quiz, Code } from '../playbook/Playbook.jsx';
import { FE_QUESTIONS, FE_CATS } from './content/index.js';
import { FE_DEMOS } from './demos/index.js';
import '../playbook/playbook.css';
import './frontend.css';

const KEY = 'scalelab.frontend.done';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } };
const pad = (n) => String(n).padStart(2, '0');
const FOLLOWS = FE_QUESTIONS.reduce((a, q) => a + q.follow.length, 0);
const LEVEL = { Common: 'ok', Deeper: 'warn', Curveball: 'bad' };
const FRAME = [
  ['🎯', 'Clarify', 'Ask who is affected and what “slow” or “broken” means.'],
  ['📏', 'Measure', 'Get a number before you change anything.'],
  ['🔧', 'Fix the biggest cause', 'One change at a time, and say why it is first.'],
  ['✅', 'Verify', 'Same test, new number. Undo it if it did not help.'],
  ['🔒', 'Prevent', 'A test, a budget or an alert, so it stays fixed.'],
];

function readTopic() {
  try {
    const t = new URLSearchParams(location.search).get('t');
    return (FE_QUESTIONS.find((l) => l.id === t || String(l.n) === t) || FE_QUESTIONS[0]).id;
  } catch { return FE_QUESTIONS[0].id; }
}

function FollowUps({ items, n }) {
  const [open, setOpen] = useState([]);
  const all = open.length === items.length;
  const toggle = (i) => setOpen((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i]));
  return (
    <>
      <div className="fe-fhead">
        <p>Say your own answer out loud first, then open the card.</p>
        <button type="button" className="pb-btn small" onClick={() => setOpen(all ? [] : items.map((_, i) => i))}>{all ? 'Hide all answers' : 'Show all answers'}</button>
      </div>
      <ol className="fe-follow">
        {items.map((f, i) => {
          const on = open.includes(i);
          return (
            <li key={f.q} className={on ? 'on' : ''}>
              <button type="button" onClick={() => toggle(i)} aria-expanded={on} aria-controls={`fu-${n}-${i}`}>
                <span className="fe-fn">{n}.{i + 1}</span>
                <b>{rich(f.q)}</b>
                <em className={`pb-badge ${LEVEL[f.level]}`}>{f.level}</em>
                <i aria-hidden="true">{on ? '−' : '+'}</i>
              </button>
              <AnimatePresence initial={false}>
                {on && (
                  <motion.div id={`fu-${n}-${i}`} className="fe-fbody" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }}>
                    <div>
                      <p className="fe-short">{rich(f.a)}</p>
                      <ul>{f.points.map((p, k) => <li key={k}>{rich(p)}</li>)}</ul>
                      {f.code && <Code code={f.code} />}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ol>
    </>
  );
}

function Question({ q, done, onPass, go }) {
  const Demo = FE_DEMOS[q.id];
  const idx = FE_QUESTIONS.findIndex((l) => l.id === q.id);
  const prev = FE_QUESTIONS[idx - 1]; const next = FE_QUESTIONS[idx + 1];
  const cat = FE_CATS[q.cat];
  return (
    <motion.article key={q.id} className="pbl fel" style={{ '--cc': cat.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <header className="pbl-head">
        <span className="pbl-num">{pad(q.n)}</span>
        <div>
          <span className="pbl-cat">{cat.icon} {cat.label}</span>
          <h2>{q.icon} {q.title}</h2>
          <p className="fe-q">“{q.question}”</p>
        </div>
      </header>

      <section className="pbl-callout">
        <b>🗣️ The short answer, in about a minute</b>
        <p>{rich(q.quick)}</p>
      </section>
      <p className="fe-testing"><b>🕵️ What they are really testing.</b> {rich(q.testing)}</p>

      <section className="pbl-sec">
        <h3><span>🎬</span> See it move</h3>
        <div className="pbl-demo"><Demo /></div>
        <div className="pbl-try">
          <b>Try this</b>
          <ol>{q.tryIt.map((t, i) => <li key={i}>{rich(t)}</li>)}</ol>
        </div>
      </section>

      <section className="pbl-sec">
        <h3><span>💡</span> The detailed explanation</h3>
        {q.explain.map((e, i) => (
          <div key={e.h} className="fe-ex">
            <h4><span>{i + 1}</span>{e.h}</h4>
            <div className="pbl-prose">{e.p.map((p, k) => <p key={k}>{rich(p)}</p>)}</div>
          </div>
        ))}
        <div className="pbl-terms">
          {q.terms.map((t) => <div key={t.t}><b>{t.t}</b><p>{rich(t.d)}</p></div>)}
        </div>
      </section>

      <section className="pbl-sec">
        <h3><span>🪜</span> Your plan, step by step</h3>
        <ol className="pbl-steps">
          {q.steps.map((s, i) => <li key={s.t}><span>{i + 1}</span><div><b>{s.t}</b><p>{rich(s.d)}</p></div></li>)}
        </ol>
      </section>

      <section className="pbl-sec">
        <h3><span>⌨️</span> In code</h3>
        <Code key={q.id} code={q.code} />
      </section>

      <section className="pbl-sec pbl-two">
        <div className="pbl-box use"><h4>✅ What a strong answer includes</h4><ul>{q.good.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
        <div className="pbl-box watch"><h4>🚩 What costs you points</h4><ul>{q.avoid.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
      </section>

      <section className="pbl-sec">
        <h3><span>💬</span> Follow-up questions</h3>
        <FollowUps key={q.id} items={q.follow} n={q.n} />
      </section>

      <section className="pbl-sec">
        <h3><span>🧠</span> Quick check</h3>
        <Quiz key={q.id} lesson={q} passed={done.includes(q.id)} onPass={onPass} />
      </section>

      <nav className="pbl-nav" aria-label="Previous and next question">
        {prev ? <button onClick={() => go(prev.id)}><small>← Previous</small><b>{pad(prev.n)} · {prev.title}</b></button> : <span />}
        {next ? <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{pad(next.n)} · {next.title}</b></button> : <span />}
      </nav>
    </motion.article>
  );
}

export default function Frontend() {
  const [id, setId] = useState(readTopic);
  const [done, setDone] = useState(load);

  const go = useCallback((to) => {
    setId(to);
    try {
      const u = new URL(location.href); u.searchParams.set('ep', 'frontend'); u.searchParams.set('t', String(FE_QUESTIONS.find((l) => l.id === to).n));
      history.replaceState(null, '', u);
    } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('fe-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

  const pass = useCallback((lid) => setDone((d) => { if (d.includes(lid)) return d; const n = [...d, lid]; save(n); return n; }), []);
  const q = FE_QUESTIONS.find((l) => l.id === id);
  const groups = useMemo(() => Object.values(FE_CATS).map((c) => ({ ...c, items: FE_QUESTIONS.filter((l) => l.cat === c.id) })), []);

  useEffect(() => { if (new URLSearchParams(location.search).get('t')) document.getElementById('fe-top')?.scrollIntoView(); }, []);

  return (
    <>
      <section id="frontend" className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🎤 Frontend Interview · 2026</span>
          <h2>{FE_QUESTIONS.length} real-world questions frontend engineers are asked</h2>
          <p>Each one has a <b>short answer</b> you can say out loud, an <b>animated simulator</b>, a <b>detailed explanation</b> with code, and the <b>follow-ups</b> that come next: {FOLLOWS} in total, all answered.</p>
        </motion.div>
        <div className="fe-frame">
          <h3>One structure that fits every question here</h3>
          <ol>{FRAME.map(([ic, t, d]) => <li key={t}><span>{ic}</span><b>{t}</b><small>{d}</small></li>)}</ol>
        </div>
        <div className="pb-progress" role="progressbar" aria-label="Quick checks passed" aria-valuenow={done.length} aria-valuemin={0} aria-valuemax={FE_QUESTIONS.length}>
          <i style={{ width: `${(done.length / FE_QUESTIONS.length) * 100}%` }} />
          <span>{done.length} / {FE_QUESTIONS.length} quick-checks passed</span>
        </div>
        <div className="pb-overview">
          {groups.map((g) => (
            <div key={g.id} className="pb-cat" style={{ '--cc': g.color }}>
              <h3>{g.icon} {g.label}</h3>
              <p>{g.blurb}</p>
              <ul>
                {g.items.map((l) => (
                  <li key={l.id}><button className={l.id === id ? 'on' : ''} onClick={() => go(l.id)}><span>{pad(l.n)}</span>{l.title}{done.includes(l.id) && <em>✓</em>}</button></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section id="fe-top" className="section pb-layout">
        <aside className="pb-index" aria-label="Interview questions">
          {groups.map((g) => (
            <div key={g.id} style={{ '--cc': g.color }}>
              <small>{g.icon} {g.label}</small>
              {g.items.map((l) => <button key={l.id} className={l.id === id ? 'on' : ''} onClick={() => go(l.id)} title={l.question}><span>{pad(l.n)}</span><b>{l.title}</b>{done.includes(l.id) && <em>✓</em>}</button>)}
            </div>
          ))}
        </aside>
        <Question q={q} done={done} onPass={pass} go={go} />
      </section>
    </>
  );
}
