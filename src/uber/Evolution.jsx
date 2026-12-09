import { useState } from 'react';
import { motion } from 'framer-motion';
import Chapter from './Chapter.jsx';
import Flow from './Flow.jsx';
import { Badge, Sources } from './Badge.jsx';

const STAGES = [
  {
    id: 'early', tab: '1 · Early design', when: 'First years', level: 'documented',
    title: 'One Python program and one Postgres database',
    story: 'Uber describes its early architecture as a monolithic backend written in Python that used Postgres for its data, built for a single product in a single city. At that size it was the right design.',
    pains: ['Every feature shares one codebase and one deploy', 'One database holds everything and is a single point of failure', 'Nothing can be scaled on its own'],
    moves: ['Ship it. Learn what the product is before splitting it.'],
    flow: {
      nodes: [['u', 90, 100, '📱 Apps', 'rider + driver', 'user'], ['m', 380, 100, '🐍 Monolith', 'dispatch, trips, billing', 'hot'], ['d', 660, 100, '🐘 PostgreSQL', 'one database', 'data']],
      edges: [['u', 'm', 'requests'], ['m', 'd', 'everything']],
    },
    sources: ['pg', 'soa'],
    run: 'early', cta: 'Run an early-style design',
    note: 'The simulator’s early setup also adds polling and driver positions written to the database. That is a textbook starting point, not a record of Uber’s first deployment.',
  },
  {
    id: 'services', tab: '2 · Pain: one codebase', when: '2013–2015', level: 'reported',
    title: 'Split the monolith, and give dispatch its own design',
    story: 'As models and features grew, parts became tightly coupled, so Uber moved to services and wrote in 2015 of more than 500. A talk that year described dispatch written mostly in Node.js, sharing work over a gossip-based hash ring called Ringpop, with drivers indexed by Google S2 cells.',
    pains: ['Deploying anything meant deploying everything', 'Teams blocked each other', 'Dispatch sharded by city could not spread a big city’s load well'],
    moves: ['Separate services with clear contracts', 'Spread dispatch state over a ring of servers', 'Index the map in cells'],
    flow: {
      nodes: [['u', 80, 100, '📱 Apps', null, 'user'], ['g', 260, 100, '🚪 API', 'gateway'], ['a', 450, 40, '🤝 Dispatch', 'Node.js + Ringpop', 'new'], ['b', 450, 100, '🧾 Trips', 'service', 'new'], ['c', 450, 165, '🧩 Others', '500+ services', 'new'], ['i', 665, 40, '🗺️ Geo index', 'S2 cells', 'data'], ['d', 665, 135, '🗄️ Datastores', null, 'data']],
      edges: [['u', 'g'], ['g', 'a'], ['g', 'b'], ['g', 'c'], ['a', 'i'], ['b', 'd'], ['c', 'd']],
    },
    sources: ['soa', 'talk', 'doma'],
    run: 'split', cta: 'Run the split-services design',
    note: 'By 2020 Uber reported about 2,200 critical microservices and grouped them into domains, because the sprawl had become a problem of its own.',
  },
  {
    id: 'database', tab: '3 · Pain: database', when: '2014–2016', level: 'documented',
    title: 'Trip data was about to stop fitting',
    story: 'In early 2014 trip growth was filling Postgres, and Uber wrote that its infrastructure would fail to function by the end of the year. It built Schemaless: an append-only store on sharded MySQL, which buffers writes when a database primary is failing and can notify other systems of changes.',
    pains: ['No way to add capacity by adding servers', 'Write-heavy updates were expensive in that setup', 'A deadline measured in months'],
    moves: ['Shard trip data across many MySQL servers', 'Never overwrite: append a new version', 'Prefer accepting the write over reading it back instantly'],
    flow: {
      nodes: [['s', 90, 100, '🧩 Services'], ['l', 340, 100, '📚 Schemaless', 'append-only, routes', 'new'], ['a', 620, 35, '🐬 MySQL shard 1', 'primary + copies', 'data'], ['b', 620, 100, '🐬 MySQL shard 2', 'primary + copies', 'data'], ['c', 620, 165, '🐬 MySQL shard N', 'primary + copies', 'data']],
      edges: [['s', 'l', 'trips'], ['l', 'a'], ['l', 'b'], ['l', 'c']],
    },
    sources: ['schemaless', 'pg'],
    run: 'sqlLocations', cta: 'Drown a database with writes',
  },
  {
    id: 'push', tab: '4 · Pain: polling', when: 'Around 2020', level: 'documented',
    title: 'Apps asking “anything new?” all day',
    story: 'Uber wrote that at one point 80% of requests to its API gateway were polling. It drained batteries and slowed app start-up. The answer was a push platform, RAMEN, with a service that decides when something is worth sending, and priorities and expiry times on each message.',
    pains: ['Most requests carried no news', 'More features meant more things to poll', 'News still arrived late, at the next poll'],
    moves: ['Keep one connection open to each app', 'Push when an event happens', 'Acknowledge, retry and drop stale messages'],
    flow: {
      nodes: [['e', 90, 40, '📨 Trip events', null, 'work'], ['f', 290, 40, '🧠 When to push?', 'triggers', 'new'], ['p', 490, 40, '📡 Push servers', 'open streams', 'new'], ['u', 665, 105, '📱 Apps', null, 'user'], ['g', 380, 165, '🚪 API gateway', 'real requests only']],
      edges: [['e', 'f'], ['f', 'p'], ['p', 'u', 'push'], ['u', 'g', 'when the user acts']],
    },
    sources: ['push', 'grpc'],
    run: 'polling', cta: 'See polling flood the gateway',
  },
  {
    id: 'consistency', tab: '5 · Pain: consistency', when: '2021', level: 'documented',
    title: 'Best-effort consistency ran out of road',
    story: 'The 2014 fulfillment design kept entities in Cassandra and Redis and relied on Ringpop to route each key to one worker. It chose availability and latency over consistency: concurrent writes could overwrite each other, and changes across entities were coordinated in application code. The rebuild used statecharts and database transactions on Google Cloud Spanner.',
    pains: ['“Last write wins” could silently lose a change', 'The system could be inconsistent between steps', 'The ring had a physical size limit'],
    moves: ['Multi-row, multi-table transactions', 'Do follow-up work only after the commit', 'A saga where one transaction cannot cover it'],
    flow: {
      nodes: [['f', 90, 100, '🧾 Fulfillment', 'statecharts'], ['t', 320, 100, '🔒 Transaction', 'all or nothing', 'new'], ['s', 560, 45, '🗄️ Cloud Spanner', 'multi-region', 'data'], ['a', 560, 160, '⏱️ Async tasks', 'after commit', 'work']],
      edges: [['f', 't'], ['t', 's'], ['s', 'a', 'then']],
    },
    sources: ['rearch', 'spanner'],
    run: 'dbPrimary', cta: 'Lose a database primary',
  },
  {
    id: 'today', tab: '6 · Today', when: '2023 onwards', level: 'documented',
    title: 'Cloud, shared platforms and cheaper failover',
    story: 'Published pieces of the newer system: H3 hexagons, gRPC push, batched matching, learned ETA corrections, Kafka with Flink and Pinot, a move from Uber’s own data centres to Oracle and Google clouds that started in 2023, Arm processors, and a failover design that stops keeping a whole idle copy in reserve. How they are wired together is not published, so these arrows are a reference design.',
    pains: ['Every wasted core is paid for continuously', 'A shared platform failing hurts many products at once'],
    moves: ['Rank services by importance', 'Reuse failover capacity for work that can be paused', 'Better price per core'],
    flow: {
      nodes: [['u', 80, 100, '📱 Apps', null, 'user'], ['p', 260, 40, '📡 Push', 'gRPC streams', 'new'], ['g', 260, 165, '🚪 Gateway'], ['m', 460, 40, '🤝 Matching', 'batched · H3', 'new'], ['f', 460, 105, '🧾 Fulfillment', 'Spanner', 'data'], ['k', 460, 170, '📨 Kafka', 'Flink · Pinot', 'data'], ['c', 665, 105, '☁️ Two clouds', 'OCI + GCP, Arm', 'new']],
      edges: [['p', 'u'], ['u', 'g'], ['g', 'm'], ['g', 'f'], ['g', 'k', null, 'dashed'], ['m', 'p'], ['f', 'c'], ['m', 'c'], ['k', 'c']],
    },
    sources: ['h3', 'matching', 'eta', 'kafka', 'arm', 'ufa'],
    run: 'today', cta: 'Run today’s reference design',
  },
];

export default function Evolution({ onRun }) {
  const [id, setId] = useState('early');
  const i = STAGES.findIndex((x) => x.id === id);
  const s = STAGES[i];
  return (
    <Chapter id="ub-story" eyebrow="🕰️ Chapter 2 · Early architecture and scaling pains" title="Each fix creates the next problem"
      lead="Walk the stages, then press the button on each one to feel that problem in the simulator.">
      <div className="ub-tabs" role="tablist" aria-label="Stages">
        {STAGES.map((x) => (
          <button key={x.id} role="tab" aria-selected={x.id === id} className={`ub-tab ${x.id === id ? 'on' : ''}`} onClick={() => setId(x.id)}>
            <b>{x.tab}</b><small>{x.when}</small>
          </button>
        ))}
      </div>

      <motion.div key={id} className="panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="ub-head"><h3 className="ub-h3">{s.title}</h3><Badge level={s.level} /></div>
        <p className="ub-blurb">{s.story}</p>
        <Flow id={`ub-ev-${s.id}`} label={s.title} {...s.flow} />
        <div className="ub-two">
          <div>
            <h4>🔥 What hurts</h4>
            <ul className="ub-list">{s.pains.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
          <div>
            <h4>🔧 What changes</h4>
            <ul className="ub-list">{s.moves.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        </div>
        {s.note && <p className="ub-note">{s.note}</p>}
        <div className="ub-actions">
          <button className="btn primary" onClick={() => onRun(s.run)}>▶ {s.cta}</button>
          {i < STAGES.length - 1 && <button className="btn" onClick={() => setId(STAGES[i + 1].id)}>Next stage →</button>}
        </div>
        <Sources keys={s.sources} />
        <p className="ub-note">Dates group changes for teaching and are approximate. The diagrams are simplified.</p>
      </motion.div>
    </Chapter>
  );
}
