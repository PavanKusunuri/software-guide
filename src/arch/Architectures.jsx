import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Player from './engine.jsx';
import { SCENES } from './scenes/index.js';
import { ARCHS, PICK, SCORE_LABELS } from './content.js';
import { ARCH_DEEPER } from './deeper.js';
import { EXPLAIN } from './explain.js';
import { rich, Quiz } from '../playbook/kit.jsx';
import CodeTabs from '../components/CodeTabs.jsx';
import '../playbook/playbook.css';
import './arch.css';
import { getParam, replaceItem } from '../nav/routes.js';
import { LessonTitle, PageTitle } from '../components/Heading.jsx';
import PlainWords from '../basics/PlainWords.jsx';
import PLAIN from '../basics/plain/arch.js';

const bold = (text) => text.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : p));
const byId = (id) => ARCHS.find((a) => a.id === id);

const readArch = () => {
  try {
    const a = getParam('a');
    return byId(a) ? a : ARCHS[0].id;
  } catch { return ARCHS[0].id; }
};

function Detail({ arch, go }) {
  const i = ARCHS.indexOf(arch);
  const prev = ARCHS[i - 1];
  const next = ARCHS[i + 1];
  const deep = ARCH_DEEPER[arch.id];
  const explain = EXPLAIN[arch.id];
  const [passed, setPassed] = useState(false);
  return (
    <motion.article className="pbl ax-detail" style={{ '--cc': arch.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      <header className="pbl-head">
        <span className="ax-bigicon">{arch.icon}</span>
        <div>
          <span className="pbl-cat">Architecture {i + 1} of {ARCHS.length}</span>
          <LessonTitle>{arch.name}</LessonTitle>
          <p className="pbl-tag">{arch.tagline}</p>
        </div>
      </header>

      <PlainWords entry={PLAIN[arch.id]} />

      <Player scene={SCENES[arch.id]} label={arch.name} />

      <section className="pbl-callout ax-analogy">
        <b>🧠 Think of it like</b>
        <p>{arch.analogy}</p>
      </section>

      <section className="pbl-sec">
        <h3><span>📖</span> How it works</h3>
        <div className="pbl-prose">{explain.plain.map((p) => <p key={p}>{rich(p)}</p>)}</div>
        <div className="pbl-terms">{explain.terms.map((t) => <div key={t.t}><b>{t.t}</b><p>{rich(t.d)}</p></div>)}</div>
      </section>

      <section className="pbl-sec">
        <h3><span>🚶</span> {explain.flow.title}</h3>
        <ol className="pbl-steps">
          {explain.flow.steps.map((s, k) => <li key={s.t}><span>{k + 1}</span><div><b>{s.t}</b><p>{rich(s.d)}</p></div></li>)}
        </ol>
      </section>

      <section className="pbl-sec pbl-two">
        <div className="pbl-box use"><h4>✅ Why choose it</h4><ul>{arch.why.map((w) => <li key={w}>{bold(w)}</li>)}</ul></div>
        <div className="pbl-box watch"><h4>⚠️ Think twice if</h4><ul>{arch.avoid.map((w) => <li key={w}>{bold(w)}</li>)}</ul></div>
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

      {deep?.seam && (
        <section className="pbl-sec">
          <h3><span>⌨️</span> The key boundary, in code</h3>
          <p className="ax-lead">The one rule that defines this style, as a small program you can run. Switch language to compare.</p>
          <CodeTabs code={{ title: `${arch.short}: the seam`, ...deep.seam }} />
        </section>
      )}

      {deep?.breaks && (
        <section className="pbl-sec">
          <h3><span>💥</span> How it breaks in real projects</h3>
          <div className="pbl-terms">
            {deep.breaks.map((b) => <div key={b.t}><b>{b.t}</b><p>{bold(b.d)}</p></div>)}
          </div>
        </section>
      )}

      {deep?.vs && (
        <section className="pbl-sec">
          <h3><span>⚖️</span> Don't confuse it with…</h3>
          <div className="pbl-terms">
            {deep.vs.map((v) => byId(v.with) && (
              <div key={v.with}><b><button className="ax-link" onClick={() => go(v.with)}>{byId(v.with).icon} {byId(v.with).short}</button></b><p>{bold(v.d)}</p></div>
            ))}
          </div>
        </section>
      )}

      {deep?.path && (
        <section className="pbl-sec pbl-two">
          <div className="pbl-box use"><h4>➡️ How teams get here</h4><p>{deep.path.into}</p></div>
          <div className="pbl-box watch"><h4>↩️ What they move to when it stops fitting</h4><p>{deep.path.out}</p></div>
        </section>
      )}

      <section className="pbl-sec">
        <h3><span>🧠</span> Quick check</h3>
        <Quiz key={arch.id} lesson={{ id: arch.id, quiz: explain.quiz }} passed={passed} onPass={() => setPassed(true)} />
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
      replaceItem('arch', to);
    } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('arch-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

  useEffect(() => {
    try { if (getParam('a')) document.getElementById('arch-top')?.scrollIntoView(); } catch { /* ignore */ }
  }, []);

  return (
    <>
      <section className="section ax-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🏗️ Architecture Styles</span>
          <PageTitle>{ARCHS.length} ways to shape a system. Watch each one move.</PageTitle>
          <p>Every style has an <b>animated walkthrough</b>, a <b>plain explanation</b>, the reasons to <b>choose it</b> (and not to), and <b>real examples</b>. They are not exclusive: real systems often combine several.</p>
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
