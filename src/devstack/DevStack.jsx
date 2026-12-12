import { useCallback, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { rich, Quiz, Code } from '../playbook/Playbook.jsx';
import { DEV_LESSONS, DEV_CATS } from './content.js';
import '../playbook/playbook.css';
import '../security/security.css';
import './devstack.css';

const KEY = 'scalelab.devstack.done';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } };
const pad = (n) => String(n).padStart(2, '0');

function readTopic() {
  try {
    const t = new URLSearchParams(location.search).get('t');
    if (!t) return DEV_LESSONS[0].id;
    return (DEV_LESSONS.find((l) => l.id === t || String(l.n) === t) || DEV_LESSONS[0]).id;
  } catch { return DEV_LESSONS[0].id; }
}

/* Generic step-through tracer: highlights one code line per frame and shows what the machine "knows" at that moment. */
function StepDemo({ demo }) {
  const [i, setI] = useState(0);
  const f = demo.frames[i];
  const last = demo.frames.length - 1;
  return (
    <div className="ds-demo">
      <div className="ds-demo-title">{demo.title}</div>
      <div className="ds-trace">
        <pre className="ds-lines">
          {demo.code.map((ln, k) => (
            <div key={k} className={k === f.hl ? 'on' : ''}><span>{k + 1}</span>{ln || ' '}</div>
          ))}
        </pre>
        <div className="ds-state">
          <small>Step {i + 1} / {demo.frames.length}</small>
          <p className="ds-note">{rich(f.note)}</p>
          {f.out && <pre className="ds-out">{f.out}</pre>}
        </div>
      </div>
      <div className="ds-ctl">
        <button onClick={() => setI(0)} disabled={i === 0}>⟲ Reset</button>
        <button onClick={() => setI(i - 1)} disabled={i === 0}>← Back</button>
        <button className="primary" onClick={() => setI(i + 1)} disabled={i === last}>Step →</button>
        <input type="range" min={0} max={last} value={i} onChange={(e) => setI(+e.target.value)} aria-label="Step" />
      </div>
    </div>
  );
}

function DevLesson({ lesson, done, onPass, go }) {
  const idx = DEV_LESSONS.findIndex((l) => l.id === lesson.id);
  const prev = DEV_LESSONS[idx - 1]; const next = DEV_LESSONS[idx + 1];
  const cat = DEV_CATS[lesson.cat];
  return (
    <motion.article key={lesson.id} className="pbl sxl" style={{ '--cc': cat.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <header className="pbl-head">
        <span className="pbl-num">{pad(lesson.n)}</span>
        <div>
          <span className="pbl-cat">{cat.icon} {cat.label}</span>
          <h2>{lesson.icon} {lesson.title}</h2>
          <p className="pbl-tag">{lesson.tagline}</p>
        </div>
      </header>

      <section className="pbl-callout"><b>😖 The problem</b><p>{rich(lesson.problem)}</p></section>

      <section className="pbl-sec">
        <h3><span>🎯</span> Why you must learn this</h3>
        <div className="pbl-prose">{lesson.why.map((p, i) => <p key={i}>{rich(p)}</p>)}</div>
      </section>

      <section className="pbl-sec">
        <h3><span>🎮</span> Step through it</h3>
        <div className="pbl-demo"><StepDemo key={lesson.id} demo={lesson.demo} /></div>
        <div className="pbl-try"><b>Try this</b><ol>{lesson.tryIt.map((t, i) => <li key={i}>{rich(t)}</li>)}</ol></div>
      </section>

      <section className="pbl-sec">
        <h3><span>💡</span> The idea, in plain English</h3>
        <div className="pbl-prose">{lesson.idea.map((p, i) => <p key={i}>{rich(p)}</p>)}</div>
        <div className="pbl-terms">{lesson.terms.map((t) => <div key={t.t}><b>{t.t}</b><p>{rich(t.d)}</p></div>)}</div>
      </section>

      <section className="pbl-sec pbl-two">
        <div className="pbl-box use"><h4>✅ Best practice</h4><ul>{lesson.defend.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
        <div className="pbl-box watch"><h4>⚠️ Common mistakes</h4><ul>{lesson.mistakes.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
      </section>

      <section className="pbl-sec">
        <h3><span>⌨️</span> In code: the trap vs the fix</h3>
        <div className="sxl-codes">
          <div className="sxl-bad"><span className="sxl-tag bad">✘ Trap</span><Code code={lesson.bad} /></div>
          <div className="sxl-good"><span className="sxl-tag good">✔ Better</span><Code code={lesson.code} /></div>
        </div>
      </section>

      <section className="pbl-sec">
        <h3><span>🎤</span> Interview angle</h3>
        <div className="pbl-prose"><p>{rich(lesson.interview)}</p></div>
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

export default function DevStack() {
  const [id, setId] = useState(readTopic);
  const [done, setDone] = useState(load);

  const go = useCallback((to) => {
    setId(to);
    try {
      const u = new URL(location.href); u.searchParams.set('ep', 'devstack'); u.searchParams.set('t', String(DEV_LESSONS.find((l) => l.id === to).n));
      history.replaceState(null, '', u);
    } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('ds-lesson-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

  const pass = useCallback((lid) => setDone((d) => { if (d.includes(lid)) return d; const n = [...d, lid]; save(n); return n; }), []);
  const lesson = DEV_LESSONS.find((l) => l.id === id);
  const groups = useMemo(() => Object.values(DEV_CATS).map((c) => ({ ...c, items: DEV_LESSONS.filter((l) => l.cat === c.id) })), []);

  return (
    <>
      <section id="devstack" className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🐍 Python · Django · FastAPI · Docker · CI/CD</span>
          <h2>{DEV_LESSONS.length} backend concepts interviewers actually ask</h2>
          <p>Each lesson has the <b>problem</b>, a <b>step-through tracer</b> you control, the <b>trap vs the fix</b> in code, an <b>interview angle</b> and a quick check.</p>
        </motion.div>
        <div className="pb-progress" role="progressbar" aria-valuenow={done.length} aria-valuemin={0} aria-valuemax={DEV_LESSONS.length}>
          <i style={{ width: `${(done.length / DEV_LESSONS.length) * 100}%` }} />
          <span>{done.length} / {DEV_LESSONS.length} quick-checks passed</span>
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

      <section id="ds-lesson-top" className="section pb-layout">
        <aside className="pb-index" aria-label="Dev stack topics">
          {groups.map((g) => (
            <div key={g.id} style={{ '--cc': g.color }}>
              <small>{g.icon} {g.label}</small>
              {g.items.map((l) => <button key={l.id} className={l.id === id ? 'on' : ''} onClick={() => go(l.id)} title={l.title}><span>{pad(l.n)}</span><b>{l.title}</b>{done.includes(l.id) && <em>✓</em>}</button>)}
            </div>
          ))}
        </aside>
        <DevLesson lesson={lesson} done={done} onPass={pass} go={go} />
      </section>
    </>
  );
}
