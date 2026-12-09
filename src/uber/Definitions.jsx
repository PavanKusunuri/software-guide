import { motion } from 'framer-motion';
import { COMPONENTS, ORDER, GLOSSARY, ASSUMPTIONS, EVIDENCE, NOT_PUBLIC } from './data.js';
import { Badge, Sources } from './Badge.jsx';

export default function Definitions({ selected, onSelect }) {
  return (
    <section id="ub-guide" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px' }}>
        <span className="eyebrow">📚 Field guide</span>
        <h2>What each part does</h2>
        <p>Uber has published a great deal, but across many years. Each “How it works” block says how well-sourced it is.</p>
        <div className="legend">
          {Object.keys(EVIDENCE).map((k) => <Badge key={k} level={k} />)}
        </div>
      </motion.div>

      <div className="defs">
        {ORDER.map((id, i) => {
          const c = COMPONENTS[id];
          return (
            <motion.article key={id} id={`ub-def-${id}`} className={`def ${c.diagramIds.includes(selected) ? 'selected' : ''}`} onClick={() => onSelect(c.diagramIds[0])} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }} transition={{ delay: (i % 2) * 0.08, duration: 0.5 }}>
              <header>
                <span className="def-icon">{c.icon}</span>
                <div><h3>{c.title}</h3><span className="real">{c.real}</span></div>
              </header>
              <dl>
                <dt>What it is</dt><dd>{c.what}</dd>
                <dt>How it works <Badge level={c.how.level} /></dt><dd>{c.how.text}</dd>
                <dt>Why it exists</dt><dd>{c.why}</dd>
                <dt>How it scales</dt><dd>{c.scale}</dd>
                <dt>Trade-off</dt><dd>{c.tradeoff}</dd>
              </dl>
              {c.notPublic.length > 0 && (
                <div className="notpublic"><b>🚫 Not public / not verified</b><ul>{c.notPublic.map((n) => <li key={n}>{n}</li>)}</ul></div>
              )}
              {c.sources.length > 0 && <Sources keys={c.sources} />}
            </motion.article>
          );
        })}
      </div>

      <div className="notpublic">
        <b>🚫 Not found in anything Uber has published that was read for this lesson</b>
        <ul>{NOT_PUBLIC.map((n) => <li key={n}>{n}</li>)}</ul>
      </div>

      <div className="section-head spaced"><span className="eyebrow">🧠 Key ideas</span><h2>Glossary</h2></div>
      <div className="glossary">
        {GLOSSARY.map((g) => (
          <div key={g.term} className="gloss"><span>{g.icon}</span><div><b>{g.term}</b><p>{g.text}</p></div></div>
        ))}
      </div>

      <div className="section-head spaced">
        <span className="eyebrow">🧪 Honesty check</span>
        <h2>What the simulator’s numbers are based on</h2>
        <p>Every capacity, price and timing here is a <b>teaching assumption</b>. Don’t read a slider as one of Uber’s real limits.</p>
      </div>
      <div className="assume">
        {ASSUMPTIONS.map((a) => (
          <div key={a.name} className="assume-row">
            <div><b>{a.name}</b><span className="assume-note">{a.note}</span></div>
            <code>{a.value}</code>
            <Badge level="model" />
          </div>
        ))}
      </div>
      <p className="sourcesnote">
        Sources checked in December 2026. Many are several years old and describe systems that may have changed since; the year is shown on each link.
        This is an independent educational project, not affiliated with or endorsed by Uber.
      </p>
    </section>
  );
}
