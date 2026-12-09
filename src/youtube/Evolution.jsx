import { useState } from 'react';
import { motion } from 'framer-motion';
import Flow from './Flow.jsx';
import { Badge, Sources } from './Badge.jsx';

const STAGES = [
  {
    id: 'early',
    tab: '1 · Early design',
    when: '2005',
    title: 'A small LAMP-style site that happens to serve video',
    level: 'reported',
    story: 'Founded in February 2005. The stack described two years later: Linux, Apache, MySQL and Python, with lighttpd for video because Apache had too much overhead for it. Simple, quick to change, and a handful of people could run it.',
    pains: ['Every new viewer costs real bandwidth from your own machines', 'One database server is one point of failure', 'Anything slow happens on the same machines that answer pages'],
    moves: ['Ship it. At this size the simple design is the right design.'],
    flow: {
      nodes: [['u', 90, 100, '👥 Viewers', null, 'user'], ['w', 350, 55, '⚙️ Web server', 'Apache + Python'], ['v', 350, 150, '🎞️ Video server', 'lighttpd', 'hot'], ['d', 640, 55, '🗄️ MySQL', 'one server', 'data'], ['f', 640, 150, '🗃️ Disks', 'videos + thumbnails']],
      edges: [['u', 'w', 'pages'], ['u', 'v', 'video'], ['w', 'd', 'queries'], ['v', 'f']],
    },
    sources: ['hs2008'],
    run: { era: 'y2005', say: '🕰️ 2005 loaded. Push the viewer slider up and find the first thing that breaks.' },
    cta: 'Run the 2005 design',
  },
  {
    id: 'bytes',
    tab: '2 · Pain: bytes',
    when: '2006',
    title: 'Video bandwidth and a mountain of tiny thumbnails',
    level: 'reported',
    story: 'Views went from 30 million a day (March 2006) to 100 million (July 2006). Each video was served by a small cluster; popular videos moved to a third-party content delivery network, while rarely watched ones stayed in the company’s own sites. Thumbnails, about four per video, turned out to be a storm of tiny reads: one caching setup is reported to have fallen from 300 requests a second to 20.',
    pains: ['Disks and network cards saturate long before CPUs do', 'Millions of small files make file systems crawl', 'Traffic for a hit video arrives all at once'],
    moves: ['Popular videos to a CDN, long tail from your own servers', 'Video served by dedicated machines, separate from the web tier', 'Thumbnails moved to Bigtable, a distributed store'],
    flow: {
      nodes: [['u', 90, 100, '👥 Viewers', null, 'user'], ['c', 330, 35, '📡 CDN', 'popular videos', 'new'], ['w', 330, 100, '⚙️ Web servers', 'behind a balancer'], ['v', 330, 170, '🎞️ Video clusters', 'long tail', 'hot'], ['t', 620, 100, '🖼️ Bigtable', 'thumbnails', 'new'], ['d', 620, 170, '🗄️ MySQL', null, 'data']],
      edges: [['u', 'c', 'hits'], ['u', 'w'], ['u', 'v', 'rare'], ['w', 't'], ['w', 'd']],
    },
    sources: ['hs2008'],
    run: { era: 'y2005', patch: { viewers: 60_000, uploads: 1 }, say: '🔥 2005 design, 2006 traffic. Look at what turns red, then press “Apply fix” step by step.' },
    cta: 'Put 2006 traffic on the 2005 design',
  },
  {
    id: 'reads',
    tab: '3 · Pain: database',
    when: '2006–2007',
    title: 'Replicas, then replica lag',
    level: 'reported',
    story: 'The database went from a single server to one primary with several read replicas. Copies apply writes one after another, so as writes grew the replicas fell behind and people saw old data. One stop-gap split the replicas into a pool just for watching videos and a pool for everything else, protecting the thing that mattered most.',
    pains: ['Every replica must replay every write: more copies add no write capacity', 'Replica lag shows people stale data, even their own changes', 'Cache misses and big queries hit the same machines'],
    moves: ['Read replicas and in-memory caching', 'A separate replica pool for video watching', 'Query tuning, then partitioning'],
    flow: {
      nodes: [['w', 90, 100, '⚙️ Web servers'], ['m', 300, 40, '⚡ Caches', 'hot rows, objects', 'new'], ['p', 360, 140, '🗄️ Primary', 'all writes', 'hot'], ['r1', 620, 60, '🗄️ Watch pool', 'replicas', 'data'], ['r2', 620, 170, '🗄️ General pool', 'replicas', 'data']],
      edges: [['w', 'm', 'read first'], ['w', 'p', 'writes'], ['p', 'r1', 'replicate', 'dashed'], ['p', 'r2', 'replicate', 'dashed']],
    },
    sources: ['hs2008', 'vitess'],
    run: { era: 'y2007', patch: { viewers: 800_000, uploads: 10, replicas: 2 }, size: ['edge', 'video', 'web', 'mcache', 'thumb', 'upload', 'worker', 'events'], say: '🐢 Only the database is struggling. Add replicas (up to 5) and see whether that is enough.' },
    cta: 'Overload the replicas',
  },
  {
    id: 'shards',
    tab: '4 · Shard + Vitess',
    when: '2007–2011',
    title: 'Split the data, then hide the splitting',
    level: 'documented',
    story: 'Writes eventually outgrew the primary, so the data was sharded. Notes from the time report about 30% less hardware and replica lag brought to zero. The cost: the application now had to work out which shard to talk to. Vitess, created at YouTube in 2010, moved that routing into a proxy and managed connections for MySQL.',
    pains: ['Application code is full of shard-routing logic', 'Too many connections for MySQL to hold', 'Re-splitting shards by hand is risky'],
    moves: ['Shard by a key so each query touches one shard', 'Put a proxy (Vitess) between application and database', 'Keep MySQL, which the team understood'],
    flow: {
      nodes: [['w', 90, 100, '⚙️ Application', 'one logical DB'], ['v', 300, 100, '🧭 Vitess', 'routes + pools', 'new'], ['s1', 580, 35, '🗄️ Shard 1', 'primary + replicas', 'data'], ['s2', 580, 100, '🗄️ Shard 2', 'primary + replicas', 'data'], ['s3', 580, 170, '🗄️ Shard N', 'primary + replicas', 'data']],
      edges: [['w', 'v', 'SQL'], ['v', 's1'], ['v', 's2'], ['v', 's3']],
    },
    sources: ['vitess', 'hs2008'],
    run: { era: 'y2012', say: '🧩 Sharded design loaded. Take down a primary (the P tile) and watch the failover.' },
    cta: 'Run the sharded design',
  },
  {
    id: 'compute',
    tab: '5 · Pain: encoding',
    when: '2015–2021',
    title: 'Better compression needs more compute than CPUs can give',
    level: 'documented',
    story: 'VP9 sends noticeably fewer bytes than H.264 but costs about five times more to encode, and with software it could only be afforded for the most popular videos, after upload. Google started a custom video chip project in 2015 and in 2021 described the result: 20 to 33 times better compute efficiency, making H.264 and VP9 possible at upload time.',
    pains: ['Uploads grow, and every codec multiplies the work', 'Software encoding of high resolutions is slow and costly', 'Bandwidth savings are locked behind encoding cost'],
    moves: ['Split videos into chunks and encode them in parallel', 'One decode, many outputs per task', 'Custom accelerator hardware (VCU), with software as the fallback'],
    flow: {
      nodes: [['u', 90, 100, '⬆️ Upload', null, 'user'], ['q', 285, 100, '📨 Work queue', 'task graph', 'new'], ['a', 480, 40, '🎬 VCU pool', 'chunks in parallel', 'new'], ['b', 480, 165, '🎬 CPU pool', 'fallback', 'work'], ['s', 670, 100, '🗃️ Renditions', 'H.264 + VP9', 'data']],
      edges: [['u', 'q'], ['q', 'a', 'chunks'], ['q', 'b', 'retry', 'dashed'], ['a', 's'], ['b', 's']],
    },
    sources: ['argos', 'vcuBlog'],
    run: { era: 'y2012', patch: { uploads: 500, codec: 'all' }, size: ['upload'], say: '🎬 500 hours a minute, VP9 for everything, on CPUs. Watch the publish delay.' },
    cta: 'Try VP9-for-all on CPUs',
  },
  {
    id: 'today',
    tab: '6 · Today',
    when: 'Today',
    title: 'Push bytes to the edge, keep everything else separate',
    level: 'documented',
    story: 'Published pieces of the modern system: cache nodes inside internet providers’ networks, video on Google’s Colossus file system, a global work queue for processing, two-stage machine-learned recommendations and Procella for statistics. How they are wired together today is not published, so the arrows here are a reference design.',
    pains: ['A shared dependency (network, login, routing) can take down many things at once', 'Cost: every wasted byte is multiplied by billions of hours'],
    moves: ['Edge caches close to viewers', 'Specialised stores for each kind of data', 'Several regions, spare capacity and graceful degradation'],
    flow: {
      nodes: [['u', 80, 100, '👥 Viewers', null, 'user'], ['e', 250, 40, '📡 ISP caches', 'Global Cache', 'new'], ['a', 250, 165, '⚙️ API front end'], ['c', 470, 40, '🗃️ Colossus', 'video files', 'data'], ['r', 470, 105, '🧠 Recommend', 'two stages', 'new'], ['d', 470, 170, '🗄️ Metadata', 'sharded', 'data'], ['p', 670, 135, '📈 Procella', 'statistics', 'data']],
      edges: [['u', 'e', 'video'], ['u', 'a'], ['e', 'c', 'miss'], ['a', 'r'], ['a', 'd'], ['r', 'p', null, 'dashed'], ['d', 'p', null, 'dashed']],
    },
    sources: ['ggc', 'colossus', 'argos', 'recs', 'procella'],
    run: { era: 'today', say: '🌍 Planet-scale design loaded. Now try to break it.' },
    cta: 'Run today’s reference design',
  },
];

export default function Evolution({ onRun }) {
  const [id, setId] = useState('early');
  const s = STAGES.find((x) => x.id === id);
  const i = STAGES.indexOf(s);
  return (
    <section id="yt-story" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">🕰️ Chapter 2 · Early architecture and scaling pains</span>
        <h2>Each fix creates the next problem</h2>
        <p>Walk the stages, then press the button on each one to feel that problem in the simulator.</p>
      </motion.div>

      <div className="yt-tabs" role="tablist" aria-label="Stages">
        {STAGES.map((x) => (
          <button key={x.id} role="tab" aria-selected={x.id === id} className={`yt-tab ${x.id === id ? 'on' : ''}`} onClick={() => setId(x.id)}>
            <b>{x.tab}</b><small>{x.when}</small>
          </button>
        ))}
      </div>

      <motion.div key={id} className="panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h3 className="yt-h3">{s.title} <Badge level={s.level} /></h3>
        <p className="yt-blurb">{s.story}</p>
        <Flow id={`yt-ev-${s.id}`} width={760} height={205} label={s.title} {...s.flow} />
        <div className="yt-two even yt-pm">
          <div>
            <h4>🔥 What hurts</h4>
            <ul className="yt-list">{s.pains.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
          <div>
            <h4>🔧 What changes</h4>
            <ul className="yt-list">{s.moves.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        </div>
        <div className="yt-actions">
          <button className="btn primary" onClick={() => onRun(s.run)}>▶ {s.cta}</button>
          {i < STAGES.length - 1 && <button className="btn" onClick={() => setId(STAGES[i + 1].id)}>Next stage →</button>}
        </div>
        <Sources keys={s.sources} />
        <p className="yt-fine">Dates group changes for teaching and are approximate. The diagrams are simplified.</p>
      </motion.div>
    </section>
  );
}
