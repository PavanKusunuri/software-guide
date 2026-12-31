import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Player from './engine.jsx';
import { SCENES } from './scenes/index.js';
import { ARCHS, PICK, SCORE_LABELS } from './content.js';
import { DEEP } from './deep.js';
import { rich, Code, Quiz } from '../playbook/Playbook.jsx';
import '../playbook/playbook.css';
import './arch.css';

const byId = (id) => ARCHS.find((a) => a.id === id);

const readArch = () => {
  try {
    const a = new URLSearchParams(location.search).get('a');
    return byId(a) ? a : ARCHS[0].id;
  } catch { return ARCHS[0].id; }
};

function Detail({ arch, go }) {
  const i = ARCHS.indexOf(arch);
  const prev = ARCHS[i - 1];
  const next = ARCHS[i + 1];
  const deep = DEEP[arch.id];
  const [passed, setPassed] = useState(false);
  return (
    <motion.article className="pbl ax-detail" style={{ '--cc': arch.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      <header className="pbl-head">
        <span className="ax-bigicon">{arch.icon}</span>
        <div>
          <span className="pbl-cat">Architecture {i + 1} of {ARCHS.length}</span>
          <h2>{arch.name}</h2>
          <p className="pbl-tag">{arch.tagline}</p>
        </div>
      </header>

      <Player scene={SCENES[arch.id]} label={arch.name} />

      <section className="pbl-callout ax-analogy">
        <b>🧠 Think of it like</b>
        <p>{arch.analogy}</p>
      </section>

      <section className="pbl-sec">
        <h3><span>📖</span> How it works</h3>
        <div className="pbl-prose">{deep.plain.map((p) => <p key={p}>{rich(p)}</p>)}</div>
        <div className="pbl-terms">{deep.terms.map((t) => <div key={t.t}><b>{t.t}</b><p>{rich(t.d)}</p></div>)}</div>
      </section>

      <section className="pbl-sec">
        <h3><span>🚶</span> {deep.flow.title}</h3>
        <ol className="pbl-steps">
          {deep.flow.steps.map((s, k) => <li key={s.t}><span>{k + 1}</span><div><b>{s.t}</b><p>{rich(s.d)}</p></div></li>)}
        </ol>
      </section>

      <section className="pbl-sec">
        <h3><span>⌨️</span> The key idea in code</h3>
        <Code code={deep.code} />
      </section>

      <section className="pbl-sec pbl-two">
        <div className="pbl-box use"><h4>✅ Why choose it</h4><ul>{arch.why.map((w) => <li key={w}>{rich(w)}</li>)}</ul></div>
        <div className="pbl-box watch"><h4>⚠️ Think twice if</h4><ul>{arch.avoid.map((w) => <li key={w}>{rich(w)}</li>)}</ul></div>
      </section>

      <section className="pbl-sec">
        <h3><span>🕳️</span> Common mistakes</h3>
        <div className="ax-examples">
          {deep.pitfalls.map((p) => <div key={p.t} className="ax-example ax-pitfall"><b>{p.t}</b><p>{rich(p.d)}</p></div>)}
        </div>
      </section>

      <section className="pbl-sec">
        <h3><span>⚖️</span> How it differs from its neighbours</h3>
        <div className="pbl-two">
          {deep.compare.map((c) => <div key={c.with} className="pbl-box"><h4>Compared with: {c.with}</h4><p className="ax-differs">{rich(c.d)}</p></div>)}
        </div>
        <p className="pbl-real"><b>🧭 How to get there.</b> {rich(deep.adopt)}</p>
      </section>

      <section className="pbl-sec">
        <h3><span>🌎</span> Who uses it, and why</h3>
        <div className="ax-examples">
          {arch.examples.map((e, k) => (
            <motion.div key={e.name} className="ax-example" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: k * 0.08 }}>
              <b>{e.name}</b>
              <p>{e.why}</p>
              <footer>
                <span className={`badge ${e.badge}`}>{e.badge === 'documented' ? 'Published source' : 'Common knowledge'}</span>
                {e.url && <a href={e.url} target="_blank" rel="noreferrer">Read more ↗</a>}
              </footer>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="pbl-sec ax-fit">
        <div>
          <h3><span>📌</span> Good fit for</h3>
          <div className="ax-chips">{arch.when.map((w) => <span key={w}>{w}</span>)}</div>
          <h3 className="ax-gap"><span>📊</span> Trade-off snapshot</h3>
          <div className="ax-scores">
            {SCORE_LABELS.map((l, k) => (
              <div key={l}>
                <span>{l}</span>
                <i>{[1, 2, 3, 4, 5].map((n) => <motion.em key={n} className={n <= arch.score[k] ? 'on' : ''} initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ delay: k * 0.08 + n * 0.05 }} />)}</i>
              </div>
            ))}
            <small>Rough rules of thumb. Implementation quality matters more than the label.</small>
          </div>
        </div>
        <div>
          <h3><span>🗂️</span> What the code looks like</h3>
          <div className="pbl-code"><pre><code>{arch.tree}</code></pre></div>
        </div>
      </section>

      <section className="pbl-sec">
        <h3><span>🧠</span> Quick check</h3>
        <Quiz lesson={{ id: arch.id, quiz: deep.quiz }} passed={passed} onPass={() => setPassed(true)} />
      </section>

      <nav className="pbl-nav">
        {prev ? <button onClick={() => go(prev.id)}><small>← Previous</small><b>{prev.icon} {prev.short}</b></button> : <span />}
        {next ? <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{next.icon} {next.short}</b></button> : <span />}
      </nav>
    </motion.article>
  );
}

export default function Architectures() {
  const [id, setId] = useState(readArch);
  const arch = byId(id);

  const go = useCallback((to) => {
    setId(to);
    try {
      const u = new URL(location.href);
      u.searchParams.set('ep', 'arch');
      u.searchParams.set('a', to);
      history.replaceState(null, '', u);
    } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('arch-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

  useEffect(() => {
    try { if (new URLSearchParams(location.search).get('a')) document.getElementById('arch-top')?.scrollIntoView(); } catch { /* ignore */ }
  }, []);

  return (
    <>
      <section className="section ax-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🏗️ Architecture Styles</span>
          <h2>{ARCHS.length} ways to shape a system. Watch each one move.</h2>
          <p>Every style has an <b>animated walkthrough</b>, a <b>plain explanation</b> with code, the reasons to <b>choose it</b> (and not to), common mistakes and <b>real examples</b>. They are not exclusive: real systems often combine several.</p>
        </motion.div>
        <div className="ax-gallery">
          {ARCHS.map((a, i) => (
            <motion.button key={a.id} className={`ax-card ${a.id === id ? 'on' : ''}`} style={{ '--cc': a.color }} onClick={() => go(a.id)} aria-current={a.id === id}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} whileHover={{ y: -5 }} whileTap={{ scale: 0.97 }}>
              <span>{a.icon}</span>
              <b>{a.short}</b>
              <small>{a.tagline}</small>
            </motion.button>
          ))}
        </div>
      </section>

      <section id="arch-top" className="section ax-main">
        <Detail key={arch.id} arch={arch} go={go} />
      </section>

      <section className="section ax-pickwrap">
        <div className="section-head">
          <h2>Which one should I pick?</h2>
          <p>Start from the problem you actually have, then pick the simplest style that solves it.</p>
        </div>
        <div className="ax-pick">
          {PICK.map((row) => (
            <div key={row.need}>
              <p>{row.need}</p>
              <span>
                {row.pick.map((pid) => {
                  const a = byId(pid);
                  return <button key={pid} style={{ '--cc': a.color }} onClick={() => go(pid)}>{a.icon} {a.short}</button>;
                })}
              </span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
