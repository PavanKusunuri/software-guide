import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { QUESTIONS, Q_BY_ID, QCATS, FRAMEWORK, TIPS, lessonLink } from './index.js';
import Drill from './Drill.jsx';
import StoryBuilder from './StoryBuilder.jsx';
import '../playbook/playbook.css';
import '../patterns/patterns.css';
import './interview.css';

/* inline formatter: **bold**, `code` */
function rich(text) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((p, i) => {
    if (p.startsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith('`')) return <code key={i}>{p.slice(1, -1)}</code>;
    return p;
  });
}

const pad = (n) => String(n).padStart(2, '0');

function readParam() {
  try { return Q_BY_ID[new URLSearchParams(location.search).get('i')]?.id ?? null; } catch { return null; }
}

function Code({ code }) {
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

function Question({ q, go }) {
  const idx = QUESTIONS.findIndex((x) => x.id === q.id);
  const prev = QUESTIONS[idx - 1]; const next = QUESTIONS[idx + 1];
  const cat = QCATS[q.cat];
  const links = q.links.map(lessonLink).filter(Boolean);
  return (
    <motion.article className="pbl" style={{ '--cc': cat.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <header className="pbl-head">
        <span className="pbl-num">{pad(q.n)}</span>
        <div>
          <span className="pbl-cat">{cat.icon} {cat.label}</span>
          <h2>{q.icon} {q.title}</h2>
        </div>
      </header>
      <p className="iv-aka"><b>Also asked as:</b> {q.aka.map((a) => <span key={a}>{a}</span>)}</p>

      <section className="pbl-callout">
        <b>🎯 What they are really testing</b>
        <p>{rich(q.tests)}</p>
      </section>

      <section className="pbl-sec">
        <h3><span>⏱️</span> The 30-second answer</h3>
        <p className="iv-short">{rich(q.short)}</p>
      </section>

      <section className="pbl-sec">
        <h3><span>🪜</span> The full answer, step by step</h3>
        <ol className="iv-steps">
          {q.steps.map((s, i) => <li key={s.t}><span>{i + 1}</span><div><b>{s.t}</b><p>{rich(s.d)}</p></div></li>)}
        </ol>
      </section>

      {q.drill && (
        <section className="pbl-sec">
          <h3><span>🎮</span> Your turn</h3>
          <Drill drill={q.drill} />
        </section>
      )}

      {q.clues && (
        <section className="pbl-sec">
          <h3><span>🔎</span> Clue finder</h3>
          <div className="iv-clues" role="table" aria-label="Clues and what they suggest">
            <div role="row" className="head"><span role="columnheader">You see</span><span role="columnheader">It suggests</span><span role="columnheader">{q.cat === 'security' ? 'Best defence' : 'Check'}</span></div>
            {q.clues.map(([see, means, check]) => (
              <div role="row" key={see}><b role="cell">{rich(see)}</b><span role="cell">{rich(means)}</span><span role="cell">{rich(check)}</span></div>
            ))}
          </div>
        </section>
      )}

      {q.code && (
        <section className="pbl-sec">
          <h3><span>⌨️</span> Show that you have done it</h3>
          <Code code={q.code} />
        </section>
      )}

      <section className="pbl-sec">
        <h3><span>⚖️</span> Weak answer, strong answer</h3>
        <div className="pbl-two">
          <div className="pbl-box iv-weak"><h4>👎 Weak</h4><p>{q.weak}</p><p className="iv-why">{q.weakWhy}</p></div>
          <div className="pbl-box use"><h4>👍 Strong</h4><p>{q.strong}</p>{q.strongNote && <p className="iv-why">{q.strongNote}</p>}</div>
        </div>
      </section>

      {q.star && (
        <section className="pbl-sec">
          <h3><span>✍️</span> Build your own story</h3>
          <StoryBuilder id={q.id} />
        </section>
      )}

      <section className="pbl-sec">
        <h3><span>↪️</span> Follow-up questions</h3>
        <p className="dp-sub">Answer each one out loud before you open it.</p>
        <div className="iv-follow">
          {q.follow.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{rich(f.a)}</p></details>)}
        </div>
      </section>

      {links.length > 0 && (
        <section className="pbl-sec">
          <h3><span>🔗</span> Learn the ideas behind it</h3>
          <div className="iv-links">{links.map((l) => <a key={l.href} href={l.href}>{l.icon} {l.title}</a>)}</div>
        </section>
      )}

      <nav className="pbl-nav" aria-label="Previous and next question">
        {prev ? <button onClick={() => go(prev.id)}><small>← Previous</small><b>{pad(prev.n)} · {prev.title}</b></button> : <span />}
        {next ? <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{pad(next.n)} · {next.title}</b></button> : <span />}
      </nav>
    </motion.article>
  );
}

export default function Interview() {
  const [id, setId] = useState(() => readParam() ?? QUESTIONS[0].id);
  const groups = useMemo(() => Object.values(QCATS).map((c) => ({ ...c, items: QUESTIONS.filter((q) => q.cat === c.id) })), []);

  const go = useCallback((to) => {
    setId(to);
    try {
      const u = new URL(location.href); u.searchParams.set('ep', 'interview'); u.searchParams.set('i', to);
      history.replaceState(null, '', u);
    } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('question-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

  // A shared link opens at the question, not at the hero
  useEffect(() => { if (readParam()) document.getElementById('question-top')?.scrollIntoView(); }, []);

  return (
    <>
      <section id="interview" className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🎤 Interview Questions</span>
          <h2>“What would you do if…?”</h2>
          <p>{QUESTIONS.length} scenario questions with a short answer to say first, the full reasoning, and situations to practise on.</p>
        </motion.div>

        <h3 className="dp-h">🧭 One structure for every “it is broken” question</h3>
        <ol className="iv-frame">
          {FRAMEWORK.map((f, i) => <li key={f.t}><span>{i + 1}</span><b>{f.t}</b><p>{f.d}</p></li>)}
        </ol>

        <h3 className="dp-h">📚 All questions</h3>
        <div className="pb-overview">
          {groups.map((g) => (
            <div key={g.id} className="pb-cat" style={{ '--cc': g.color }}>
              <h3>{g.icon} {g.label}</h3>
              <p>{g.blurb}</p>
              <ul>{g.items.map((q) => <li key={q.id}><button className={q.id === id ? 'on' : ''} onClick={() => go(q.id)}><span>{pad(q.n)}</span>{q.title}</button></li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section id="question-top" className="section pb-layout">
        <aside className="pb-index" aria-label="Questions">
          {groups.map((g) => (
            <div key={g.id} style={{ '--cc': g.color }}>
              <small>{g.icon} {g.label}</small>
              {g.items.map((q) => <button key={q.id} className={q.id === id ? 'on' : ''} onClick={() => go(q.id)} title={q.title} aria-label={q.title}><span>{pad(q.n)}</span><b>{q.title}</b></button>)}
            </div>
          ))}
        </aside>
        <Question key={id} q={Q_BY_ID[id]} go={go} />
      </section>

      <section className="section">
        <h3 className="dp-h">💬 In the room</h3>
        <div className="dp-principles">
          {TIPS.map((t, i) => <div key={t.t}><span>{i + 1}</span><div><b>{t.t}</b><p>{t.d}</p></div></div>)}
        </div>
      </section>
    </>
  );
}
