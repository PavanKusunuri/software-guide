import { useState } from 'react';
import { motion } from 'framer-motion';
import Chapter from './Chapter.jsx';
import Flow from './Flow.jsx';
import { Badge, Sources } from './Badge.jsx';

const STORES = {
  memory: 'In-memory index',
  sql: 'One SQL server',
  sharded: 'Sharded MySQL',
  wide: 'Wide-column (Cassandra)',
  newsql: 'Distributed SQL (Spanner)',
  log: 'Event log (Kafka)',
  olap: 'Analytics store (Pinot)',
};

// verdicts are [grade, why]; grades: good, ok, bad
const DATA = [
  {
    id: 'position', icon: '📍', name: 'Latest driver position', shape: 'Millions of writes, only the newest matters, rebuilt within seconds if lost.',
    published: 'The 2015 talk described a geospatial index held by the dispatch servers. Today’s store is not public.', level: 'reported',
    verdicts: {
      memory: ['good', 'Fast writes, fast “who is near?”, and losing it costs only a few seconds.'],
      sql: ['bad', 'Every update is a durable write you throw away moments later. The disk drowns first.'],
      sharded: ['bad', 'Sharding spreads the pain but still pays for durability nobody needs.'],
      wide: ['ok', 'Takes the writes well, but finding neighbours needs careful key design and costs more than memory.'],
      newsql: ['bad', 'Strong, replicated transactions for data that expires in seconds is money burned.'],
      log: ['ok', 'Right for keeping the history of positions, wrong for asking who is near now.'],
      olap: ['bad', 'Built to analyse many rows, not to serve one live lookup.'],
    },
  },
  {
    id: 'trip', icon: '🧾', name: 'Trip in progress', shape: 'Trip, driver and offer must change together. Losing or forking it is unacceptable.',
    published: 'The fulfillment platform was rebuilt on Google Cloud Spanner (2021).', level: 'documented',
    verdicts: {
      memory: ['bad', 'A restart would forget who is in whose car.'],
      sql: ['ok', 'Perfect transactions, until one server cannot hold the load. Where almost everyone should start.'],
      sharded: ['ok', 'Scales, but a change that touches two shards needs a saga in your own code.'],
      wide: ['bad', 'Concurrent writes can overwrite each other. Uber described exactly this with its older design.'],
      newsql: ['good', 'Multi-row, multi-table transactions that still scale out. You pay for it in money and latency.'],
      log: ['bad', 'A log records what happened. It cannot refuse a second assignment on its own.'],
      olap: ['bad', 'Not a transactional database.'],
    },
  },
  {
    id: 'history', icon: '📚', name: 'Trip history and receipts', shape: 'Grows forever, mostly appended, read by trip or user id.',
    published: 'Schemaless, an append-only layer on sharded MySQL, was built for trip data (2014 to 2016).', level: 'documented',
    verdicts: {
      memory: ['bad', 'Far too much data to keep in RAM, and it must survive.'],
      sql: ['bad', 'This is what filled up Uber’s Postgres.'],
      sharded: ['good', 'Add shards as history grows. Reads by id hit one shard.'],
      wide: ['good', 'A reasonable fit for append-heavy history read by key.'],
      newsql: ['ok', 'Works, at a higher price than history needs.'],
      log: ['bad', 'Reading one old receipt means scanning a stream.'],
      olap: ['ok', 'Good for totals across trips, awkward as the record of one trip.'],
    },
  },
  {
    id: 'events', icon: '📨', name: 'Event stream', shape: 'Everything that happens, read by many teams at their own pace.',
    published: 'Kafka, at trillions of messages a day (2021 paper).', level: 'documented',
    verdicts: {
      memory: ['bad', 'A slow consumer would lose data.'],
      sql: ['bad', 'A table used as a queue stops keeping up and slows the real work.'],
      sharded: ['bad', 'You would be building a log on top of a database.'],
      wide: ['ok', 'Can store events, but consumers must work out what is new.'],
      newsql: ['bad', 'Very expensive for an append-only stream.'],
      log: ['good', 'Ordered, replayable and cheap per message. Producers never wait for consumers.'],
      olap: ['bad', 'It consumes streams. It is not the stream.'],
    },
  },
  {
    id: 'analytics', icon: '📈', name: 'Live dashboards and city metrics', shape: 'Sum and group millions of recent events, answer in under a second.',
    published: 'Pinot for low-latency analytics, fed by Kafka and Flink (2021 paper).', level: 'documented',
    verdicts: {
      memory: ['ok', 'Fine for a few fixed counters, painful for new questions.'],
      sql: ['bad', 'Heavy queries on the trip database slow down real rides.'],
      sharded: ['bad', 'Each question has to visit every shard.'],
      wide: ['bad', 'Poor at ad-hoc grouping and totals.'],
      newsql: ['ok', 'Possible, but it competes with transactions for the same budget.'],
      log: ['ok', 'The source of the data, not a query engine.'],
      olap: ['good', 'Column storage built for exactly this.'],
    },
  },
];

const GRADE = { good: '✅ Good fit', ok: '🟡 Workable', bad: '❌ Poor fit' };

const SQL = `-- A textbook sketch of the part that must be exact (not Uber's schema)
CREATE TABLE trip (
  id         UUID PRIMARY KEY,
  city_id    INT  NOT NULL,           -- shard key: a trip stays in one city
  rider_id   BIGINT NOT NULL,
  driver_id  BIGINT,
  status     TEXT NOT NULL,           -- REQUESTED, ACCEPTED, ON_TRIP, DONE, CANCELLED
  version    INT  NOT NULL DEFAULT 0
);

-- one driver, at most one live trip: the database enforces it
CREATE UNIQUE INDEX one_live_trip ON trip (driver_id)
  WHERE status IN ('ACCEPTED', 'ON_TRIP');

-- accept only if still unclaimed; 0 rows updated = someone else was first
UPDATE trip SET driver_id = :driver, status = 'ACCEPTED', version = version + 1
 WHERE id = :trip AND status = 'REQUESTED' AND version = :seen;`;

function Picker() {
  const [kind, setKind] = useState('position');
  const [choice, setChoice] = useState({});
  const data = DATA.find((d) => d.id === kind);
  const picked = choice[kind];
  const verdict = picked && data.verdicts[picked];
  const solved = DATA.filter((d) => choice[d.id] && d.verdicts[choice[d.id]][0] === 'good').length;

  return (
    <div className="panel">
      <div className="ub-head">
        <h3 className="ub-h3">🗄️ Lab: you choose the database</h3>
        <span className="ub-pill">{solved} of {DATA.length} well chosen</span>
      </div>
      <p className="ub-note">There is no single “Uber database”. Pick a kind of data, then pick where to put it.</p>
      <div className="trace-tabs">
        {DATA.map((d) => {
          const g = choice[d.id] && d.verdicts[choice[d.id]][0];
          return (
            <button key={d.id} className={`chip wide ${kind === d.id ? 'on' : ''}`} aria-pressed={kind === d.id} onClick={() => setKind(d.id)}>
              {d.icon} {d.name}{g ? ` ${GRADE[g].split(' ')[0]}` : ''}
            </button>
          );
        })}
      </div>
      <p className="ub-shape"><b>Shape of the data:</b> {data.shape}</p>
      <div className="ub-stores">
        {Object.entries(STORES).map(([key, name]) => (
          <button key={key} className={`ub-store ${picked === key ? data.verdicts[key][0] : ''}`} aria-pressed={picked === key} onClick={() => setChoice((c) => ({ ...c, [kind]: key }))}>{name}</button>
        ))}
      </div>
      {verdict ? (
        <motion.div key={kind + picked} className={`ub-answer ${verdict[0]}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} aria-live="polite">
          <b>{GRADE[verdict[0]]}: {STORES[picked]}</b>
          <p>{verdict[1]}</p>
          <p className="ub-note">What has been published: {data.published} <Badge level={data.level} /></p>
        </motion.div>
      ) : (
        <p className="ub-note">The verdicts are engineering judgement for teaching, not benchmarks.</p>
      )}
    </div>
  );
}

const STORE_TABLE = [
  ['Live driver positions', 'In-memory geospatial index', 'Constant writes, only the newest matters', 'general', null],
  ['Trips in progress (fulfillment)', 'Google Cloud Spanner', 'Several records must change together', 'documented', 'spanner'],
  ['Trip and other business data', 'Schemaless, then Docstore, on MySQL', 'Grows by adding shards; the team trusted MySQL', 'documented', 'schemaless'],
  ['Hot reads', 'Redis inside CacheFront', 'The same rows read millions of times', 'documented', 'cache'],
  ['Events', 'Kafka', 'Many consumers, nobody blocks the producer', 'documented', 'kafka'],
  ['Live analytics', 'Pinot', 'Sums over recent events in under a second', 'documented', 'kafka'],
];

export default function DataChapter({ onTry }) {
  return (
    <Chapter id="ub-database" eyebrow="🗄️ Chapter 5 · The database decision" title="Not one database: one per kind of data"
      lead="The most important database decision is that there is more than one.">
      <div className="panel">
        <h3 className="ub-h3">One store per kind of data</h3>
        <div className="ub-scroll">
          <table className="ub-table">
            <thead><tr><th>Data</th><th>Where it goes</th><th>Why</th><th>Source</th></tr></thead>
            <tbody>
              {STORE_TABLE.map(([data, store, why, level, src]) => (
                <tr key={data}><th>{data}</th><td>{store}</td><td>{why}</td><td><Badge level={level} />{src && <Sources keys={[src]} />}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="ub-note">Each row describes what was published at the time of its source. Which data lives where today is not fully public.</p>
      </div>

      <div className="panel">
        <div className="ub-head"><h3 className="ub-h3">Where one ride’s data goes</h3><Badge level="general" /></div>
        <Flow id="ub-data-flow" width={800} height={210} label="Positions go to a memory index, trip changes to a transactional database, and both feed the event log"
          nodes={[
            ['pos', 90, 50, '📍 Positions', 'every few seconds', 'user'], ['trip', 90, 160, '🧾 Trip changes', 'a few per trip', 'user'],
            ['mem', 320, 50, '🧠 Memory index', 'latest only', 'new'], ['db', 320, 160, '🔒 Transactions', 'source of truth', 'data'],
            ['log', 530, 105, '📨 Event log', 'append, replay', 'work'],
            ['olap', 720, 50, '📈 Dashboards', 'and surge', 'new'], ['cold', 720, 160, '📚 History', 'and training', 'data'],
          ]}
          edges={[['pos', 'mem'], ['trip', 'db'], ['pos', 'log', null, 'dashed'], ['db', 'log', 'changes'], ['log', 'olap'], ['log', 'cold']]} />
        <div className="ub-actions">
          <button className="btn small" onClick={() => onTry('sqlLocations')}>▶ Put positions in the trip database and watch</button>
        </div>
      </div>

      <Picker />

      <div className="ub-two top">
        <div className="panel">
          <div className="ub-head"><h3 className="ub-h3">🐘 → 🐬 Why Uber left Postgres</h3><Badge level="documented" /></div>
          <p className="ub-note">Reasons given in Uber’s 2016 post, about the Postgres version and workload it had then:</p>
          <ul className="ub-list">
            <li><b>Write amplification:</b> a small update could force every index to be updated</li>
            <li><b>Replication bandwidth:</b> physical logs were expensive to ship across the country</li>
            <li><b>Corruption:</b> a bug in some 9.2 releases made replicas show duplicate rows</li>
            <li><b>Replica reads:</b> no true multi-version support on replicas</li>
            <li><b>Upgrades:</b> hard to replicate between major versions</li>
          </ul>
          <p className="ub-note">Postgres has changed a lot since. This is a record of one company’s situation, not a ranking.</p>
          <Sources keys={['pg']} />
        </div>
        <div className="panel">
          <div className="ub-head"><h3 className="ub-h3">🔒 Never give one driver two trips</h3><Badge level="general" /></div>
          <pre className="ub-code">{SQL}</pre>
        </div>
      </div>

      <div className="panel">
        <div className="ub-head"><h3 className="ub-h3">⚖️ Consistency, per feature</h3><Badge level="general" /></div>
        <div className="ub-scroll">
          <table className="ub-table">
            <thead><tr><th>Feature</th><th>Needs</th><th>Read from</th></tr></thead>
            <tbody>
              <tr><th>Who is on which trip, payments</th><td><span className="ub-pill good">Strong</span></td><td>The transactional store</td></tr>
              <tr><th>Your own trip status after tapping</th><td><span className="ub-pill warn">Read your own writes</span></td><td>The primary, or the push that follows the commit</td></tr>
              <tr><th>Cars on the map</th><td><span className="ub-pill">A few seconds stale</span></td><td>Memory index</td></tr>
              <tr><th>Surge level</th><td><span className="ub-pill">Fresh over exact</span></td><td>Stream processing output</td></tr>
              <tr><th>Reports and city totals</th><td><span className="ub-pill">Eventual</span></td><td>Analytics store</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </Chapter>
  );
}
