import { motion } from 'framer-motion';
import { COMPONENTS, GLOSSARY } from '../data/definitions.js';

const ORDER = ['users', 'lb', 'api', 'cache', 'db', 'cdn', 'origin'];

export default function Definitions({ selected, onSelect }) {
  return (
    <section id="definitions" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px' }}>
        <span className="eyebrow">📚 Field guide</span>
        <h2>What each component does in the architecture</h2>
        <p>Click any box in the diagram above to jump to its definition.</p>
      </motion.div>

      <div className="defs">
        {ORDER.map((id, i) => {
          const c = COMPONENTS[id];
          return (
            <motion.article
              key={id}
              id={`def-${id}`}
              className={`def ${selected === id ? 'selected' : ''}`}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ delay: (i % 2) * 0.08, duration: 0.5 }}
              onClick={() => onSelect(id)}
            >
              <header>
                <span className="def-icon">{c.icon}</span>
                <div>
                  <h3>{c.title}</h3>
                  <span className="real">Netflix uses: {c.real}</span>
                </div>
              </header>
              <dl>
                <dt>What it is</dt><dd>{c.what}</dd>
                <dt>Why it exists</dt><dd>{c.why}</dd>
                <dt>How it scales</dt><dd>{c.scale}</dd>
                <dt>Trade-off</dt><dd>{c.tradeoff}</dd>
              </dl>
            </motion.article>
          );
        })}
      </div>

      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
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
    </section>
  );
}
