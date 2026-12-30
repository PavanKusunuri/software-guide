import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { rich, Quiz, Code } from '../playbook/kit.jsx';
import Sim from './Sim.jsx';
import { LABS as BASE_LABS } from './labs.jsx';
import { LABS_MORE } from './labs2.jsx';
import { CSS_LABS } from './labs3.jsx';
import '../playbook/playbook.css';
import { getParam, replaceItem } from '../nav/routes.js';
import './fund.css';
import './labs3.css';
import { LessonTitle, PageTitle } from '../components/Heading.jsx';
import LessonList from '../components/LessonList.jsx';

const LABS = { ...BASE_LABS, ...LABS_MORE, ...CSS_LABS };
const pad = (n) => String(n).padStart(2, '0');

function Lesson({ track, lesson, done, onPass, go }) {
  const Lab = lesson.lab && LABS[lesson.lab];
  const all = track.lessons;
  const idx = all.findIndex((l) => l.id === lesson.id);
  const prev = all[idx - 1]; const next = all[idx + 1];
  const cat = track.cats[lesson.cat];
  return (
    <motion.article key={lesson.id} className="pbl lnl" style={{ '--cc': cat.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <header className="pbl-head">
        <span className="pbl-num">{pad(lesson.n)}</span>
        <div>
          <span className="pbl-cat">{cat.icon} {cat.label}</span>
          <LessonTitle>{lesson.icon} {lesson.title}</LessonTitle>
          <p className="pbl-tag">{lesson.tagline}</p>
          <div className="lnl-covers" aria-label="Topics covered">{lesson.covers.map((c) => <span key={c}>{c}</span>)}</div>
        </div>
      </header>

      {lesson.definition && <section className="lnl-def"><b>📖 Definition</b><p>{rich(lesson.definition)}</p></section>}

      <section className="pbl-callout"><b>🤔 The problem</b><p>{rich(lesson.problem)}</p></section>

      <section className="pbl-sec">
        <h3><span>🎬</span> Watch it happen</h3>
        <div className="pbl-demo"><Sim sim={lesson.sim} /></div>
      </section>

      {Lab && (
        <section className="pbl-sec">
          <h3><span>🎮</span> Try it live</h3>
          <div className="pbl-demo"><Lab /></div>
        </section>
      )}

      <section className="pbl-sec">
        <h3><span>💡</span> The idea, in plain English</h3>
        <div className="pbl-prose">{lesson.idea.map((p, i) => <p key={i}>{rich(p)}</p>)}</div>
      </section>

      {lesson.realWorld && (
        <section className="lnl-real">
          <b>🌍 Real-world example{lesson.realWorld.title ? `: ${lesson.realWorld.title}` : ''}</b>
          <p>{rich(lesson.realWorld.text || lesson.realWorld)}</p>
          {lesson.realWorld.flow && <ol>{lesson.realWorld.flow.map((f, i) => <li key={i}>{rich(f)}</li>)}</ol>}
        </section>
      )}

      <section className="pbl-sec pbl-two">
        <div className="pbl-box use"><h4>✅ Remember</h4><ul>{lesson.remember.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
        <div className="pbl-box watch"><h4>⚠️ Common mistakes</h4><ul>{lesson.pitfalls.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
      </section>

      <section className="pbl-sec">
        <h3><span>⌨️</span> In code</h3>
        <Code code={lesson.code} />
      </section>

      <section className="pbl-sec">
        <h3><span>🎤</span> Interview questions</h3>
        <div className="lnl-qa">
          {lesson.interview.map((x) => (
            <details key={x.q}><summary>{rich(x.q)}</summary><p>{rich(x.a)}</p>{x.more && <p>{rich(x.more)}</p>}</details>
          ))}
        </div>
      </section>

      <section className="pbl-sec">
        <h3><span>🧠</span> Quick check</h3>
        <Quiz key={lesson.id} lesson={lesson} passed={done.includes(lesson.id)} onPass={onPass} />
      </section>

      <nav className="pbl-nav">
        {prev ? <button onClick={() => go(prev.id)}><small>← Previous</small><b>{pad(prev.n)} · {prev.title}</b></button> : <span />}
        {next ? <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{pad(next.n)} · {next.title}</b></button> : <span />}
      </nav>
    </motion.article>
  );
}

export default function Learn({ track }) {
  const KEY = `scalelab.learn.${track.id}`;
  const lessons = track.lessons;
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
  const initial = () => {
    const t = getParam('t');
    return (lessons.find((l) => l.id === t || String(l.n) === t) || lessons[0]).id;
  };
  const [id, setId] = useState(initial);
  const [done, setDone] = useState(read);

  const go = useCallback((to) => {
    setId(to);
    replaceItem(track.ep, to);
    requestAnimationFrame(() => document.getElementById(`ln-top-${track.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, [lessons, track.id, track.ep]);

  const pass = useCallback((lid) => setDone((d) => {
    if (d.includes(lid)) return d;
    const n = [...d, lid];
    try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* ignore */ }
    return n;
  }), [KEY]);

  const lesson = lessons.find((l) => l.id === id) || lessons[0];
  const groups = useMemo(() => Object.values(track.cats).map((c) => ({ ...c, items: lessons.filter((l) => l.cat === c.id) })), [track, lessons]);
  const covered = useMemo(() => new Set(lessons.flatMap((l) => l.covers)).size, [lessons]);

  useEffect(() => { if (getParam('t')) document.getElementById(`ln-top-${track.id}`)?.scrollIntoView(); }, [track.id]);

  return (
    <>
      <section id={track.id} className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">{track.icon} {track.name}</span>
          <PageTitle>{track.headline}</PageTitle>
          <p>{track.intro}</p>
        </motion.div>
        <p className="ln-stats"><b>{lessons.length}</b> lessons · <b>{covered}</b> concepts · every lesson has an animated step-through, code, interview questions and a quick check</p>
        <div className="pb-progress" role="progressbar" aria-valuenow={done.length} aria-valuemin={0} aria-valuemax={lessons.length}>
          <i style={{ width: `${(done.length / lessons.length) * 100}%` }} />
          <span>{done.length} / {lessons.length} quick-checks passed</span>
        </div>
        <LessonList count={lessons.length} noun="lessons">
          {groups.map((g) => (
            <div key={g.id} className="pb-cat" style={{ '--cc': g.color }}>
              <h3>{g.icon} {g.label}</h3>
              <p>{g.blurb}</p>
              <ul>
                {g.items.map((l) => (
                  <li key={l.id}><button className={l.id === lesson.id ? 'on' : ''} onClick={() => go(l.id)}><span>{pad(l.n)}</span>{l.title}{done.includes(l.id) && <em>✓</em>}</button></li>
                ))}
              </ul>
            </div>
          ))}
        </LessonList>
      </section>

      <section id={`ln-top-${track.id}`} className="section pb-layout">
        <aside className="pb-index" aria-label={`${track.name} topics`}>
          {groups.map((g) => (
            <div key={g.id} style={{ '--cc': g.color }}>
              <small>{g.icon} {g.label}</small>
              {g.items.map((l) => <button key={l.id} className={l.id === lesson.id ? 'on' : ''} onClick={() => go(l.id)} title={l.title}><span>{pad(l.n)}</span><b>{l.title}</b>{done.includes(l.id) && <em>✓</em>}</button>)}
            </div>
          ))}
        </aside>
        <Lesson track={track} lesson={lesson} done={done} onPass={pass} go={go} />
      </section>
    </>
  );
}
