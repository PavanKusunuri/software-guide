import { motion } from 'framer-motion';
import { COMPONENTS, ORDER, GLOSSARY, ASSUMPTIONS, SRC, EVIDENCE } from './data.js';
import { Badge } from './Trace.jsx';

export default function Definitions({ selected, onSelect }) {
  return (
    <section id="wa-definitions" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px' }}>
        <span className="eyebrow">📚 Field guide</span>
        <h2>What each part of WhatsApp’s architecture does</h2>
        <p>Every “How WhatsApp does it” block is tagged with how well-sourced it is, and lists what is <i>not</i> public.</p>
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
              id={`wa-def-${id}`}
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
                <dt>How WhatsApp does it <Badge level={c.how.level} /></dt><dd>{c.how.text}</dd>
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
                  {c.sources.map((k) => <a key={k} href={SRC[k].url} target="_blank" rel="noreferrer noopener">↗ {SRC[k].label}</a>)}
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
        <p>The <b>architecture</b> follows public sources. The <b>capacity numbers</b> are mostly teaching assumptions — WhatsApp does not publish per-server throughput, so don’t read a slider as WhatsApp’s real limit.</p>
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
        Sources were checked on {new Date().getFullYear()}-era public pages; some documents are older editions (the whitepaper has been revised several times, latest listed edition September 2023) and some detail was verified through excerpts rather than the full text.
        Primary: <a href={SRC.whitepaper.url} target="_blank" rel="noreferrer noopener">Security Whitepaper</a>, <a href={SRC.privacy.url} target="_blank" rel="noreferrer noopener">Privacy Policy</a>,{' '}
        <a href={SRC.multidevice.url} target="_blank" rel="noreferrer noopener">Meta Engineering</a>, <a href={SRC.blog2012.url} target="_blank" rel="noreferrer noopener">WhatsApp blog</a>, <a href={SRC.reed2012.url} target="_blank" rel="noreferrer noopener">Reed 2012</a>.
        This is an independent educational project, not affiliated with WhatsApp or Meta.
      </p>
    </section>
  );
}
