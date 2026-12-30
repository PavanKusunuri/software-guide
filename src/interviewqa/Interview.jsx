import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { rich, Quiz, Code } from '../playbook/kit.jsx';
import { IV_LESSONS, IV_CATS } from './content.js';
import { IV_DEMOS } from './demos.jsx';
import { getParam, replaceItem } from '../nav/routes.js';
import { Link } from '../nav/NavContext.jsx';
import '../playbook/playbook.css';
import './qa.css';
import { LessonTitle, PageTitle } from '../components/Heading.jsx';
import LessonList from '../components/LessonList.jsx';

const KEY = 'scalelab.qa.done';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } };
const pad = (n) => String(n).padStart(2, '0');

function readTopic() {
  try {
    const t = getParam('t');
    if (!t) return IV_LESSONS[0].id;
    return (IV_LESSONS.find((l) => l.id === t || String(l.n) === t) || IV_LESSONS[0]).id;
  } catch { return IV_LESSONS[0].id; }
}

function IvLesson({ lesson, done, onPass, go }) {
  const Demo = IV_DEMOS[lesson.id];
  const idx = IV_LESSONS.findIndex((l) => l.id === lesson.id);
  const prev = IV_LESSONS[idx - 1]; const next = IV_LESSONS[idx + 1];
  const cat = IV_CATS[lesson.cat];
  return (
    <motion.article key={lesson.id} className="pbl qal" style={{ '--cc': cat.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <header className="pbl-head">
        <span className="pbl-num">{pad(lesson.n)}</span>
        <div>
          <span className="pbl-cat">{cat.icon} {cat.label}</span>
          <LessonTitle>{lesson.icon} {lesson.title}</LessonTitle>
          <p className="pbl-tag">{lesson.tagline}</p>
        </div>
      </header>

      <section className="pbl-callout">
        <b>🎤 The interview question</b>
        <p>“{lesson.question}”</p>
      </section>

      <section className="pbl-sec">
        <h3><span>⏱️</span> Your 30-second answer</h3>
        <blockquote className="qa-say">{lesson.say}</blockquote>
        <p className="qa-sayhint">Say it in your own words. The shape matters more than the exact wording.</p>
      </section>

      <section className="pbl-sec">
        <h3><span>🎯</span> Why interviewers ask this</h3>
        <div className="pbl-prose">{lesson.why.map((p, i) => <p key={i}>{rich(p)}</p>)}</div>
      </section>

      {Demo && <section className="pbl-sec">
        <h3><span>🎮</span> Try it</h3>
        <div className="pbl-demo"><Demo /></div>
        <div className="pbl-try">
          <b>Try this</b>
          <ol>{lesson.tryIt.map((t, i) => <li key={i}>{rich(t)}</li>)}</ol>
        </div>
      </section>}

      {lesson.deeper && (
        <p className="qa-deeper">📚 <b>Go deeper:</b> {lesson.deeper.map((d, i) => <span key={d.name}>{i > 0 && ' · '}{d.href ? <a href={d.href}>{d.name}</a> : <Link ep={d.ep} item={d.item}>{d.name}</Link>}</span>)}</p>
      )}

      <section className="pbl-sec">
        <h3><span>💡</span> The idea, in plain English</h3>
        <div className="pbl-prose">{lesson.idea.map((p, i) => <p key={i}>{rich(p)}</p>)}</div>
        <div className="pbl-terms">
          {lesson.terms.map((t) => <div key={t.t}><b>{t.t}</b><p>{rich(t.d)}</p></div>)}
        </div>
      </section>

      <section className="pbl-sec">
        <h3><span>⚙️</span> Step by step</h3>
        <ol className="pbl-steps">
          {lesson.steps.map((s, i) => <li key={s.t}><span>{i + 1}</span><div><b>{rich(s.t)}</b><p>{rich(s.d)}</p></div></li>)}
        </ol>
      </section>

      <section className="pbl-sec pbl-two">
        <div className="pbl-box use"><h4>✅ How to use it well</h4><ul>{lesson.use.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
        <div className="pbl-box watch"><h4>⚠️ Watch out for</h4><ul>{lesson.watch.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
      </section>

      <section className="pbl-sec">
        <h3><span>⌨️</span> Code to remember</h3>
        <Code code={lesson.code} />
      </section>

      <section className="pbl-sec">
        <h3><span>🔁</span> Likely follow-up questions</h3>
        <div className="qa-follow">
          {lesson.followUps.map((f) => (
            <details key={f.q}><summary>{f.q}</summary><p>{rich(f.a)}</p></details>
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

export default function InterviewQa() {
  const [id, setId] = useState(readTopic);
  const [done, setDone] = useState(load);

  const go = useCallback((to) => {
    setId(to);
    replaceItem('qa', to);
    requestAnimationFrame(() => document.getElementById('qa-lesson-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

  const pass = useCallback((lid) => setDone((d) => { if (d.includes(lid)) return d; const n = [...d, lid]; save(n); return n; }), []);
  const lesson = IV_LESSONS.find((l) => l.id === id);
  const groups = useMemo(() => Object.values(IV_CATS).map((c) => ({ ...c, items: IV_LESSONS.filter((l) => l.cat === c.id) })), []);

  useEffect(() => { const t = getParam('t'); if (!t) return; document.getElementById('qa-lesson-top')?.scrollIntoView(); }, []);

  return (
    <>
      <section id="interview" className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🎤 Interview Q&amp;A</span>
          <PageTitle>{IV_LESSONS.length} interview questions, answered</PageTitle>
          <p>Each topic gives you the <b>exact question</b>, a <b>30-second answer</b> to say out loud, a live demo so you really understand it, the code to remember and the <b>follow-ups</b> that usually come next.</p>
        </motion.div>
        <div className="pb-progress" role="progressbar" aria-valuenow={done.length} aria-valuemin={0} aria-valuemax={IV_LESSONS.length}>
          <i style={{ width: `${(done.length / IV_LESSONS.length) * 100}%` }} />
          <span>{done.length} / {IV_LESSONS.length} quick-checks passed</span>
        </div>
        <LessonList count={IV_LESSONS.length} noun="questions">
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
        </LessonList>
      </section>

      <section id="qa-lesson-top" className="section pb-layout">
        <aside className="pb-index" aria-label="Interview topics">
          {groups.map((g) => (
            <div key={g.id} style={{ '--cc': g.color }}>
              <small>{g.icon} {g.label}</small>
              {g.items.map((l) => <button key={l.id} className={l.id === id ? 'on' : ''} onClick={() => go(l.id)} title={l.title}><span>{pad(l.n)}</span><b>{l.title}</b>{done.includes(l.id) && <em>✓</em>}</button>)}
            </div>
          ))}
        </aside>
        <IvLesson lesson={lesson} done={done} onPass={pass} go={go} />
      </section>
    </>
  );
}
