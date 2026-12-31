import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Quiz, rich } from '../playbook/Playbook.jsx';
import { BASICS } from './content.js';
import { BASIC_DEMOS } from './demos.jsx';
import '../playbook/playbook.css';
import './start.css';

const KEY = 'scalelab.start.done';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } };

function readLesson() {
  try {
    const t = Number(new URLSearchParams(location.search).get('t'));
    return (BASICS[t - 1] || BASICS[0]).id;
  } catch { return BASICS[0].id; }
}

export default function StartHere({ onPlaybook }) {
  const [id, setId] = useState(readLesson);
  const [done, setDone] = useState(load);
  const idx = BASICS.findIndex((l) => l.id === id);
  const lesson = BASICS[idx];
  const prev = BASICS[idx - 1];
  const next = BASICS[idx + 1];
  const Play = BASIC_DEMOS[lesson.id];

  const go = useCallback((to) => {
    setId(to);
    try { history.replaceState(null, '', `?ep=start&t=${BASICS.findIndex((l) => l.id === to) + 1}`); } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('lesson-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

  const pass = useCallback((lid) => setDone((d) => { if (d.includes(lid)) return d; const n = [...d, lid]; save(n); return n; }), []);

  useEffect(() => { if (new URLSearchParams(location.search).get('t')) document.getElementById('lesson-top')?.scrollIntoView(); }, []);

  return (
    <>
      <section className="section pb-intro">
        <div className="section-head">
          <span className="eyebrow">🚀 Start here</span>
          <h2>{BASICS.length} basics, no computer science needed</h2>
          <p>The rest of the site assumes you know these. Each one has an <b>everyday comparison</b>, something to <b>try</b>, a short <b>explanation</b> and one <b>question</b>.</p>
        </div>
        <div className="pb-progress" role="progressbar" aria-valuenow={done.length} aria-valuemin={0} aria-valuemax={BASICS.length}>
          <i style={{ width: `${(done.length / BASICS.length) * 100}%` }} />
          <span>{done.length} / {BASICS.length} questions answered</span>
        </div>
      </section>

      <section id="lesson-top" className="section pb-layout sh-layout">
        <aside className="pb-index" aria-label="Basics">
          <div>
            <small>🚀 Basics</small>
            {BASICS.map((l, i) => (
              <button key={l.id} className={l.id === id ? 'on' : ''} onClick={() => go(l.id)} title={l.title}>
                <span>{i + 1}</span><b>{l.title}</b>{done.includes(l.id) && <em>✓</em>}
              </button>
            ))}
          </div>
        </aside>

        <motion.article key={lesson.id} className="pbl" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <header className="pbl-head">
            <span className="pbl-num">{idx + 1}</span>
            <div>
              <span className="pbl-cat">Basics · {idx + 1} of {BASICS.length}</span>
              <h2>{lesson.icon} {lesson.title}</h2>
              <p className="pbl-tag">{lesson.tagline}</p>
            </div>
          </header>

          <section className="pbl-callout">
            <b>🪄 Picture it</b>
            <p>{rich(lesson.analogy)}</p>
          </section>

          <section className="pbl-sec">
            <h3><span>🎮</span> Try it</h3>
            <div className="pbl-demo"><Play /></div>
          </section>

          <section className="pbl-sec">
            <h3><span>💡</span> What is going on</h3>
            <div className="pbl-prose">{lesson.body.map((p) => <p key={p}>{rich(p)}</p>)}</div>
          </section>

          <section className="pbl-sec">
            <h3><span>📖</span> New words</h3>
            <div className="pbl-terms sh-terms">
              {lesson.terms.map((t) => <div key={t.t}><b>{t.t}</b><p>{rich(t.d)}</p></div>)}
            </div>
          </section>

          <section className="pbl-sec">
            <h3><span>🧠</span> Quick check</h3>
            <Quiz key={lesson.id} lesson={lesson} passed={done.includes(lesson.id)} onPass={pass} />
          </section>

          <nav className="pbl-nav">
            {prev ? <button onClick={() => go(prev.id)}><small>← Previous</small><b>{prev.title}</b></button> : <span />}
            {next
              ? <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{next.title}</b></button>
              : <button className="next" onClick={onPlaybook}><small>You’re ready →</small><b>Scaling Playbook, lesson 01</b></button>}
          </nav>
        </motion.article>
      </section>
    </>
  );
}
