import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Player from '../arch/engine.jsx';
import { SCENES } from './scenes/index.js';
import { SYSTEMS, BADGES } from './content.js';
import '../playbook/playbook.css';
import '../arch/arch.css';
import './systems.css';

const byId = (id) => SYSTEMS.find((s) => s.id === id);

const readSys = () => {
  try {
    const a = new URLSearchParams(location.search).get('sys');
    return byId(a) ? a : SYSTEMS[0].id;
  } catch { return SYSTEMS[0].id; }
};

function Legend() {
  return (
    <ul className="sy-legend" aria-label="Evidence labels">
      {Object.entries(BADGES).map(([k, b]) => (
        <li key={k}><span className={`badge ${k}`}>{b.label}</span><small>{b.hint}</small></li>
      ))}
    </ul>
  );
}

function Detail({ sys, go }) {
  const i = SYSTEMS.indexOf(sys);
  const prev = SYSTEMS[i - 1];
  const next = SYSTEMS[i + 1];
  return (
    <motion.article className="pbl ax-detail" style={{ '--cc': sys.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      <header className="pbl-head">
        <span className="ax-bigicon">{sys.icon}</span>
        <div>
          <span className="pbl-cat">{sys.name} · {sys.topic}</span>
          <h2>{sys.name}: {sys.topic}</h2>
          <p className="pbl-tag">{sys.tagline}</p>
        </div>
      </header>

      <Player scene={SCENES[sys.id]} label={`${sys.name} ${sys.topic}`} />
      <p className="sy-disclaimer">Simplified teaching animation. The “Evidence” section below says which details are published, which are reported, and which are our own simplification.</p>

      <section className="pbl-callout ax-analogy">
        <b>🧠 Think of it like</b>
        <p>{sys.analogy}</p>
      </section>

      <section className="pbl-sec">
        <h3><span>🎯</span> The problem</h3>
        <div className="pbl-prose"><p>{sys.problem}</p></div>
      </section>

      <section className="pbl-sec">
        <h3><span>🧩</span> Key design decisions</h3>
        <ol className="pbl-steps">
          {sys.decisions.map((d, k) => (
            <li key={d.h}><span>{k + 1}</span><div><b>{d.h}</b><p>{d.t}</p></div></li>
          ))}
        </ol>
      </section>

      <section className="pbl-sec">
        <h3><span>🔎</span> Evidence and sources</h3>
        <Legend />
        <ul className="sy-facts">
          {sys.facts.map((f) => (
            <li key={f.t}>
              <span className={`badge ${f.badge}`}>{BADGES[f.badge].label}</span>
              <div>
                <p>{f.t}</p>
                <small>
                  Source: {f.url ? <a href={f.url} target="_blank" rel="noreferrer">{f.src} ↗</a> : f.src}
                </small>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="pbl-sec">
        <div className="pbl-box watch">
          <h4>⚠️ Trade-offs and hard parts</h4>
          <ul>{sys.watch.map((w) => <li key={w}>{w}</li>)}</ul>
        </div>
      </section>

      <nav className="pbl-nav">
        {prev ? <button onClick={() => go(prev.id)}><small>← Previous</small><b>{prev.icon} {prev.short}</b></button> : <span />}
        {next ? <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{next.icon} {next.short}</b></button> : <span />}
      </nav>
    </motion.article>
  );
}

export default function Systems() {
  const [id, setId] = useState(readSys);
  const sys = byId(id);

  const go = useCallback((to) => {
    setId(to);
    try {
      const u = new URL(location.href);
      u.searchParams.set('ep', 'systems');
      u.searchParams.set('sys', to);
      history.replaceState(null, '', u);
    } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('sys-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

  useEffect(() => {
    try { if (new URLSearchParams(location.search).get('sys')) document.getElementById('sys-top')?.scrollIntoView(); } catch { /* ignore */ }
  }, []);

  return (
    <>
      <section className="section ax-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🌍 Real-World System Designs</span>
          <h2>{SYSTEMS.length} well-known systems, one idea each.</h2>
          <p>Every design is an <b>animated walkthrough</b> of the core idea. Each fact is labelled <b>published</b>, <b>reported</b>, <b>common pattern</b> or <b>our simplification</b>, so you can tell what is confirmed.</p>
        </motion.div>
        <div className="ax-gallery sy-gallery">
          {SYSTEMS.map((a, i) => (
            <motion.button key={a.id} className={`ax-card ${a.id === id ? 'on' : ''}`} style={{ '--cc': a.color }} onClick={() => go(a.id)} aria-current={a.id === id}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} whileHover={{ y: -5 }} whileTap={{ scale: 0.97 }}>
              <span>{a.icon}</span>
              <b>{a.name}</b>
              <small>{a.topic}</small>
            </motion.button>
          ))}
        </div>
      </section>

      <section id="sys-top" className="section ax-main">
        <Detail key={sys.id} sys={sys} go={go} />
      </section>
    </>
  );
}
