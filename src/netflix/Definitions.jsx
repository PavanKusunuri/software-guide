import { motion } from 'framer-motion';
import { COMPONENTS, ORDER, GLOSSARY, ASSUMPTIONS, NOT_PUBLIC } from './data.js';
import { Badge, Sources, Head } from './Badge.jsx';

const APIS = [
  ['GET', '/home', 'Personalised rows. Must have a default to fall back to.'],
  ['GET', '/search?q=', 'Ranked titles.'],
  ['POST', '/playback/{titleId}', 'Check licence, choose files, return ranked appliance URLs.'],
  ['GET', '{appliance}/{file} (Range)', 'Video bytes over HTTPS, answered by an appliance.'],
  ['POST', '/playback-events', 'Position and heartbeats. Queue it and acknowledge at once.'],
];

const SCHEMA = `-- A teaching schema in Cassandra style, not Netflix's.
CREATE TABLE viewing_live (          -- recent entries, read on every resume
  profile_id uuid, title_id bigint,
  position_sec int, watched_at timestamp,
  PRIMARY KEY (profile_id, title_id)
);

CREATE TABLE viewing_packed (        -- older history, compressed in chunks
  profile_id uuid, chunk int,
  entries blob,
  PRIMARY KEY (profile_id, chunk)
);

CREATE TABLE title_file (            -- which encodes exist for a title
  title_id bigint, codec text, height int, bitrate_kbps int,
  path text,
  PRIMARY KEY (title_id, codec, height, bitrate_kbps)
);`;

export default function Definitions({ selected, onSelect }) {
  return (
    <section id="nf-definitions" className="section">
      <Head eyebrow="📚 Field guide" title="What each part does">
        <p>Each “How Netflix does it” block says how well-sourced it is.</p>
      </Head>

      <div className="defs">
        {ORDER.map((id, i) => {
          const c = COMPONENTS[id];
          return (
            <motion.article key={id} id={`nf-def-${id}`} className={`def ${c.diagramIds.includes(selected) ? 'selected' : ''}`}
              initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }}
              transition={{ delay: (i % 2) * 0.08, duration: 0.5 }} onClick={() => c.diagramIds[0] && onSelect(c.diagramIds[0])}>
              <header>
                <span className="def-icon">{c.icon}</span>
                <div><h3>{c.title}</h3><span className="real">{c.real}</span></div>
              </header>
              <dl>
                <dt>What it is</dt><dd>{c.what}</dd>
                <dt>How Netflix does it <Badge level={c.how.level} /></dt><dd>{c.how.text}</dd>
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
              <Sources keys={c.sources} />
            </motion.article>
          );
        })}
      </div>

      <Head eyebrow="📐 Design sheet" title="Data model and APIs" spaced>
        <p>How you might write it down in a design review or an interview.</p>
      </Head>
      <div className="panel">
        <h3 className="nf-h3">Tables <Badge level="general" /></h3>
        <pre className="nf-code">{SCHEMA}</pre>
      </div>
      <div className="panel nf-apis">
        <h3 className="nf-h3">Endpoints <Badge level="general" /></h3>
        <div className="nf-scroll">
          <table className="nf-table">
            <thead><tr><th>Endpoint</th><th>What to know</th></tr></thead>
            <tbody>
              {APIS.map(([m, path, note]) => <tr key={m + path}><th><span className="nf-method">{m}</span><code>{path}</code></th><td>{note}</td></tr>)}
            </tbody>
          </table>
        </div>
      </div>

      <Head eyebrow="🧠 Key ideas" title="Glossary" spaced />
      <div className="glossary">
        {GLOSSARY.map((g, i) => (
          <motion.div key={g.term} className="gloss" initial={{ opacity: 0, scale: 0.92 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: (i % 3) * 0.06 }}>
            <span>{g.icon}</span>
            <div><b>{g.term}</b><p>{g.text}</p></div>
          </motion.div>
        ))}
      </div>

      <Head eyebrow="🧪 Honesty check" title="What is not known, and what is made up" spaced>
        <p>The simulator teaches how the parts react to each other. <b>Do not read any slider as Netflix’s real capacity or cost.</b></p>
      </Head>
      <div className="notpublic nf-unknown">
        <b>🚫 Not public</b>
        <ul>{NOT_PUBLIC.map((n) => <li key={n}>{n}</li>)}</ul>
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
        Sources checked in December 2026. Many describe the system as it was years ago (2013, 2016, 2018, 2021), so parts have certainly changed.
        This is an independent educational project, not affiliated with Netflix.
      </p>
    </section>
  );
}
