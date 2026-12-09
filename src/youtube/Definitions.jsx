import { motion } from 'framer-motion';
import { COMPONENTS, ORDER, GLOSSARY, ASSUMPTIONS, NOT_PUBLIC } from './data.js';
import { Badge, Sources } from './Badge.jsx';

const APIS = [
  ['POST', '/upload/videos?uploadType=resumable', 'Start an upload session (this one is YouTube’s public Data API).', 'documented'],
  ['PUT', '/{session}', 'Send bytes; 308 means “continue from here”, 201 means done.', 'documented'],
  ['GET', '/watch/{videoId}', 'Metadata and the addresses of the renditions.', 'general'],
  ['GET', '/{videoId}/{rendition}/{segment}', 'One piece of video, answered by an edge cache.', 'general'],
  ['GET', '/recommendations?videoId=', 'Up next. Must have a fallback.', 'general'],
  ['POST', '/playback-events', 'Fire and forget; counted later.', 'general'],
];

const SCHEMA = `-- A teaching schema, not YouTube's.
CREATE TABLE video (
  id          BINARY(8)    PRIMARY KEY,      -- short random id: also the shard key
  channel_id  BIGINT       NOT NULL,
  title       VARCHAR(200) NOT NULL,
  status      ENUM('UPLOADING','PROCESSING','LIVE','BLOCKED','DELETED') NOT NULL,
  created_at  TIMESTAMP    NOT NULL
);

CREATE TABLE rendition (                     -- the files live in object storage
  video_id  BINARY(8),
  codec     VARCHAR(8),
  height    SMALLINT,
  path      VARCHAR(255) NOT NULL,
  PRIMARY KEY (video_id, codec, height)
);

CREATE TABLE channel_video (                 -- a second copy, sharded by channel,
  channel_id BIGINT, created_at TIMESTAMP,   -- so "this channel's videos"
  video_id   BINARY(8),                      -- does not ask every shard
  PRIMARY KEY (channel_id, created_at, video_id)
);

CREATE TABLE video_stats (                   -- written in batches, never per click
  video_id BINARY(8) PRIMARY KEY,
  views    BIGINT NOT NULL,
  likes    BIGINT NOT NULL,
  as_of    TIMESTAMP NOT NULL
);`;

export default function Definitions({ selected, onSelect }) {
  const head = (eyebrow, title, text, spaced) => (
    <motion.div className={`section-head ${spaced ? 'spaced' : ''}`} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {text && <p>{text}</p>}
    </motion.div>
  );

  return (
    <section id="yt-definitions" className="section">
      {head('📚 Field guide', 'What each part does', <>Each “How it works” block says how well-sourced it is.</>)}

      <div className="defs">
        {ORDER.map((id, i) => {
          const c = COMPONENTS[id];
          return (
            <motion.article key={id} id={`yt-def-${id}`} className={`def ${c.diagramIds.includes(selected) ? 'selected' : ''}`}
              initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }}
              transition={{ delay: (i % 2) * 0.08, duration: 0.5 }} onClick={() => c.diagramIds[0] && onSelect(c.diagramIds[0])}>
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

      {head('📐 Design sheet', 'Data model and APIs', 'How you might write it down in a design review or an interview.', true)}
      <div className="panel">
        <h3 className="yt-h3">Tables <Badge level="general" /></h3>
        <pre className="yt-code">{SCHEMA}</pre>
      </div>
      <div className="panel yt-apis">
        <h3 className="yt-h3">Endpoints</h3>
        <div className="yt-scroll">
          <table className="yt-table">
            <thead><tr><th>Endpoint</th><th>What to know</th><th>Source</th></tr></thead>
            <tbody>
              {APIS.map(([m, path, note, level]) => (
                <tr key={m + path}><th><span className="yt-method">{m}</span><code>{path}</code></th><td>{note}</td><td><Badge level={level} /></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {head('🧠 Key ideas', 'Glossary', null, true)}
      <div className="glossary">
        {GLOSSARY.map((g, i) => (
          <motion.div key={g.term} className="gloss" initial={{ opacity: 0, scale: 0.92 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: (i % 3) * 0.06 }}>
            <span>{g.icon}</span>
            <div><b>{g.term}</b><p>{g.text}</p></div>
          </motion.div>
        ))}
      </div>

      {head('🧪 Honesty check', 'What is not known, and what is made up', <>The simulator teaches how the parts react to each other. <b>Do not read any slider as YouTube’s real capacity or cost.</b></>, true)}
      <div className="notpublic yt-unknown">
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
        Sources checked in December 2026. Several describe the system as it was years ago (2007, 2016, 2019, 2021), so parts have certainly changed.
        This is an independent educational project, not affiliated with YouTube or Google.
      </p>
    </section>
  );
}
