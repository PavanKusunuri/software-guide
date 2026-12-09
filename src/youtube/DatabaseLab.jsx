import { useState } from 'react';
import { motion } from 'framer-motion';
import Flow from './Flow.jsx';
import { Badge, Sources } from './Badge.jsx';

const STORES = [
  ['Video files and renditions', 'Distributed file system (Colossus)', 'Huge, immutable, read as streams', 'documented', 'colossus'],
  ['Users, videos, comments, subscriptions', 'MySQL, sharded, behind Vitess', 'Relationships and correctness; team already knew MySQL', 'documented', 'vitess'],
  ['Thumbnails', 'Bigtable (as of 2008)', 'Billions of tiny objects fetched by key', 'reported', 'hs2008'],
  ['Statistics shown on pages and dashboards', 'Procella', 'Scans and sums over enormous event data, answered fast', 'documented', 'procella'],
  ['Hot rows', 'In-memory cache', 'Same data read millions of times', 'reported', 'hs2008'],
  ['Transcoding work', 'Global work queue', 'Tasks that can wait and be retried', 'documented', 'argos'],
];

const SHARDS = 8;
const KEYS = { video: 'video_id (hashed)', channel: 'channel_id (hashed)', month: 'upload month (ranges)' };
const QUERIES = { watch: '▶️ Open one watch page', channel: '📺 List one channel’s videos', newest: '🆕 Newest uploads', viral: '🔥 One video goes viral' };
const ALL = Array.from({ length: SHARDS }, (_, i) => i);

// which shards does a query touch, and how hard?  [shards, verdict, explanation]
const RESULTS = {
  video: {
    watch: [[2], 'good', 'The video id says exactly which shard to ask. One server does the work.'],
    channel: [ALL, 'bad', 'A channel’s videos are scattered by id, so every shard must be asked and the answers merged. Fix: keep a second table (an index) keyed by channel.'],
    newest: [ALL, 'warn', 'Every shard must be asked for its newest rows. Acceptable only if it is rare or cached.'],
    viral: [[2], 'warn', 'One video lives on one shard, so more shards will not help. A cache in front absorbs the reads.'],
  },
  channel: {
    watch: [[5], 'warn', 'One shard, but only if the request knows the channel. With just a video id you need a lookup table first.'],
    channel: [[5], 'good', 'All of a channel’s videos and their comments sit together.'],
    newest: [ALL, 'warn', 'Every shard must be asked.'],
    viral: [[5], 'bad', 'A giant channel puts all its popularity on one shard, and it cannot be split by adding shards.'],
  },
  month: {
    watch: [[6], 'warn', 'One shard, if the id tells you the month.'],
    channel: [ALL, 'bad', 'A channel has videos in many months, so many shards are asked.'],
    newest: [[7], 'good', 'All the newest rows are in one place…'],
    viral: [[7], 'bad', '…which is the problem: new uploads and new viral hits all land on the latest shard while the old ones sit idle.'],
  },
};

function ShardLab() {
  const [key, setKey] = useState('video');
  const [query, setQuery] = useState('watch');
  const [hit, verdict, text] = RESULTS[key][query];
  return (
    <div className="panel yt-lab" id="yt-shard">
      <h3 className="yt-h3">🧩 Lab: pick the shard key <Badge level="model" /></h3>
      <p className="yt-blurb">The most consequential database decision after “shard at all”. YouTube’s own keys are not published; this shows the trade-off any such system faces.</p>
      <div className="yt-opts" role="group" aria-label="Shard key">
        <span className="yt-muted">Split rows by</span>
        {Object.entries(KEYS).map(([k, label]) => <button key={k} className={`chip wide ${key === k ? 'on' : ''}`} aria-pressed={key === k} onClick={() => setKey(k)}>{label}</button>)}
      </div>
      <div className="yt-opts" role="group" aria-label="Query">
        <span className="yt-muted">Then run</span>
        {Object.entries(QUERIES).map(([k, label]) => <button key={k} className={`chip wide ${query === k ? 'on' : ''}`} aria-pressed={query === k} onClick={() => setQuery(k)}>{label}</button>)}
      </div>
      <div className="yt-shardrow">
        {ALL.map((i) => <div key={i} className={hit.includes(i) ? `hit ${verdict}` : ''}>🗄️<b>S{i + 1}</b><small>{hit.includes(i) ? (query === 'viral' ? 'on fire' : 'queried') : 'idle'}</small></div>)}
      </div>
      <p className={`yt-verdict ${verdict}`} aria-live="polite"><b>{hit.length} of {SHARDS} shards.</b> {text}</p>
    </div>
  );
}

export default function DatabaseLab() {
  return (
    <section id="yt-database" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">🗄️ Chapter 5 · The database decision</span>
        <h2>Keep MySQL, and build what it was missing</h2>
        <p>The famous choice was not to jump to a new database, but to put a layer in front of the one they had. And only for metadata: <b>the video itself never goes in the database</b>.</p>
      </motion.div>

      <div className="panel">
        <h3 className="yt-h3">One store per kind of data</h3>
        <div className="yt-scroll">
          <table className="yt-table">
            <thead><tr><th>Data</th><th>Where it goes</th><th>Why</th><th>Source</th></tr></thead>
            <tbody>
              {STORES.map(([data, store, why, level, src]) => (
                <tr key={data}><th>{data}</th><td>{store}</td><td>{why}</td><td><Badge level={level} /><Sources keys={[src]} /></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <h3 className="yt-h3">What a Vitess layer does <Badge level="general" /></h3>
        <Flow id="yt-vitess" width={800} height={210} label="The application sends SQL to a Vitess router, which finds the right shard"
          nodes={[
            ['app', 90, 105, '⚙️ Application', 'writes plain SQL'], ['gate', 300, 105, '🧭 Router', 'which shard?', 'new'], ['topo', 300, 30, '🗺️ Topology', 'shard map', 'plain'],
            ['t1', 500, 55, '🔌 Tablet', 'pools, guards', 'new'], ['t2', 500, 160, '🔌 Tablet', 'pools, guards', 'new'], ['m1', 690, 55, '🗄️ MySQL A–M', 'primary + replicas', 'data'], ['m2', 690, 160, '🗄️ MySQL N–Z', 'primary + replicas', 'data'],
          ]}
          edges={[['app', 'gate', 'SQL'], ['topo', 'gate', null, 'dashed'], ['gate', 't1'], ['gate', 't2'], ['t1', 'm1'], ['t2', 'm2']]} />
        <p className="yt-blurb">The application stops caring where rows live: shards can be split or primaries replaced underneath it, and a flood of application connections is funnelled into a small pool. The project’s history documents why YouTube built the routing proxy. The component breakdown above is the open-source project’s design, not a picture of YouTube’s deployment.</p>
        <Sources keys={['vitess']} />
        <p className="yt-fine">Some reports say parts of YouTube have since moved to Google’s Spanner. No official statement was found while writing this lesson, so it is not presented as fact.</p>
      </div>

      <ShardLab />

      <div className="panel">
        <h3 className="yt-h3">⚖️ Consistency, per feature <Badge level="general" /></h3>
        <div className="yt-scroll">
          <table className="yt-table">
            <thead><tr><th>Feature</th><th>Needs</th><th>Read from</th></tr></thead>
            <tbody>
              <tr><th>Payments, ownership of a video, privacy setting</th><td><span className="yt-pill good">Strong</span></td><td>Primary</td></tr>
              <tr><th>Your own comment right after posting</th><td><span className="yt-pill warn">Read your own writes</span></td><td>Primary for a short while, or a replica known to be caught up</td></tr>
              <tr><th>Video title and description</th><td><span className="yt-pill">A little stale is fine</span></td><td>Cache or replica</td></tr>
              <tr><th>View and like counts</th><td><span className="yt-pill">Eventual</span></td><td>Aggregates, minutes to days behind</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
