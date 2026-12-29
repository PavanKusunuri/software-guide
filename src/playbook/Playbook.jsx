import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LESSONS, CATS, NEXT_UP } from './content/index.js';
import { DEMOS } from './demos/index.js';
import './playbook.css';

/* tiny inline formatter: **bold**, `code`, *italic* */
export function rich(text) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g).map((p, i) => {
    if (p.startsWith('**')) return <strong key={i}>{rich(p.slice(2, -2))}</strong>;
    if (p.startsWith('`')) return <code key={i}>{p.slice(1, -1)}</code>;
    if (p.startsWith('*') && p.length > 2) return <em key={i}>{rich(p.slice(1, -1))}</em>;
    return p;
  });
}

const load = (key) => { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } };
const save = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* ignore */ } };
const pad = (n) => String(n).padStart(2, '0');

function readTopic(lessons) {
  try {
    const t = new URLSearchParams(location.search).get('t');
    if (!t) return lessons[0].id;
    return (lessons.find((l) => l.id === t || String(l.n) === t) || lessons[0]).id;
  } catch { return lessons[0].id; }
}

export function Quiz({ lesson, onPass, passed }) {
  const [tried, setTried] = useState([]);
  const q = lesson.quiz;
  const solved = tried.includes(q.answer);
  const last = tried[tried.length - 1];
  const choose = (i) => {
    if (solved || tried.includes(i)) return;
    setTried((t) => [...t, i]);
    if (i === q.answer) onPass(lesson.id);
  };
  return (
    <div className="pbl-quiz">
      <p className="pbl-q">{rich(q.q)}</p>
      <div className="pbl-opts">
        {q.options.map((o, i) => {
          const state = tried.includes(i) ? (i === q.answer ? 'right' : 'wrong') : '';
          return <button key={i} className={`pbl-opt ${state}`} onClick={() => choose(i)} disabled={solved && i !== q.answer}><span>{'ABCD'[i]}</span><i className="pbl-opt-t">{rich(o)}</i></button>;
        })}
      </div>
      <AnimatePresence mode="wait">
        {last != null && (
          <motion.p key={tried.length} className={`pbl-why ${solved ? 'ok' : 'bad'}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
            {solved ? <>✅ <b>Correct.</b> {rich(q.why)}</> : '❌ Not quite — have another go.'}
          </motion.p>
        )}
      </AnimatePresence>
      {passed && last == null && <p className="pbl-why ok">✅ You answered this one before — feel free to try again.</p>}
    </div>
  );
}

export function Code({ code }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code.src); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* ignore */ }
  };
  return (
    <div className="pbl-code">
      <div className="pbl-code-head"><span>{code.title}</span><em>{code.lang}</em><button onClick={copy}>{copied ? '✓ copied' : 'Copy'}</button></div>
      <pre><code>{code.src}</code></pre>
    </div>
  );
}

function Lesson({ lesson, lessons, cats, demos, done, onPass, go }) {
  const Demo = demos[lesson.id];
  const idx = lessons.findIndex((l) => l.id === lesson.id);
  const prev = lessons[idx - 1]; const next = lessons[idx + 1];
  const cat = cats[lesson.cat];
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
        {lesson.bad && <div className="pbl-code-pair"><span className="bad">✘ Before</span><Code code={lesson.bad} /><span className="good">✔ After</span></div>}
        <Code code={lesson.code} />
        <p className="pbl-real"><b>🌎 In the real world.</b> {rich(lesson.real)}</p>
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

/* A course = overview + sticky index + lessons. `ep` is the menu id used in the URL.
   Used by the Scaling Playbook and by Full-Stack Skills. */
export function Course({ ep, storageKey, eyebrow, title, intro, lessons, cats, demos, children }) {
  const [id, setId] = useState(() => readTopic(lessons));
  const [done, setDone] = useState(() => load(storageKey));

  const go = useCallback((to) => {
    setId(to);
    try {
      const u = new URL(location.href); u.searchParams.set('ep', ep); u.searchParams.set('t', String(lessons.find((l) => l.id === to).n));
      history.replaceState(null, '', u);
    } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('lesson-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, [ep, lessons]);

  const pass = useCallback((lid) => setDone((d) => { if (d.includes(lid)) return d; const n = [...d, lid]; save(storageKey, n); return n; }), [storageKey]);
  const lesson = lessons.find((l) => l.id === id);
  const groups = useMemo(() => Object.values(cats).map((c) => ({ ...c, items: lessons.filter((l) => l.cat === c.id) })), [cats, lessons]);

  useEffect(() => { const t = new URLSearchParams(location.search).get('t'); if (!t) return; document.getElementById('lesson-top')?.scrollIntoView(); }, []);

  return (
    <>
      <section id={ep} className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">{eyebrow}</span>
          <h2>{title}</h2>
          <p>{intro}</p>
        </motion.div>
        <div className="pb-progress" role="progressbar" aria-valuenow={done.length} aria-valuemin={0} aria-valuemax={lessons.length}>
          <i style={{ width: `${(done.length / lessons.length) * 100}%` }} />
          <span>{done.length} / {lessons.length} quick-checks passed</span>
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
        <Lesson lesson={lesson} lessons={lessons} cats={cats} demos={demos} done={done} onPass={pass} go={go} />
      </section>

      {children}
    </>
  );
}

export default function Playbook() {
  return (
    <Course
      ep="playbook" storageKey="scalelab.playbook.done" eyebrow="📘 Scaling Playbook"
      title={`${LESSONS.length} ideas every backend engineer should be able to draw on a whiteboard`}
      intro={<>Each topic is a short story: <b>the problem</b>, a <b>live simulator</b> you can break, a plain-English <b>explanation</b>, real <b>code</b> and a <b>quick check</b>. Written for developers with a couple of years of experience.</>}
      lessons={LESSONS} cats={CATS} demos={DEMOS}
    >
      <section className="section pb-more">
        <div className="pb-cat wide">
          <h3>＋ and more… <small>coming next</small></h3>
          <p>The playbook keeps growing. Topics on the list:</p>
          <div className="pb-chipcloud">{NEXT_UP.map((t) => <span key={t}>{t}</span>)}</div>
        </div>
      </section>
    </Course>
  );
}
