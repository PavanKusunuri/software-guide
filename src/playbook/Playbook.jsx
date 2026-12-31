import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { LESSONS, CATS, NEXT_UP } from './content/index.js';
import { DEMOS } from './demos/index.js';
import { rich, Quiz, Code } from './kit.jsx';
import './playbook.css';
import '../learn/learn.css';
import { getParam, replaceItem } from '../nav/routes.js';
import { LessonTitle, PageTitle } from '../components/Heading.jsx';
import LessonList from '../components/LessonList.jsx';
import { Link } from '../nav/NavContext.jsx';
import { RELATED } from 'virtual:site-related';
import PlainWords from '../basics/PlainWords.jsx';
import PLAIN from '../basics/plain/playbook.js';

/* Interviewer follow-up questions with a revealable answer (own copy to avoid an import cycle with learn/parts). */
function FollowUps({ items }) {
  const [open, setOpen] = useState(null);
  return (
    <div className="ln-follow">
      {items.map((f, i) => (
        <div key={i} className={`ln-reveal ${open === i ? 'open' : ''}`}>
          <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}><span className="q">{f.q}</span><i aria-hidden="true">{open === i ? '−' : '+'}</i></button>
          {open === i ? <div className="a"><p>{rich(f.hint)}</p>{f.more && <p>{rich(f.more)}</p>}</div> : <small>Show the answer</small>}
        </div>
      ))}
    </div>
  );
}

const KEY = 'scalelab.playbook.done';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } };
const pad = (n) => String(n).padStart(2, '0');

function readTopic() {
  try {
    const t = getParam('t');
    if (!t) return LESSONS[0].id;
    return (LESSONS.find((l) => l.id === t || String(l.n) === t) || LESSONS[0]).id;
  } catch { return LESSONS[0].id; }
}

/* Neighbours from the same topic, and the design problems that use this idea. */
function Related({ lesson, skip }) {
  const lessons = LESSONS.filter((l) => l.cat === lesson.cat && l.id !== lesson.id && !skip.includes(l.id))
    .sort((a, b) => Math.abs(a.n - lesson.n) - Math.abs(b.n - lesson.n)).slice(0, 4);
  const problems = (RELATED[lesson.id] || []).slice(0, 4);
  if (!lessons.length && !problems.length) return null;
  return (
    <section className="pbl-sec pbl-related" aria-label="Related">
      {lessons.length > 0 && <div><h3>Related lessons</h3><ul>{lessons.map((l) => <li key={l.id}><Link ep="playbook" item={l.id}>{l.icon} {l.title}</Link></li>)}</ul></div>}
      {problems.length > 0 && <div><h3>Used in these design problems</h3><ul>{problems.map(([id, title]) => <li key={id}><Link ep="problems" item={id}>{title}</Link></li>)}</ul></div>}
    </section>
  );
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
          {lesson.terms.map((t) => <div key={t.t}><b>{t.t}</b><p>{rich(t.d)}</p>{t.more && <p>{rich(t.more)}</p>}</div>)}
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

      {lesson.followups?.length > 0 && (
        <section className="pbl-sec">
          <h3><span>🔁</span> Likely follow-up questions</h3>
          <p className="pbl-real">Interviewers rarely stop at the first answer. Try answering each aloud before opening the answer.</p>
          <FollowUps key={lesson.id} items={lesson.followups} />
        </section>
      )}

      <section className="pbl-sec">
        <h3><span>🧠</span> Quick check</h3>
        <Quiz key={lesson.id} lesson={lesson} passed={done.includes(lesson.id)} onPass={onPass} />
      </section>

      <Related lesson={lesson} skip={[prev?.id, next?.id]} />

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
      replaceItem('playbook', to);
    } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('lesson-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

  const pass = useCallback((lid) => setDone((d) => { if (d.includes(lid)) return d; const n = [...d, lid]; save(n); return n; }), []);
  const lesson = LESSONS.find((l) => l.id === id);
  const groups = useMemo(() => Object.values(CATS).map((c) => ({ ...c, items: LESSONS.filter((l) => l.cat === c.id),
    also: (c.related || []).map((r) => LESSONS.find((l) => l.id === r)),
  })), []);

  useEffect(() => { const t = getParam('t'); if (!t) return; document.getElementById('lesson-top')?.scrollIntoView(); }, []);

  return (
    <>
      <section id="playbook" className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">📘 Scaling Playbook</span>
          <PageTitle>{LESSONS.length} ideas every backend engineer should be able to draw on a whiteboard</PageTitle>
          <p>Each topic is a short story: <b>the problem</b>, a <b>live simulator</b> you can break, a plain-English <b>explanation</b>, real <b>code</b> and a <b>quick check</b>. No computer science degree needed: each topic opens <b>in plain words</b>, and dotted words explain themselves when tapped.</p>
        </motion.div>
        <div className="pb-progress" role="progressbar" aria-valuenow={done.length} aria-valuemin={0} aria-valuemax={LESSONS.length}>
          <i style={{ width: `${(done.length / LESSONS.length) * 100}%` }} />
          <span>{done.length} / {LESSONS.length} quick-checks passed</span>
        </div>
        <LessonList count={LESSONS.length} noun="lessons">
          {groups.map((g) => (
            <div key={g.id} className="pb-cat" style={{ '--cc': g.color }}>
              <h3>{g.icon} {g.label}</h3>
              <p>{g.blurb}</p>
              <ul>
                {g.items.map((l) => (
                  <li key={l.id}><button className={l.id === id ? 'on' : ''} onClick={() => go(l.id)}><span>{pad(l.n)}</span>{l.title}{done.includes(l.id) && <em>✓</em>}</button></li>
                ))}
              </ul>
              {g.also.length > 0 && (
                <div className="pb-also">
                  <small>Also speeds things up</small>
                  {g.also.map((l) => <button key={l.id} onClick={() => go(l.id)}>{l.icon} {l.title}</button>)}
                </div>
              )}
            </div>
          ))}
        </LessonList>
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

      {NEXT_UP.length > 0 && (
        <section className="section pb-more">
          <div className="pb-cat wide">
            <h3>＋ and more… <small>coming next</small></h3>
            <p>The playbook keeps growing. Topics on the list:</p>
            <div className="pb-chipcloud">{NEXT_UP.map((t) => <span key={t}>{t}</span>)}</div>
          </div>
        </section>
      )}
    </>
  );
}
