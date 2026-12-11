import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Player from '../arch/engine.jsx';
import { callstack, microtask, macrotask } from './scenes/loopScenes.jsx';
import events from './scenes/events.jsx';
import { modules, streams, workers, errors } from './scenes/core.jsx';
import middleware from './scenes/middleware.jsx';
import jwt from './scenes/jwt.jsx';
import cors from './scenes/cors.jsx';
import microservices from './scenes/microservices.jsx';
import { GROUPS, TOPICS, ORDER } from './content.js';
import '../playbook/playbook.css';
import '../arch/arch.css';
import FlowLab from './flow/FlowLab.jsx';
import './node.css';

const SCENES = { callstack, microtask, macrotask, events, modules, streams, workers, errors, middleware, jwt, cors, microservices };
const bold = (text) => text.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : p));
const byId = (id) => TOPICS.find((t) => t.id === id);

const readTopic = () => {
  try {
    const t = new URLSearchParams(location.search).get('n');
    return byId(t) ? t : TOPICS[0].id;
  } catch { return TOPICS[0].id; }
};

function Terminal({ lines, title = 'output' }) {
  return (
    <div className="nd-term" role="group" aria-label="Program output">
      <div className="nd-term-head"><i /><i /><i /><span>{title}</span></div>
      <ol>
        {lines.map((l, i) => (
          <motion.li key={`${i}-${l}`} initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.09 }}>
            <span>{l}</span>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}

function CodeCard({ title, src, out, note }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    try {
      navigator.clipboard?.writeText(src);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch { /* ignore */ }
  };
  return (
    <div className="nd-code">
      <div className="pbl-code">
        <div className="pbl-code-head"><em>JavaScript</em> {title}<button onClick={copy}>{copied ? 'Copied ✓' : 'Copy'}</button></div>
        <pre><code>{src}</code></pre>
      </div>
      {out && <Terminal lines={out} />}
      {note && <p className="nd-note">💡 {note}</p>}
    </div>
  );
}

function Predict({ q, src, answer, why, color }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="nd-predict" style={{ '--cc': color }}>
      <div className="nd-predict-q"><b>🎯 Your turn</b><p>{q}</p></div>
      <div className="pbl-code"><pre><code>{src}</code></pre></div>
      <button className="nd-reveal" onClick={() => setOpen((v) => !v)} aria-expanded={open}>{open ? 'Hide answer' : 'Reveal the answer'}</button>
      {open && (
        <motion.div className="nd-answer" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <div className="nd-order">
            {answer.map((a, i) => (
              <motion.span key={`${a}-${i}`} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.12 + i * 0.28, type: 'spring', stiffness: 380, damping: 20 }}>
                <i>{i + 1}</i>{a}
              </motion.span>
            ))}
          </div>
          <p>{why}</p>
        </motion.div>
      )}
    </div>
  );
}

function Detail({ topic, go }) {
  const i = TOPICS.indexOf(topic);
  const prev = TOPICS[i - 1];
  const next = TOPICS[i + 1];
  const group = GROUPS.find((g) => g.id === topic.group);
  return (
    <motion.article className="pbl ax-detail" style={{ '--cc': topic.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      <header className="pbl-head">
        <span className="ax-bigicon">{topic.icon}</span>
        <div>
          <span className="pbl-cat">{group.icon} {group.name} · {i + 1} of {TOPICS.length}</span>
          <h2>{topic.name}</h2>
          <p className="pbl-tag">{topic.tagline}</p>
        </div>
      </header>

      <Player scene={SCENES[topic.id]} label={topic.name} />

      <section className="pbl-callout ax-analogy">
        <b>🧠 Think of it like</b>
        <p>{topic.analogy}</p>
      </section>

      <section className="pbl-sec">
        <h3><span>📖</span> In plain English</h3>
        <ul className="nd-plain">
          {topic.plain.map((t, k) => (
            <motion.li key={t} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: k * 0.05 }}>
              <i>{k + 1}</i><span>{bold(t)}</span>
            </motion.li>
          ))}
        </ul>
      </section>

      <section className="pbl-sec">
        <h3><span>💻</span> See it in code</h3>
        <CodeCard {...topic.code} />
      </section>

      {topic.predict && (
        <section className="pbl-sec">
          <Predict {...topic.predict} color={topic.color} />
        </section>
      )}

      <section className="pbl-sec pbl-two">
        <div className="pbl-box use"><h4>✅ Good habits</h4><ul>{topic.dos.map((w) => <li key={w}>{w}</li>)}</ul></div>
        <div className="pbl-box watch"><h4>⚠️ Common mistakes</h4><ul>{topic.donts.map((w) => <li key={w}>{w}</li>)}</ul></div>
      </section>

      <section className="pbl-sec">
        <h3><span>📌</span> Remember</h3>
        <div className="ax-chips">{topic.remember.map((w) => <span key={w}>{w}</span>)}</div>
      </section>

      <nav className="pbl-nav">
        {prev ? <button onClick={() => go(prev.id)}><small>← Previous</small><b>{prev.icon} {prev.short}</b></button> : <span />}
        {next ? <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{next.icon} {next.short}</b></button> : <span />}
      </nav>
    </motion.article>
  );
}

export default function NodeGuide() {
  const [id, setId] = useState(readTopic);
  const topic = byId(id);

  const go = useCallback((to) => {
    setId(to);
    try {
      const u = new URL(location.href);
      u.searchParams.set('ep', 'node');
      u.searchParams.set('n', to);
      history.replaceState(null, '', u);
    } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('node-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

  useEffect(() => {
    try { if (new URLSearchParams(location.search).get('n')) document.getElementById('node-top')?.scrollIntoView(); } catch { /* ignore */ }
  }, []);

  return (
    <>
      <section className="section ax-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🟢 Node.js, Visually</span>
          <h2>{TOPICS.length} Node.js ideas. Watch each one move.</h2>
          <p>Every lesson has a <b>step-by-step animation</b> you can pause and scrub, a plain-English explanation, <b>code with its real output</b>, and the mistakes to avoid. Start at the top and go in order, or jump to what you need.</p>
        </motion.div>

        {GROUPS.map((g) => (
          <div key={g.id} className="nd-group">
            <h3 className="nd-group-title"><span>{g.icon}</span> {g.name}</h3>
            <div className="nd-gallery">
              {TOPICS.filter((t) => t.group === g.id).map((t, k) => (
                <motion.button key={t.id} className={`ax-card ${t.id === id ? 'on' : ''}`} style={{ '--cc': t.color }} onClick={() => go(t.id)} aria-current={t.id === id}
                  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.05 }} whileHover={{ y: -5 }} whileTap={{ scale: 0.97 }}>
                  <span>{t.icon}</span>
                  <b>{t.short}</b>
                  <small>{t.tagline}</small>
                </motion.button>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section id="node-top" className="section ax-main">
        <Detail key={topic.id} topic={topic} go={go} />
      </section>

      <section className="section nd-orderwrap">
        <div className="section-head">
          <h2>The one rule to rule them all: who runs first?</h2>
          <p>Memorise this order and you can predict almost any Node.js output.</p>
        </div>
        <ol className="nd-orderlist">
          {ORDER.map((o, i) => (
            <motion.li key={o.n} style={{ '--cc': o.color }} initial={{ opacity: 0, x: -24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}>
              <i>{o.n}</i>
              <div><b>{o.label}</b><small>{o.note}</small></div>
            </motion.li>
          ))}
        </ol>
        <div className="nd-jump">
          {['callstack', 'microtask', 'macrotask'].map((tid) => { const t = byId(tid); return <button key={tid} style={{ '--cc': t.color }} onClick={() => go(tid)}>{t.icon} {t.short}</button>; })}
        </div>
      </section>
      <FlowLab />
    </>
  );
}
