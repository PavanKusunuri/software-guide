import { motion } from 'framer-motion';
import { COMPONENTS, ORDER, GLOSSARY, ASSUMPTIONS, SRC, EVIDENCE, PUBLIC_FACTS, NOT_PUBLIC } from './data.js';
import { Badge } from './Trace.jsx';

const Sources = ({ keys }) => (
  <div className="srcs">
    {keys.map((k) => <a key={k} href={SRC[k].url} target="_blank" rel="noreferrer noopener">↗ {SRC[k].label}</a>)}
  </div>
);

export default function Definitions({ selected, onSelect }) {
  return (
    <section id="bk-definitions" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px' }}>
        <span className="eyebrow">📚 Field guide</span>
        <h2>What each part of a booking system does</h2>
        <p>Nothing this lesson could open describes how BookMyShow’s or redBus’s booking path works, so this is a <b>reference design</b>. Each “How it works” block says how well-sourced it is.</p>
        <div className="legend">
          {Object.keys(EVIDENCE).map((k) => <Badge key={k} level={k} />)}
        </div>
      </motion.div>

      <div className="defs">
        {ORDER.map((id, i) => {
          const c = COMPONENTS[id];
          return (
            <motion.article
              key={id}
              id={`bk-def-${id}`}
              className={`def ${c.diagramIds.includes(selected) ? 'selected' : ''}`}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ delay: (i % 2) * 0.08, duration: 0.5 }}
              onClick={() => c.diagramIds[0] && onSelect(c.diagramIds[0])}
            >
              <header>
                <span className="def-icon">{c.icon}</span>
                <div>
                  <h3>{c.title}</h3>
                  <span className="real">{c.real}</span>
                </div>
              </header>
              <dl>
                <dt>What it is</dt><dd>{c.what}</dd>
                <dt>How it works <Badge level={c.how.level} /></dt><dd>{c.how.text}</dd>
                <dt>Why it exists</dt><dd>{c.why}</dd>
                <dt>How it scales</dt><dd>{c.scale}</dd>
                <dt>Trade-off</dt><dd>{c.tradeoff}</dd>
              </dl>
              {c.notPublic.length > 0 && (
                <div className="notpublic">
                  <b>🚫 Not public / not verified</b>
                  <ul>{c.notPublic.map((n) => <li key={n}>{n}</li>)}</ul>
                </div>
              )}
              {c.sources.length > 0 && <Sources keys={c.sources} />}
            </motion.article>
          );
        })}
      </div>

      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">🔦 The real companies</span>
        <h2>What is actually public</h2>
      </motion.div>
      <div className="bk-facts">
        {PUBLIC_FACTS.map((f) => (
          <div key={f.title} className="panel">
            <span className="def-icon">{f.icon}</span>
            <h3>{f.title}</h3>
            <Badge level={f.level} />
            <p>{f.text}</p>
            <Sources keys={f.sources} />
          </div>
        ))}
      </div>
      <div className="notpublic bk-unknown">
        <b>🚫 Not found for either company</b>
        <ul>{NOT_PUBLIC.map((n) => <li key={n}>{n}</li>)}</ul>
      </div>

      <motion.div className="section-head spaced" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">🧠 Key ideas</span>
        <h2>Glossary</h2>
      </motion.div>
      <div className="glossary">
        {GLOSSARY.map((g, i) => (
          <motion.div key={g.term} className="gloss" initial={{ opacity: 0, scale: 0.92 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: (i % 3) * 0.06 }}>
            <span>{g.icon}</span>
            <div><b>{g.term}</b><p>{g.text}</p></div>
          </motion.div>
        ))}
      </div>

      <motion.div className="section-head spaced" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">🧪 Honesty check</span>
        <h2>What the simulator’s numbers are based on</h2>
        <p>Every capacity figure here is a <b>teaching assumption</b>. Don’t read a slider as BookMyShow’s or redBus’s real limit.</p>
      </motion.div>
      <div className="assume">
        {ASSUMPTIONS.map((a) => (
          <div key={a.name} className="assume-row">
            <div><b>{a.name}</b><span className="assume-note">{a.note}</span></div>
            <code>{a.value}</code>
            <Badge level={a.level} />
          </div>
        ))}
      </div>
      <p className="sourcesnote">
        Sources checked in December 2026. Product documentation changes and the RBI circular cited is the 2019 text, so confirm current rules before relying on them. Some pages could only be seen as search excerpts, and are marked “Reported”.
        This is an independent educational project, not affiliated with BookMyShow, redBus or any company named here.
      </p>
    </section>
  );
}
