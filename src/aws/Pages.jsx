/* The two pages that are not about a single service: the basics, and "which should I pick?". */
import { motion } from 'framer-motion';
import { TOPICS } from './content/index.js';
import { CHOOSE } from './content/choose.js';
import { WORDS, ZONE_STORY, BASICS_QUIZ } from './content/basics.js';
import Player from './Scene.jsx';
import { Quiz } from '../playbook/Playbook.jsx';

const nameOf = (id) => TOPICS.find((t) => t.id === id)?.name;

export const PAGES = [
  { id: 'basics', icon: '🔰', name: 'Basics' },
  { id: 'choose', icon: '⚖️', name: 'Which one?' },
];

/* The site menu is sticky and its height changes with the screen width, so measure it at each jump. */
export function scrollToPick(group) {
  const el = document.getElementById(`aws-pick-${group}`);
  if (!el) return;
  el.style.scrollMarginTop = `${(document.querySelector('.menu')?.offsetHeight || 0) + 24}px`;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function Page({ color, icon, kicker, title, tag, children }) {
  return (
    <motion.article className="pbl" style={{ '--cc': color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <header className="pbl-head">
        <span className="pbl-num" aria-hidden="true">{icon}</span>
        <div>
          <span className="pbl-cat">{kicker}</span>
          <h2>{title}</h2>
          <p className="pbl-tag">{tag}</p>
        </div>
      </header>
      {children}
    </motion.article>
  );
}

export function Basics({ done, onPass, go }) {
  const modes = [
    { id: 'without', label: '😖 One zone', scene: ZONE_STORY.without },
    { id: 'with', label: '✅ Two zones', scene: ZONE_STORY.with },
  ];
  return (
    <Page color="#ff9f43" icon="🔰" kicker="Start here" title="Words you need first" tag="Eight ideas that the service topics take for granted.">
      <div className="aws-words">
        {WORDS.map((w) => (
          <div key={w.word} className="aws-word">
            <h3><span aria-hidden="true">{w.icon}</span> {w.word}</h3>
            <p>{w.plain}</p>
            <p className="aws-like"><b>Like:</b> {w.like}</p>
            <button className="aws-link" onClick={() => go(w.to)}>See it in {nameOf(w.to)} →</button>
          </div>
        ))}
      </div>

      <section className="pbl-sec">
        <h3><span>🎬</span> Why a Region has several zones</h3>
        <div className="pbl-demo">
          <Player modes={modes} label="One Availability Zone compared with two" />
        </div>
      </section>

      <section className="pbl-sec">
        <h3><span>🧠</span> Quick check</h3>
        <Quiz lesson={BASICS_QUIZ} passed={done.includes(BASICS_QUIZ.id)} onPass={onPass} />
      </section>

      <nav className="pbl-nav">
        <span />
        <button className="next" onClick={() => go(TOPICS[0].id)}><small>Next →</small><b>01 · {TOPICS[0].name}</b></button>
      </nav>
    </Page>
  );
}

export function Choose({ go }) {
  const last = TOPICS[TOPICS.length - 1];
  return (
    <Page color="#4cc9f0" icon="⚖️" kicker="Compare" title="Which service should I pick?" tag="Services that look alike, side by side.">
      <div className="aws-jumps">
        {CHOOSE.map((g) => (
          <button key={g.id} onClick={() => scrollToPick(g.id)}><b>{g.icon} {g.title}</b><small>{g.short}</small></button>
        ))}
      </div>
      <p className="aws-hint">These are starting points for a typical case. Cost, limits and your team’s experience can change the answer.</p>

      {CHOOSE.map((g) => (
        <section key={g.id} id={`aws-pick-${g.id}`} className="pbl-sec aws-pick">
          <h3><span>{g.icon}</span> {g.title}</h3>
          <p className="aws-lead">Ask these in order and stop at the first <b>yes</b>.</p>
          <ol className="aws-steps">
            {g.steps.map((s) => (
              <li key={s.ask}>
                <span>{s.ask}</span>
                {s.to ? <button className="aws-link" onClick={() => go(s.to)}>{s.then}</button> : <b>{s.then}</b>}
              </li>
            ))}
          </ol>
          <div className="aws-options">
            {g.options.map((o) => (
              <div key={o.name} className="aws-option">
                <h4><button className="aws-link" onClick={() => go(o.to)}>{o.name} →</button></h4>
                <p>{o.what}</p>
                <dl>
                  <dt>Example</dt><dd>{o.example}</dd>
                  <dt>You look after</dt><dd>{o.you}</dd>
                  <dt>You pay</dt><dd>{o.pay}</dd>
                </dl>
              </div>
            ))}
          </div>
          <p className="aws-hint">💡 {g.note}</p>
        </section>
      ))}

      <nav className="pbl-nav">
        <button onClick={() => go(last.id)}><small>← Previous</small><b>{last.n} · {last.name}</b></button>
      </nav>
    </Page>
  );
}
