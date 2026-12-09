import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Player from '../arch/engine.jsx';
import { SCENES } from './scenes/index.js';
import { SYSTEMS, BADGES } from './content.js';
import '../playbook/playbook.css';
import '../arch/arch.css';
import { Link } from '../nav/NavContext.jsx';
import './systems.css';

const bold = (text) => text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((p, i) => (p.startsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : p.startsWith('`') ? <code key={i}>{p.slice(1, -1)}</code> : p));
const byId = (id) => SYSTEMS.find((s) => s.id === id);

const readSys = () => {
  try {
    const a = new URLSearchParams(location.search).get('s');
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


      {sys.reqs && (
        <section className="pbl-sec">
          <h3><span>📋</span> Requirements and back-of-envelope sizing</h3>
          <div className="pbl-two">
            <div className="pbl-box use"><h4>What it must do</h4><ul>{sys.reqs.fn.map((x) => <li key={x}>{bold(x)}</li>)}</ul></div>
            <div className="pbl-box watch"><h4>How well it must do it</h4><ul>{sys.reqs.nfn.map((x) => <li key={x}>{bold(x)}</li>)}</ul></div>
          </div>
          <div className="sy-est">
            <h4>🧮 {sys.reqs.est.title}</h4>
            <p className="sy-est-note">{sys.reqs.est.note}</p>
            <table>
              <tbody>
                {sys.reqs.est.rows.map(([k, v, why]) => (
                  <tr key={k}><th scope="row">{k}</th><td><code>{v}</code></td><td>{why}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {sys.components && (
        <section className="pbl-sec">
          <h3><span>🔧</span> Every component, explained</h3>
          <p className="sy-lead">For each part: <b>what it is</b>, <b>why it exists</b>, <b>how to build it</b>, and <b>how it grows or fails</b>.</p>
          <div className="sy-comps">
            {sys.components.map((c, k) => (
              <motion.article key={c.n} className="sy-comp" initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ delay: (k % 2) * 0.06 }}>
                <header><span>{c.icon}</span><h4>{c.n}</h4></header>
                <dl>
                  <dt>What it is</dt><dd>{bold(c.what)}</dd>
                  <dt>Why it exists</dt><dd>{bold(c.why)}</dd>
                  <dt>How to build it</dt><dd>{bold(c.build)}</dd>
                  <dt>Scaling and failure</dt><dd>{bold(c.scale)}</dd>
                </dl>
              </motion.article>
            ))}
          </div>
        </section>
      )}

      {sys.concepts && (
        <section className="pbl-sec">
          <h3><span>💡</span> Core concepts, explained</h3>
          <div className="sy-concepts">
            {sys.concepts.map((c) => (
              <div key={c.t} className="sy-concept"><b>{c.t}</b><p>{bold(c.body)}</p></div>
            ))}
          </div>
        </section>
      )}

      {sys.code && (
        <section className="pbl-sec">
          <h3><span>🧾</span> APIs, data and code you will actually write</h3>
          <div className="sy-codes">
            {sys.code.map((c) => (
              <figure key={c.title} className="pbl-code">
                <div className="pbl-code-head"><b>{c.title}</b><em>{c.lang}</em></div>
                <pre><code>{c.src}</code></pre>
              </figure>
            ))}
          </div>
        </section>
      )}

      {sys.build && (
        <section className="pbl-sec">
          <h3><span>🛠️</span> How to build it, step by step</h3>
          <p className="sy-lead">Start with the simplest thing that works, then add each part only when a real problem forces it.</p>
          <ol className="sy-phases">
            {sys.build.map((b, k) => (
              <li key={b.h}><span>{k + 1}</span><div><b>{b.h}</b><p>{bold(b.t)}</p></div></li>
            ))}
          </ol>
        </section>
      )}

      {sys.mistakes && (
        <section className="pbl-sec">
          <div className="pbl-box watch">
            <h4>🚧 Common mistakes when building this</h4>
            <ul>{sys.mistakes.map((m) => <li key={m}>{bold(m)}</li>)}</ul>
          </div>
        </section>
      )}

      {sys.lab && (
        <section className="pbl-callout sy-lab">
          <b>🎛️ Play with it</b>
          <p>There is a live, interactive simulator for this system. <Link ep={sys.lab}>Open the {sys.name} lab →</Link></p>
        </section>
      )}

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
      u.searchParams.set('s', to);
      history.replaceState(null, '', u);
    } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('sys-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

  useEffect(() => {
    try { if (new URLSearchParams(location.search).get('s')) document.getElementById('sys-top')?.scrollIntoView(); } catch { /* ignore */ }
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
