import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { rich, Quiz, Code } from '../playbook/Playbook.jsx';
import { BASICS, BASICS_BY_ID, GROUPS } from './index.js';
import { BASIC_DEMOS, Stepper } from './demos.jsx';
import { goTo } from './nav.js';
import '../playbook/playbook.css';
import './basics.css';

const KEY = 'scalelab.basics.done';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } };
const pad = (n) => String(n).padStart(2, '0');
const fromUrl = () => { try { return new URLSearchParams(location.search).get('t'); } catch { return null; } };

function Lesson({ lesson, done, onPass, go }) {
  const group = GROUPS.find((g) => g.id === lesson.group);
  const prev = BASICS[lesson.n - 2];
  const next = BASICS[lesson.n];
  const Demo = BASIC_DEMOS[lesson.demo];
  return (
    <motion.article key={lesson.id} className="pbl" style={{ '--cc': group.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      {history.state?.from && <button className="bs-back" onClick={() => history.back()}>← Back to what you were reading</button>}
      <header className="pbl-head">
        <span className="pbl-num">{pad(lesson.n)}</span>
        <div>
          <span className="pbl-cat">{group.icon} {group.label}</span>
          <h2>{lesson.icon} {lesson.title}</h2>
          <p className="pbl-tag">{lesson.q}</p>
        </div>
      </header>

      <section className="pbl-callout">
        <b>🧩 Picture it</b>
        <p>{rich(lesson.like)}</p>
      </section>

      {lesson.sections.map((s) => (
        <section key={s.h} className="pbl-sec">
          <h3>{s.h}</h3>
          <div className="pbl-prose">{s.p?.map((p) => <p key={p}>{rich(p)}</p>)}</div>
          {s.list && <dl className="bs-list">{s.list.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{rich(d)}</dd></div>)}</dl>}
          {s.code && <Code code={s.code} />}
        </section>
      ))}

      {lesson.steps && <section className="pbl-sec"><h3><span>👣</span> Step through it</h3><Stepper steps={lesson.steps} /></section>}
      {Demo && <section className="pbl-sec"><h3><span>🎮</span> Try it</h3><Demo /></section>}

      <section className="pbl-sec">
        <h3><span>👀</span> Where you have already met this</h3>
        <div className="pbl-prose"><p>{rich(lesson.seen)}</p></div>
        <div className="bs-remember"><b>Remember</b><ul>{lesson.remember.map((r) => <li key={r}>{rich(r)}</li>)}</ul></div>
      </section>

      <section className="pbl-sec">
        <h3><span>🧠</span> Quick check</h3>
        <Quiz key={lesson.id} lesson={lesson} passed={done.includes(lesson.id)} onPass={onPass} />
      </section>

      <section className="pbl-sec">
        <h3><span>🚀</span> Now you are ready for</h3>
        <div className="bs-unlocks">
          {lesson.next.map(({ label, ep, ...params }) => <button key={label} className="btn" onClick={() => goTo(ep, params)}>{label} →</button>)}
        </div>
      </section>

      <nav className="pbl-nav">
        {prev ? <button onClick={() => go(prev.id)}><small>← Previous</small><b>{pad(prev.n)} · {prev.short}</b></button> : <span />}
        {next ? <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{pad(next.n)} · {next.short}</b></button> : <span />}
      </nav>
    </motion.article>
  );
}

export default function Basics() {
  const [id, setId] = useState(() => (BASICS_BY_ID[fromUrl()] || BASICS[0]).id);
  const [done, setDone] = useState(load);
  const groups = GROUPS.map((g) => ({ ...g, items: BASICS.filter((l) => l.group === g.id) }));

  const go = useCallback((to) => {
    setId(to);
    try {
      const u = new URL(location.href); u.searchParams.set('ep', 'basics'); u.searchParams.set('t', to);
      history.replaceState(history.state, '', u);
    } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('basics-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

  const pass = useCallback((lid) => setDone((d) => { if (d.includes(lid)) return d; const n = [...d, lid]; save(n); return n; }), []);

  useEffect(() => { if (fromUrl()) document.getElementById('basics-top')?.scrollIntoView(); }, []);

  return (
    <>
      <section className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🌱 Start Here</span>
          <h2>The computer science the other lessons assume</h2>
          <p>For people who build software but never studied it. {BASICS.length} short lessons, each with an everyday picture and a quick check. Read them in order, or jump in when a topic sends you here.</p>
        </motion.div>
        <div className="pb-progress" role="progressbar" aria-valuenow={done.length} aria-valuemin={0} aria-valuemax={BASICS.length}>
          <i style={{ width: `${(done.length / BASICS.length) * 100}%` }} />
          <span>{done.length} / {BASICS.length} quick-checks passed</span>
        </div>
        <div className="pb-overview">
          {groups.map((g) => (
            <div key={g.id} className="pb-cat" style={{ '--cc': g.color }}>
              <h3>{g.icon} {g.label}</h3>
              <p>{g.blurb}</p>
              <ul>
                {g.items.map((l) => (
                  <li key={l.id}><button className={l.id === id ? 'on' : ''} onClick={() => go(l.id)}><span>{pad(l.n)}</span>{l.short}{done.includes(l.id) && <em>✓</em>}</button></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section id="basics-top" className="section pb-layout">
        <aside className="pb-index" aria-label="Start Here lessons">
          {groups.map((g) => (
            <div key={g.id} style={{ '--cc': g.color }}>
              <small>{g.icon} {g.label}</small>
              {g.items.map((l) => <button key={l.id} className={l.id === id ? 'on' : ''} onClick={() => go(l.id)} title={l.title}><span>{pad(l.n)}</span><b>{l.short}</b>{done.includes(l.id) && <em>✓</em>}</button>)}
            </div>
          ))}
        </aside>
        <Lesson lesson={BASICS_BY_ID[id]} done={done} onPass={pass} go={go} />
      </section>
    </>
  );
}
