import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { rich, Quiz, Code } from './text.jsx';
import { UsedIn } from '../Refs.jsx';
import { LESSONS, CATS, NEXT_UP } from './content/index.js';
import { DEMOS } from './demos/index.js';
import './playbook.css';

const KEY = 'scalelab.playbook.done';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } };
const pad = (n) => String(n).padStart(2, '0');

function readTopic() {
  try {
    const t = new URLSearchParams(location.search).get('t');
    if (!t) return LESSONS[0].id;
    return (LESSONS.find((l) => l.id === t || String(l.n) === t) || LESSONS[0]).id;
  } catch { return LESSONS[0].id; }
}

function Lesson({ lesson, done, onPass, go }) {
  const Demo = DEMOS[lesson.id];
  const idx = LESSONS.findIndex((l) => l.id === lesson.id);
  const prev = LESSONS[idx - 1]; const next = LESSONS[idx + 1];
  const cat = CATS[lesson.cat];
  return (
    <motion.article key={lesson.id} className="pbl" style={{ '--cc': cat.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <header className="pbl-head">
        <span className="pbl-num">{pad(lesson.n)}</span>
        <div>
          <span className="pbl-cat">{cat.icon} {cat.label}</span>
          <h2>{lesson.icon} {lesson.title}</h2>
          <p className="pbl-tag">{lesson.tagline}</p>
        </div>
      </header>

      <section className="pbl-callout">
        <b>😖 The problem</b>
        <p>{rich(lesson.problem)}</p>
      </section>

      <section className="pbl-sec">
        <h3><span>🎮</span> Play with it</h3>
        <div className="pbl-demo"><Demo /></div>
        <div className="pbl-try">
          <b>Try this</b>
          <ol>{lesson.tryIt.map((t, i) => <li key={i}>{rich(t)}</li>)}</ol>
        </div>
      </section>

      <section className="pbl-sec">
        <h3><span>💡</span> The idea</h3>
        <div className="pbl-prose">{lesson.idea.map((p, i) => <p key={i}>{rich(p)}</p>)}</div>
        <div className="pbl-terms">
          {lesson.terms.map((t) => <div key={t.t}><b>{t.t}</b><p>{rich(t.d)}</p></div>)}
        </div>
      </section>

      <section className="pbl-sec">
        <h3><span>⚙️</span> How it works</h3>
        <ol className="pbl-steps">
          {lesson.steps.map((s, i) => <li key={s.t}><span>{i + 1}</span><div><b>{s.t}</b><p>{rich(s.d)}</p></div></li>)}
        </ol>
      </section>

      <section className="pbl-sec pbl-two">
        <div className="pbl-box use"><h4>✅ Use it when</h4><ul>{lesson.use.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
        <div className="pbl-box watch"><h4>⚠️ Watch out for</h4><ul>{lesson.watch.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
      </section>

      <section className="pbl-sec">
        <h3><span>⌨️</span> In code</h3>
        <Code code={lesson.code} />
        <p className="pbl-real"><b>🌎 In the real world.</b> {rich(lesson.real)}</p>
      </section>

      <section className="pbl-sec">
        <h3><span>🧠</span> Quick check</h3>
        <Quiz key={lesson.id} lesson={lesson} passed={done.includes(lesson.id)} onPass={onPass} />
      </section>

      <UsedIn of={`playbook:${lesson.id}`} />

      <nav className="pbl-nav">
        {prev ? <button onClick={() => go(prev.id)}><small>← Previous</small><b>{pad(prev.n)} · {prev.title}</b></button> : <span />}
        {next ? <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{pad(next.n)} · {next.title}</b></button> : <span />}
      </nav>
    </motion.article>
  );
}

export default function Playbook() {
  const [id, setId] = useState(readTopic);
  const [done, setDone] = useState(load);

  const go = useCallback((to) => {
    setId(to);
    try {
      const u = new URL(location.href); u.searchParams.set('ep', 'playbook'); u.searchParams.set('t', String(LESSONS.find((l) => l.id === to).n));
      history.replaceState(null, '', u);
    } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('lesson-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

  const pass = useCallback((lid) => setDone((d) => { if (d.includes(lid)) return d; const n = [...d, lid]; save(n); return n; }), []);
  const lesson = LESSONS.find((l) => l.id === id);
  const groups = useMemo(() => Object.values(CATS).map((c) => ({ ...c, items: LESSONS.filter((l) => l.cat === c.id) })), []);

  useEffect(() => { const t = new URLSearchParams(location.search).get('t'); if (!t) return; document.getElementById('lesson-top')?.scrollIntoView({ behavior: 'instant' }); }, []);

  return (
    <>
      <section id="playbook" className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">📘 Scaling Playbook</span>
          <h2>{LESSONS.length} ideas every backend engineer should be able to draw on a whiteboard</h2>
          <p>Each topic is a short story: <b>the problem</b>, a <b>live simulator</b> you can break, a plain-English <b>explanation</b>, real <b>code</b> and a <b>quick check</b>. Written for developers with a couple of years of experience.</p>
        </motion.div>
        <div className="pb-progress" role="progressbar" aria-valuenow={done.length} aria-valuemin={0} aria-valuemax={LESSONS.length}>
          <i style={{ width: `${(done.length / LESSONS.length) * 100}%` }} />
          <span>{done.length} / {LESSONS.length} quick-checks passed</span>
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

      <section id="lesson-top" className="section pb-layout">
        <aside className="pb-index" aria-label="Topics">
          {groups.map((g) => (
            <div key={g.id} style={{ '--cc': g.color }}>
              <small>{g.icon} {g.label}</small>
              {g.items.map((l) => <button key={l.id} className={l.id === id ? 'on' : ''} onClick={() => go(l.id)} title={l.title}><span>{pad(l.n)}</span><b>{l.title}</b>{done.includes(l.id) && <em>✓</em>}</button>)}
            </div>
          ))}
        </aside>
        <Lesson lesson={lesson} done={done} onPass={pass} go={go} />
      </section>

      <section className="section pb-more">
        <div className="pb-cat wide">
          <h3>＋ and more… <small>coming next</small></h3>
          <p>The playbook keeps growing. Topics on the list:</p>
          <div className="pb-chipcloud">{NEXT_UP.map((t) => <span key={t}>{t}</span>)}</div>
        </div>
      </section>
    </>
  );
}
