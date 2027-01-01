import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { rich, Quiz, Code } from '../playbook/Playbook.jsx';
import { IV_LESSONS, IV_CATS } from './content/index.js';
import { IV_DEMOS } from './demos/index.js';
import '../playbook/playbook.css';
import './interview.css';

const KEY = 'scalelab.interview.done';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } };
const pad = (n) => String(n).padStart(2, '0');

function readTopic() {
  try {
    const t = new URLSearchParams(location.search).get('t');
    if (!t) return IV_LESSONS[0].id;
    return (IV_LESSONS.find((l) => l.id === t || String(l.n) === t) || IV_LESSONS[0]).id;
  } catch { return IV_LESSONS[0].id; }
}

function Example({ ex }) {
  return (
    <div className="iv-example">
      <h4>{ex.title}</h4>
      {ex.intro && <p>{rich(ex.intro)}</p>}
      {ex.table && (
        <div className="iv-scroll">
          <table className="pb-table iv-extable">
            <thead><tr>{ex.table.head.map((h) => <th key={h}>{rich(h)}</th>)}</tr></thead>
            <tbody>{ex.table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{rich(c)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
      {ex.outro && <p>{rich(ex.outro)}</p>}
    </div>
  );
}

function Lesson({ lesson, done, onPass, go }) {
  const Demo = IV_DEMOS[lesson.id];
  const idx = IV_LESSONS.findIndex((l) => l.id === lesson.id);
  const prev = IV_LESSONS[idx - 1]; const next = IV_LESSONS[idx + 1];
  const cat = IV_CATS[lesson.cat];
  return (
    <motion.article key={lesson.id} className="pbl ivl" style={{ '--cc': cat.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <header className="pbl-head">
        <span className="pbl-num">{pad(lesson.n)}</span>
        <div>
          <span className="pbl-cat">{cat.icon} {cat.label}</span>
          <h2>{lesson.icon} {lesson.title}</h2>
          <p className="pbl-tag">{lesson.tagline}</p>
        </div>
      </header>

      <section className="pbl-callout">
        <b>🎤 How it gets asked</b>
        <ul className="iv-asked">{lesson.asked.map((q) => <li key={q}>{rich(q)}</li>)}</ul>
      </section>

      <section className="pbl-sec">
        <h3><span>⏱️</span> The 30-second answer</h3>
        <p className="iv-short">{rich(lesson.short)}</p>
      </section>

      <section className="pbl-sec">
        <h3><span>💡</span> The full explanation</h3>
        <div className="pbl-prose">{lesson.idea.map((p, i) => <p key={i}>{rich(p)}</p>)}</div>
        <div className="pbl-terms">
          {lesson.terms.map((t) => <div key={t.t}><b>{t.t}</b><p>{rich(t.d)}</p></div>)}
        </div>
      </section>

      <section className="pbl-sec">
        <h3><span>🔍</span> Worked example</h3>
        <Example ex={lesson.example} />
      </section>

      {lesson.steps && (
        <section className="pbl-sec">
          <h3><span>⚙️</span> {lesson.stepsTitle || 'Step by step'}</h3>
          <ol className="pbl-steps">
            {lesson.steps.map((s, i) => <li key={s.t}><span>{i + 1}</span><div><b>{s.t}</b><p>{rich(s.d)}</p></div></li>)}
          </ol>
        </section>
      )}

      <section className="pbl-sec">
        <h3><span>🎮</span> Play with it</h3>
        <div className="pbl-demo"><Demo go={go} /></div>
        <div className="pbl-try">
          <b>Try this</b>
          <ol>{lesson.tryIt.map((t, i) => <li key={i}>{rich(t)}</li>)}</ol>
        </div>
      </section>

      {lesson.code && (
        <section className="pbl-sec">
          <h3><span>⌨️</span> In code</h3>
          <Code code={lesson.code} />
        </section>
      )}

      <section className="pbl-sec pbl-two">
        <div className="pbl-box use"><h4>✅ What a strong answer includes</h4><ul>{lesson.strong.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
        <div className="pbl-box watch"><h4>⚠️ Where candidates slip</h4><ul>{lesson.mistakes.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
      </section>

      <section className="pbl-sec">
        <h3><span>🔁</span> Likely follow-ups</h3>
        <p className="pb-hintline iv-followhint">Answer out loud first, then open it to compare.</p>
        <div className="iv-follow">
          {lesson.follow.map((f) => <details key={f.q}><summary>{rich(f.q)}</summary><p>{rich(f.a)}</p></details>)}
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

export default function Interview() {
  const [id, setId] = useState(readTopic);
  const [done, setDone] = useState(load);

  const go = useCallback((to) => {
    setId(to);
    try {
      const u = new URL(location.href); u.searchParams.set('ep', 'interview'); u.searchParams.set('t', String(IV_LESSONS.find((l) => l.id === to).n));
      history.replaceState(null, '', u);
    } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('iv-lesson-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

  const pass = useCallback((lid) => setDone((d) => { if (d.includes(lid)) return d; const n = [...d, lid]; save(n); return n; }), []);
  const lesson = IV_LESSONS.find((l) => l.id === id);
  const groups = useMemo(() => Object.values(IV_CATS).map((c) => ({ ...c, items: IV_LESSONS.filter((l) => l.cat === c.id) })), []);

  useEffect(() => { const t = new URLSearchParams(location.search).get('t'); if (!t) return; document.getElementById('iv-lesson-top')?.scrollIntoView(); }, []);

  return (
    <>
      <section id="interview" className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🎯 Interview Prep</span>
          <h2>{IV_LESSONS.length} topics interviewers keep coming back to</h2>
          <p>Each one gives you a <b>30-second answer</b> to say out loud, the <b>full explanation</b> behind it, a <b>worked example</b>, something to <b>play with</b>, and the <b>follow-up questions</b> that usually come next.</p>
        </motion.div>
        <div className="pb-progress" role="progressbar" aria-label="Quick-checks passed" aria-valuenow={done.length} aria-valuemin={0} aria-valuemax={IV_LESSONS.length}>
          <i style={{ width: `${(done.length / IV_LESSONS.length) * 100}%` }} />
          <span>{done.length} / {IV_LESSONS.length} quick-checks passed</span>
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

      <section id="iv-lesson-top" className="section pb-layout">
        <aside className="pb-index" aria-label="Interview topics">
          {groups.map((g) => (
            <div key={g.id} style={{ '--cc': g.color }}>
              <small>{g.icon} {g.label}</small>
              {g.items.map((l) => <button key={l.id} className={l.id === id ? 'on' : ''} onClick={() => go(l.id)} title={l.title}><span>{pad(l.n)}</span><b>{l.title}</b>{done.includes(l.id) && <em>✓</em>}</button>)}
            </div>
          ))}
        </aside>
        <Lesson lesson={lesson} done={done} onPass={pass} go={go} />
      </section>
    </>
  );
}
