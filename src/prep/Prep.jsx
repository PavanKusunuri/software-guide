import { useCallback, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { rich, Quiz, Code } from '../playbook/Playbook.jsx';
import '../playbook/playbook.css';
import './prep.css';

const pad = (n) => String(n).padStart(2, '0');
const load = (k) => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

/* Interview questions: click to reveal a model answer */
function Drill({ items }) {
  const [open, setOpen] = useState({});
  return (
    <div className="pr-drill">
      {items.map((it, i) => (
        <div key={i} className={`pr-q ${open[i] ? 'open' : ''}`}>
          <button onClick={() => setOpen((o) => ({ ...o, [i]: !o[i] }))} aria-expanded={!!open[i]}>
            <span>Q{i + 1}</span><b>{rich(it.q)}</b><i>{open[i] ? '–' : '+'}</i>
          </button>
          {open[i] && <div className="pr-a">{rich(it.a)}</div>}
        </div>
      ))}
    </div>
  );
}

function Lesson({ cfg, lesson, done, onPass, go }) {
  const Demo = cfg.demos[lesson.id];
  const idx = cfg.lessons.findIndex((l) => l.id === lesson.id);
  const prev = cfg.lessons[idx - 1]; const next = cfg.lessons[idx + 1];
  const cat = cfg.cats[lesson.cat];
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

      <section className="pbl-callout"><b>🎯 Why interviewers ask</b><p>{rich(lesson.problem)}</p></section>

      {Demo && (
        <section className="pbl-sec">
          <h3><span>🎮</span> Play with it</h3>
          <div className="pbl-demo"><Demo /></div>
          {lesson.tryIt && <div className="pbl-try"><b>Try this</b><ol>{lesson.tryIt.map((t, i) => <li key={i}>{rich(t)}</li>)}</ol></div>}
        </section>
      )}

      <section className="pbl-sec">
        <h3><span>💡</span> The idea</h3>
        <div className="pbl-prose">{lesson.idea.map((p, i) => <p key={i}>{rich(p)}</p>)}</div>
        {lesson.link && <a className="pr-link" href={lesson.link.href} target="_blank" rel="noopener noreferrer">{lesson.link.label} ↗</a>}
        <div className="pbl-terms">{lesson.terms.map((t) => <div key={t.t}><b>{t.t}</b><p>{rich(t.d)}</p></div>)}</div>
      </section>

      <section className="pbl-sec pbl-two">
        <div className="pbl-box use"><h4>🗣️ Say it in one breath</h4><ul>{lesson.say.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
        <div className="pbl-box watch"><h4>⚠️ Common traps</h4><ul>{lesson.watch.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
      </section>

      <section className="pbl-sec">
        <h3><span>⌨️</span> {lesson.code.heading || 'In code'}</h3>
        <Code code={lesson.code} />
      </section>

      <section className="pbl-sec">
        <h3><span>🎤</span> Interview drill <small className="pr-hint">click a question, answer aloud first, then reveal</small></h3>
        <Drill key={lesson.id} items={lesson.drill} />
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

export default function Prep({ cfg }) {
  const KEY = `scalelab.${cfg.id}.done`;
  const [id, setId] = useState(() => {
    try {
      const t = new URLSearchParams(location.search).get('t');
      return (cfg.lessons.find((l) => l.id === t || String(l.n) === t) || cfg.lessons[0]).id;
    } catch { return cfg.lessons[0].id; }
  });
  const [done, setDone] = useState(() => load(KEY));

  const go = useCallback((to) => {
    setId(to);
    try {
      const u = new URL(location.href); u.searchParams.set('ep', cfg.id); u.searchParams.set('t', String(cfg.lessons.find((l) => l.id === to).n));
      history.replaceState(null, '', u);
    } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById(`${cfg.id}-top`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, [cfg]);

  const pass = useCallback((lid) => setDone((d) => { if (d.includes(lid)) return d; const n = [...d, lid]; save(KEY, n); return n; }), [KEY]);
  const lesson = cfg.lessons.find((l) => l.id === id);
  const groups = useMemo(() => Object.entries(cfg.cats).map(([cid, c]) => ({ ...c, id: cid, items: cfg.lessons.filter((l) => l.cat === cid) })), [cfg]);

  return (
    <>
      <section className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">{cfg.eyebrow}</span>
          <h2>{cfg.title}</h2>
          <p>{cfg.intro}</p>
        </motion.div>
        <div className="pb-progress" role="progressbar" aria-valuenow={done.length} aria-valuemin={0} aria-valuemax={cfg.lessons.length}>
          <i style={{ width: `${(done.length / cfg.lessons.length) * 100}%` }} />
          <span>{done.length} / {cfg.lessons.length} quick-checks passed</span>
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

      <section id={`${cfg.id}-top`} className="section pb-layout">
        <aside className="pb-index" aria-label="Topics">
          {groups.map((g) => (
            <div key={g.id} style={{ '--cc': g.color }}>
              <small>{g.icon} {g.label}</small>
              {g.items.map((l) => <button key={l.id} className={l.id === id ? 'on' : ''} onClick={() => go(l.id)} title={l.title}><span>{pad(l.n)}</span><b>{l.title}</b>{done.includes(l.id) && <em>✓</em>}</button>)}
            </div>
          ))}
        </aside>
        <Lesson cfg={cfg} lesson={lesson} done={done} onPass={pass} go={go} />
      </section>
    </>
  );
}
