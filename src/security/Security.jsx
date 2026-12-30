import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { rich, Quiz, Code } from '../playbook/kit.jsx';
import { SEC_LESSONS, SEC_CATS } from './content.js';
import { SEC_DEMOS } from './demos.js';
import Player from '../aws/Scene.jsx';
import { SCENES1 } from './scenes1.js';
import { SCENES2 } from './scenes2.js';
import { SIMS } from './sims/index.js';
import '../playbook/playbook.css';
import '../aws/aws.css';
import './security.css';
import { getParam, replaceItem } from '../nav/routes.js';
import { LessonTitle, PageTitle } from '../components/Heading.jsx';
import LessonList from '../components/LessonList.jsx';
import PlainWords from '../basics/PlainWords.jsx';
import PLAIN from '../basics/plain/security.js';

const SCENES = { ...SCENES1, ...SCENES2 };
// ids match the red/green styles of the shared player
const modesFor = (id) => [
  { id: 'without', label: '💥 Unprotected', scene: SCENES[id].attack },
  { id: 'with', label: '🛡️ Protected', scene: SCENES[id].defend },
];

const KEY = 'scalelab.security.done';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } };
const pad = (n) => String(n).padStart(2, '0');

function readTopic() {
  try {
    const t = getParam('t');
    if (!t) return SEC_LESSONS[0].id;
    return (SEC_LESSONS.find((l) => l.id === t || String(l.n) === t) || SEC_LESSONS[0]).id;
  } catch { return SEC_LESSONS[0].id; }
}

function SecLesson({ lesson, done, onPass, go }) {
  const Demo = SEC_DEMOS[lesson.id];
  const sim = SIMS[lesson.id];
  const idx = SEC_LESSONS.findIndex((l) => l.id === lesson.id);
  const prev = SEC_LESSONS[idx - 1]; const next = SEC_LESSONS[idx + 1];
  const cat = SEC_CATS[lesson.cat];
  return (
    <motion.article key={lesson.id} className="pbl sxl" style={{ '--cc': cat.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <header className="pbl-head">
        <span className="pbl-num">{pad(lesson.n)}</span>
        <div>
          <span className="pbl-cat">{cat.icon} {cat.label}</span>
          <LessonTitle>{lesson.icon} {lesson.title}</LessonTitle>
          <p className="pbl-tag">{lesson.tagline}</p>
        </div>
      </header>

      <PlainWords entry={PLAIN[lesson.id]} />

      <section className="pbl-callout">
        <b>😖 The problem</b>
        <p>{rich(lesson.problem)}</p>
      </section>

      <section className="pbl-sec">
        <h3><span>🎬</span> Watch it happen</h3>
        <Player modes={modesFor(lesson.id)} label={`${lesson.title} animation`} />
      </section>

      <section className="pbl-sec">
        <h3><span>🎯</span> Why you must learn this</h3>
        <div className="pbl-prose">{lesson.why.map((p, i) => <p key={i}>{rich(p)}</p>)}</div>
      </section>

      <section className="pbl-sec">
        <h3><span>💥</span> What happens if it is not handled</h3>
        <div className="sxl-impact">
          {lesson.impact.map((x) => <div key={x.t}><b>{x.t}</b><p>{rich(x.d)}</p></div>)}
        </div>
        <p className="pbl-real sxl-incident"><b>📰 It really happened.</b> {rich(lesson.real)}</p>
      </section>

      {sim && (
        <section className="pbl-sec">
          <h3><span>🔬</span> Look inside: {sim.title}</h3>
          <p className="sm-lead">{sim.lead}</p>
          <div className="pbl-demo"><sim.Sim /></div>
        </section>
      )}

      <section className="pbl-sec">
        <h3><span>🎮</span> Attack it, then defend it</h3>
        <div className="pbl-demo"><Demo /></div>
        <div className="pbl-try">
          <b>Try this</b>
          <ol>{lesson.tryIt.map((t, i) => <li key={i}>{rich(t)}</li>)}</ol>
        </div>
      </section>

      <section className="pbl-sec">
        <h3><span>💡</span> The idea, in plain English</h3>
        <div className="pbl-prose">{lesson.idea.map((p, i) => <p key={i}>{rich(p)}</p>)}</div>
        <div className="pbl-terms">
          {lesson.terms.map((t) => <div key={t.t}><b>{t.t}</b><p>{rich(t.d)}</p></div>)}
        </div>
      </section>

      <section className="pbl-sec">
        <h3><span>⚙️</span> How it plays out</h3>
        <ol className="pbl-steps">
          {lesson.steps.map((s, i) => <li key={s.t}><span>{i + 1}</span><div><b>{rich(s.t)}</b><p>{rich(s.d)}</p></div></li>)}
        </ol>
      </section>

      <section className="pbl-sec pbl-two">
        <div className="pbl-box use"><h4>✅ How to defend</h4><ul>{lesson.defend.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
        <div className="pbl-box watch"><h4>⚠️ Common mistakes</h4><ul>{lesson.mistakes.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
      </section>

      <section className="pbl-sec">
        <h3><span>⌨️</span> In code: vulnerable vs fixed</h3>
        <div className="sxl-codes">
          <div className="sxl-bad"><span className="sxl-tag bad">✘ Vulnerable</span><Code code={lesson.bad} /></div>
          <div className="sxl-good"><span className="sxl-tag good">✔ Fixed</span><Code code={lesson.code} /></div>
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

export default function Security() {
  const [id, setId] = useState(readTopic);
  const [done, setDone] = useState(load);

  const go = useCallback((to) => {
    setId(to);
    try {
      replaceItem('security', to);
    } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('sec-lesson-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

  const pass = useCallback((lid) => setDone((d) => { if (d.includes(lid)) return d; const n = [...d, lid]; save(n); return n; }), []);
  const lesson = SEC_LESSONS.find((l) => l.id === id);
  const groups = useMemo(() => Object.values(SEC_CATS).map((c) => ({ ...c, items: SEC_LESSONS.filter((l) => l.cat === c.id) })), []);

  useEffect(() => { const t = getParam('t'); if (!t) return; document.getElementById('sec-lesson-top')?.scrollIntoView(); }, []);

  return (
    <>
      <section id="security" className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🔐 Cyber Security</span>
          <PageTitle>{SEC_LESSONS.length} security concepts every developer must master</PageTitle>
          <p>Each lesson answers three questions: <b>why does this matter?</b>, <b>what happens if I ignore it?</b> and <b>how do I fix it?</b> You get an animated attack, a live attack-and-defend simulator, vulnerable-vs-fixed code, a real breach and a quick check.</p>
        </motion.div>
        <p className="sx-ethics">🧭 <b>Learn to defend.</b> Every attack shown here is a safe simulation. Only test systems you own or have <b>written permission</b> to test — anything else is illegal.</p>
        <div className="pb-progress" role="progressbar" aria-valuenow={done.length} aria-valuemin={0} aria-valuemax={SEC_LESSONS.length}>
          <i style={{ width: `${(done.length / SEC_LESSONS.length) * 100}%` }} />
          <span>{done.length} / {SEC_LESSONS.length} quick-checks passed</span>
        </div>
        <LessonList count={SEC_LESSONS.length} noun="lessons">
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

      <section id="sec-lesson-top" className="section pb-layout">
        <aside className="pb-index" aria-label="Security topics">
          {groups.map((g) => (
            <div key={g.id} style={{ '--cc': g.color }}>
              <small>{g.icon} {g.label}</small>
              {g.items.map((l) => <button key={l.id} className={l.id === id ? 'on' : ''} onClick={() => go(l.id)} title={l.title}><span>{pad(l.n)}</span><b>{l.title}</b>{done.includes(l.id) && <em>✓</em>}</button>)}
            </div>
          ))}
        </aside>
        <SecLesson lesson={lesson} done={done} onPass={pass} go={go} />
      </section>
    </>
  );
}
