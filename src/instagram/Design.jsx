import { useState } from 'react';
import { motion } from 'framer-motion';
import { Badge } from './Badge.jsx';

const TABS = [['compare', '📺 Video answer vs public record'], ['req', '📋 Requirements'], ['data', '🗄️ Schema'], ['api', '🔌 APIs']];

const COMPARE = [
  ['Entry point', 'API gateway in front of microservices', '2011: load balancer + nginx. 2016: a Django application plus “other services”', 'documented', 'A monolith went a very long way'],
  ['Services', 'Separate upload, feed, user, search services', 'Mostly one Django codebase released many times a day', 'documented', 'Split when teams or load force it'],
  ['Photos', 'Object storage + CDN', '2011: S3 + CloudFront. Later Facebook’s storage and edge', 'reported', 'Same idea'],
  ['Metadata', 'SQL, sharded by user ID', 'PostgreSQL, sharded, one primary with regional replicas', 'documented', 'Same idea'],
  ['Feed store', 'Redis lists per user', '2011: Redis. 2016: Cassandra', 'documented', 'RAM gave way to a disk-based store'],
  ['Fan-out', 'Hybrid push / pull for celebrities', 'No official description of the current rule found', 'general', 'A sound design, but do not present it as fact'],
  ['Queue', 'Kafka', 'RabbitMQ + Celery (2016)', 'documented', 'The job matters, not the brand'],
  ['Cache', 'Redis', 'memcache for objects and counters', 'documented', 'Leases and invalidation are the hard part'],
  ['Ranking', '“An ML ranking service”', 'A multi-stage funnel; over 1,000 models reported in 2025', 'documented', 'It is its own large system'],
  ['Follows graph', 'A follows table or a graph database', 'PostgreSQL, with a move towards TAO', 'documented', ''],
];

const SCHEMA = [
  {
    title: 'PostgreSQL: the truth (one set per logical shard)',
    code: `users      (id bigint PK, username text UNIQUE, created_at)
media      (id bigint PK,          -- time + shard + sequence
            user_id bigint, kind text, caption text, storage_key text)
follows    (follower_id, followee_id, created_at,
            PRIMARY KEY (follower_id, followee_id))
likes      (media_id, user_id, created_at,
            PRIMARY KEY (media_id, user_id))   -- one like each
media_likes(media_id PK, count bigint)         -- stored counter`,
    note: 'The primary key on likes makes a double tap or a retried request harmless. Update the counter in the same transaction only when the insert really added a row.',
  },
  {
    title: 'Cassandra: the home feed (rebuildable)',
    code: `CREATE TABLE home_feed (
  user_id   bigint,
  media_id  bigint,   -- sorts by time
  author_id bigint,
  PRIMARY KEY (user_id, media_id)
) WITH CLUSTERING ORDER BY (media_id DESC);`,
    note: 'One partition per reader, newest first. Store IDs only, so editing a caption or deleting a post does not mean rewriting millions of feeds: check visibility when you read.',
  },
];

const APIS = [
  ['POST', '/media/uploads', 'Get an upload address. The file goes to storage in resumable chunks, not through your business logic.'],
  ['POST', '/media', 'Publish. Send a client-made key so a retry returns the first post instead of making a second.'],
  ['GET', '/feed?cursor=…', 'A page of the home feed. A cursor, not page numbers: new posts arrive while you scroll.'],
  ['PUT', '/media/{id}/like', 'Idempotent: liking twice is still one like.'],
  ['PUT', '/users/{id}/follow', 'Writes the edge and, in the background, backfills a few recent posts.'],
];

function Compare() {
  return (
    <div className="panel">
      <p className="ig-blurb">Most “Design Instagram” videos on YouTube teach a clean, sensible architecture. It is worth learning. Here it is next to what Instagram and Meta have actually published, so you know which is which.</p>
      <div className="ig-scroll">
        <table className="ig-table">
          <thead><tr><th></th><th>📺 Typical video / interview answer</th><th>🔎 Public record</th><th>Evidence</th><th>Takeaway</th></tr></thead>
          <tbody>
            {COMPARE.map(([what, video, real, level, take]) => (
              <tr key={what}><th>{what}</th><td>{video}</td><td>{real}</td><td><Badge level={level} /></td><td>{take}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="ig-note">The left column summarises the common teaching answer, not any one video. The public record is mostly years old; Instagram today is certainly different.</p>
    </div>
  );
}

function Requirements() {
  return (
    <>
      <div className="ig-two">
        <div className="panel">
          <h3 className="ig-h3">It must do</h3>
          <ul className="ig-list">
            <li>Upload photos and video with captions</li>
            <li>Follow and unfollow accounts</li>
            <li>Show a home feed of followed (and recommended) posts</li>
            <li>Like, comment, count and notify</li>
            <li>Show profiles and search accounts</li>
          </ul>
        </div>
        <div className="panel">
          <h3 className="ig-h3">It must be</h3>
          <ul className="ig-list">
            <li>Fast to read: the first feed page well under a second</li>
            <li>Durable: an accepted photo is never lost</li>
            <li>Available: prefer a slightly old feed to an error</li>
            <li>Eventually consistent for feeds and counts</li>
            <li>Strict for accounts, privacy and who may see what</li>
          </ul>
        </div>
      </div>
      <div className="panel">
        <h3 className="ig-h3">Say these out loud in a design review</h3>
        <ul className="ig-list">
          <li><b>Reads dominate.</b> Precompute, cache and push media to the edge.</li>
          <li><b>Followers are very uneven.</b> One strategy will not suit every account.</li>
          <li><b>Privacy is checked at read time.</b> A cached feed must not show a post from someone who has since blocked you.</li>
          <li><b>Left out of the simulator:</b> direct messages, stories expiry, live video, ads, moderation and search ranking. Each is a system of its own.</li>
        </ul>
      </div>
    </>
  );
}

function Schema() {
  return (
    <>
      {SCHEMA.map((s) => (
        <div key={s.title} className="panel">
          <div className="ig-title"><h3>{s.title}</h3><Badge level="general" /></div>
          <pre className="ig-code">{s.code}</pre>
          <p className="ig-blurb">{s.note}</p>
        </div>
      ))}
    </>
  );
}

function Apis() {
  return (
    <div className="panel">
      <div className="ig-title"><h3>A reference API</h3><Badge level="general" /></div>
      <div className="ig-scroll">
        <table className="ig-table">
          <thead><tr><th>Endpoint</th><th>What to know</th></tr></thead>
          <tbody>
            {APIS.map(([method, path, note]) => <tr key={path}><th><span className={`ig-method ${method.toLowerCase()}`}>{method}</span><code>{path}</code></th><td>{note}</td></tr>)}
          </tbody>
        </table>
      </div>
      <p className="ig-note">These are not Instagram’s real endpoints.</p>
    </div>
  );
}

const VIEWS = { compare: Compare, req: Requirements, data: Schema, api: Apis };

export default function Design() {
  const [tab, setTab] = useState('compare');
  const View = VIEWS[tab];
  return (
    <section id="ig-design" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">📐 Design sheet</span>
        <h2>The interview answer, and the honest footnotes</h2>
        <p>The design written down the way you would explain it, with what is and is not known.</p>
      </motion.div>
      <div className="trace-tabs ig-center" role="tablist" aria-label="Design sheet">
        {TABS.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} className={`chip wide ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{label}</button>)}
      </div>
      <motion.div key={tab} className="ig-view" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <View />
      </motion.div>
    </section>
  );
}
