import { motion } from 'framer-motion';
import { COMPONENTS, GLOSSARY, ASSUMPTIONS, EVIDENCE } from './data.js';
import { Badge, Sources } from './parts.jsx';

export default function Definitions() {
  return (
    <section id="us-definitions" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px' }}>
        <span className="eyebrow">📚 Field guide</span>
        <h2>What each part does</h2>
        <p>This is a reference design, not the inside of any particular company’s service.</p>
        <div className="legend">{Object.keys(EVIDENCE).map((k) => <Badge key={k} level={k} />)}</div>
      </motion.div>

      <div className="defs">
        {Object.entries(COMPONENTS).map(([id, c], i) => (
          <motion.article key={id} id={`us-def-${id}`} className="def us-def" initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }}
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
            <Sources keys={c.sources} />
          </motion.article>
        ))}
      </div>

      <div className="section-head">
        <span className="eyebrow">🧠 Key ideas</span>
        <h2>Glossary</h2>
      </div>
      <div className="glossary">
        {GLOSSARY.map((g) => <div key={g.term} className="gloss"><span>{g.icon}</span><div><b>{g.term}</b><p>{g.text}</p></div></div>)}
      </div>

      <div className="section-head spaced">
        <span className="eyebrow">🧪 Honesty check</span>
        <h2>What the simulator’s numbers are based on</h2>
        <p>Every figure here is a <b>teaching assumption</b>. Real capacity depends on hardware, software and traffic.</p>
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
      <p className="sourcesnote">Sources checked in January 2027. This is an independent educational project, not affiliated with Google, Flickr, Amazon or any link-shortening service.</p>
    </section>
  );
}
