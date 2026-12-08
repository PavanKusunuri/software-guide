import { motion } from 'framer-motion';
import { COMPONENTS, ORDER, GLOSSARY, ASSUMPTIONS, SRC, EVIDENCE } from './data.js';
import { Badge } from './Trace.jsx';

const Link = ({ k, children }) => <a href={SRC[k].url} target="_blank" rel="noreferrer noopener">{children}</a>;

export default function Definitions({ selected, onSelect }) {
  return (
    <section id="pp-definitions" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px' }}>
        <span className="eyebrow">📚 Field guide</span>
        <h2>What each part of a UPI payment does</h2>
        <p>Every “How it’s done” block is tagged with how well-sourced it is, and lists what is <i>not</i> public.</p>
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
              id={`pp-def-${id}`}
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
                <dt>How it’s done <Badge level={c.how.level} /></dt><dd>{c.how.text}</dd>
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
              {c.sources.length > 0 && (
                <div className="srcs">
                  {c.sources.map((k) => <Link key={k} k={k}>↗ {SRC[k].label}</Link>)}
                </div>
              )}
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

      <motion.div className="section-head spaced" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">🧪 Honesty check</span>
        <h2>What the simulator’s numbers are based on</h2>
        <p>The <b>architecture</b> follows public sources. The <b>per-server capacities</b> are teaching assumptions, so don’t read a slider as anyone’s real limit.</p>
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
        Sources were checked in December 2026. Several PhonePe posts describe the system as it was when written, and UPI rules change often, so check current circulars.
        Primary: <Link k="tstore1">TStore 1</Link>, <Link k="tstore2">TStore 2</Link>, <Link k="bolt">Bolt</Link>, <Link k="webhook">Gateway docs</Link>, <Link k="tat">RBI failed-transaction rules</Link>.
        This is an independent educational project, not affiliated with PhonePe, Google Pay, NPCI, the RBI or any bank.
      </p>
    </section>
  );
}
