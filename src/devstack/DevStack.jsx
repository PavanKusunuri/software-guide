import { useCallback, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { rich, Quiz, Code } from '../playbook/kit.jsx';
import { ApiLab, API_LABS } from './ApiLabs.jsx';
import { DEV_LESSONS, DEV_CATS, DEV_EP, DEV_ORDER, lessonsOf } from './content.js';
import { Link } from '../nav/NavContext.jsx';
import '../playbook/playbook.css';
import '../security/security.css';
import './devstack.css';
import { getParam, replaceItem } from '../nav/routes.js';
import { LessonTitle, PageTitle } from '../components/Heading.jsx';

const KEY = 'scalelab.devstack.done';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } };
const pad = (n) => String(n).padStart(2, '0');

function readTopic(lessons) {
  try {
    const t = getParam('t');
    if (!t) return lessons[0].id;
    return (lessons.find((l) => l.id === t) || lessons[0]).id;
  } catch { return lessons[0].id; }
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

function DevLesson({ lesson, lessons, done, onPass, go }) {
  const idx = lessons.findIndex((l) => l.id === lesson.id);
  const prev = lessons[idx - 1]; const next = lessons[idx + 1];
  const cat = DEV_CATS[lesson.cat];
  const lab = API_LABS[lesson.id];
  return (
    <motion.article key={lesson.id} className="pbl sxl" style={{ '--cc': cat.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <header className="pbl-head">
        <span className="pbl-num">{pad(idx + 1)}</span>
        <div>
          <span className="pbl-cat">{cat.icon} {cat.label}</span>
          <LessonTitle>{lesson.icon} {lesson.title}</LessonTitle>
          <p className="pbl-tag">{lesson.tagline}</p>
        </div>
      </header>

      <section className="pbl-callout"><b>😖 The problem</b><p>{rich(lesson.problem)}</p></section>

      <section className="pbl-sec">
        <h3><span>🎯</span> Why you must learn this</h3>
        <div className="pbl-prose">{lesson.why.map((p, i) => <p key={i}>{rich(p)}</p>)}</div>
      </section>

      <section className="pbl-sec">
        <h3><span>{lab ? '🧪' : '🎮'}</span> {lab ? 'Interactive lab' : 'Step through it'}</h3>
        {lab && <p className="al-lab-title">{lab.title}</p>}
        <div className="pbl-demo">{lab ? <ApiLab id={lesson.id} /> : <StepDemo key={lesson.id} demo={lesson.demo} />}</div>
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
        {prev ? <button onClick={() => go(prev.id)}><small>← Previous</small><b>{pad(idx)} · {prev.title}</b></button> : <span />}
        {next ? <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{pad(idx + 2)} · {next.title}</b></button> : <span />}
      </nav>
    </motion.article>
  );
}

/* One section per technology (Python, Django, FastAPI, Docker ...). Built from the lessons of one category. */
function DevSection({ ep, cat: catId }) {
  const lessons = useMemo(() => lessonsOf(catId), [catId]);
  const cat = DEV_CATS[catId];
  const [id, setId] = useState(() => readTopic(lessons));
  const [done, setDone] = useState(load);
  const go = useCallback((to) => {
    setId(to);
    try { replaceItem(ep, to); } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('ds-lesson-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, [ep]);
  const pass = useCallback((lid) => setDone((d) => { if (d.includes(lid)) return d; const n = [...d, lid]; save(n); return n; }), []);
  const lesson = lessons.find((l) => l.id === id);
  const passed = lessons.filter((l) => done.includes(l.id)).length;
  return (
    <>
      <section id={ep} className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">{cat.icon} {cat.label}</span>
          <PageTitle>{cat.label}: {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'} interviewers actually ask</PageTitle>
          <p>{cat.blurb} Each lesson has the <b>problem</b>, a <b>step-through tracer or live lab</b> you control, the <b>trap vs the fix</b> in code, an <b>interview angle</b> and a quick check.</p>
        </motion.div>
        <nav className="ds-track" aria-label="Python and backend topics">
          <Link ep="devstack" className="ds-tab all">🗺️ All backend topics</Link>
          {DEV_ORDER.map((c) => <Link key={c} ep={DEV_EP[c]} className={`ds-tab ${c === catId ? 'on' : ''}`}>{DEV_CATS[c].icon} {DEV_CATS[c].label}</Link>)}
        </nav>
        <div className="pb-progress" role="progressbar" aria-valuenow={passed} aria-valuemin={0} aria-valuemax={lessons.length}>
          <i style={{ width: `${(passed / lessons.length) * 100}%` }} />
          <span>{passed} / {lessons.length} quick-checks passed</span>
        </div>
      </section>

      <section id="ds-lesson-top" className="section pb-layout">
        <aside className="pb-index" aria-label={`${cat.label} lessons`}>
          <div style={{ '--cc': cat.color }}>
            <small>{cat.icon} {cat.label}</small>
            {lessons.map((l, i) => <button key={l.id} className={l.id === id ? 'on' : ''} onClick={() => go(l.id)} title={l.title}><span>{pad(i + 1)}</span><b>{l.title}</b>{done.includes(l.id) && <em>✓</em>}</button>)}
          </div>
        </aside>
        <DevLesson key={lesson.id} lesson={lesson} lessons={lessons} done={done} onPass={pass} go={go} />
      </section>
    </>
  );
}

export const Python = () => <DevSection ep="python" cat="python" />;
export const Django = () => <DevSection ep="django" cat="django" />;
export const DjangoRest = () => <DevSection ep="drf" cat="drf" />;
export const FastApi = () => <DevSection ep="fastapi" cat="fastapi" />;
export const Pytest = () => <DevSection ep="pytest" cat="testing" />;
export const RestApi = () => <DevSection ep="restapi" cat="api" />;
export const GraphQl = () => <DevSection ep="graphql" cat="graphql" />;
export const DockerSection = () => <DevSection ep="docker" cat="docker" />;
export const CiCd = () => <DevSection ep="cicd" cat="cicd" />;

/* The hub at /devstack: every backend technology on one page, each with its own lessons. */
export default function DevStack() {
  const [done] = useState(load);
  return (
    <section id="devstack" className="section pb-intro">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">🐍 Python &amp; backend</span>
        <PageTitle>Pick a technology</PageTitle>
        <p>Each one has its own page and lessons, so you can go deep on one thing at a time. {DEV_LESSONS.length} lessons today, and each page is built to grow.</p>
      </motion.div>
      <div className="ds-hub">
        {DEV_ORDER.map((c) => {
          const cat = DEV_CATS[c]; const ls = lessonsOf(c); const ep = DEV_EP[c];
          const n = ls.filter((l) => done.includes(l.id)).length;
          return (
            <article key={c} className="ds-hubcard" style={{ '--cc': cat.color }}>
              <Link ep={ep} className="ds-hubhead"><span aria-hidden="true">{cat.icon}</span><b>{cat.label}</b><em>{ls.length} lessons{n ? ` · ${n} done` : ''}</em></Link>
              <p>{cat.blurb}</p>
              <ol>{ls.map((l) => <li key={l.id}><Link ep={ep} item={l.id}>{l.title}</Link></li>)}</ol>
              <Link ep={ep} className="hm-open">Open {cat.label} →</Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}
