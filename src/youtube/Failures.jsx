import { motion } from 'framer-motion';
import { Badge, Sources } from './Badge.jsx';

const DRILLS = [
  { icon: '📡', title: 'Most of the edge dies', impact: 'Video falls back to the origin, which is not sized for it: a cascade.', defence: 'Spare capacity first; then players drop quality instead of stalling.', run: { era: 'today', kill: { edge: 0.7 }, say: '📡 70% of the edge is down and players are dropping quality. Now switch off “Graceful fallbacks”.' } },
  { icon: '🗄️', title: 'A primary database dies', impact: 'Writes to that shard pause; reads continue from replicas.', defence: 'Automatic promotion of a replica.', run: { era: 'y2012', kill: { db: 1 }, say: '🗄️ Shard 1 lost its primary. Watch the failover, then try the same in the 2005 design.' } },
  { icon: '⚡', title: 'The cache disappears', impact: 'All its reads hit the database at once.', defence: 'Many cache nodes, warm before taking traffic, protect the database.', run: { era: 'today', kill: { mcache: 0.75 }, say: '⚡ Three quarters of the cache is gone. See what happens to the database.' } },
  { icon: '🔌', title: 'A whole data centre is lost', impact: 'A share of every tier vanishes together.', defence: 'Several regions with enough headroom in the survivors.', run: { era: 'today', dcDown: true, say: '🔌 One of four data centres is dark. Set “Data centres” to 2 and see the difference.' } },
  { icon: '🎬', title: 'Most transcoders die', impact: 'Nothing breaks for viewers. New videos publish late.', defence: 'The queue holds the work until capacity returns.', run: { era: 'today', kill: { worker: 0.7 }, say: '🎬 70% of transcoders are down. Notice who is hurt, and who is not.' } },
  { icon: '🧠', title: 'Recommendations die', impact: 'Without a fallback, pages wait and fail.', defence: 'Show a simple popular list instead.', run: { era: 'today', kill: { recs: 0.8 }, patch: { fallbacks: false }, say: '🧠 Recommendations are mostly down and fallbacks are OFF. Turn them on.' } },
];

const INCIDENTS = [
  {
    when: '24 February 2008', icon: '🛰️', title: 'Another network claimed YouTube’s addresses', level: 'documented', sources: ['ripe'],
    text: 'Pakistan Telecom began announcing a more specific route for part of YouTube’s address space and an upstream provider passed it on worldwide, so traffic went to the wrong place. RIPE NCC describes it as lasting about two hours.',
    timeline: [['18:47 UTC', 'Hijack begins'], ['20:07', 'YouTube announces the same range'], ['20:18', 'YouTube announces even more specific ranges'], ['21:01', 'Upstream withdraws the bad routes']],
    lesson: 'You can be healthy and still unreachable. Watch from outside, and routing is a dependency.',
  },
  {
    when: '2 June 2019', icon: '🌐', title: 'A configuration change reached too many servers', level: 'documented', sources: ['net2019'],
    text: 'Google says a change meant for a few servers in one region was applied much more widely, cutting network capacity. The network shed larger, less latency-sensitive traffic to keep small latency-sensitive flows. YouTube measured a 2.5% drop of views for one hour, while Google Cloud Storage traffic fell 30%.',
    timeline: [],
    lesson: 'Roll changes out narrowly, decide in advance what to sacrifice, and note how little video from nearby caches had to cross the congested links.',
    note: 'The last half-sentence is our reading, not Google’s.',
  },
  {
    when: '14 December 2020', icon: '🔑', title: 'Sign-in infrastructure ran out of quota', level: 'documented', sources: ['auth2020', 'press2020'],
    text: 'Google’s report says an automated quota change stopped the account ID service’s database from accepting writes, so authentication failed for about 47 minutes. The report does not name YouTube; press coverage at the time reported YouTube among the affected services.',
    timeline: [],
    lesson: 'One shared service can be everyone’s single point of failure, however many replicas the rest has.',
  },
];

export default function Failures({ onRun }) {
  return (
    <section id="yt-failures" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">🧯 Chapter 7 · Failure handling</span>
        <h2>Assume it breaks. Decide what breaks with it.</h2>
        <p>Run each drill in the simulator, then read the impact table in the server room.</p>
      </motion.div>

      <div className="yt-drills">
        {DRILLS.map((d) => (
          <article key={d.title} className="panel">
            <span className="def-icon">{d.icon}</span>
            <h3>{d.title}</h3>
            <p><b>Impact:</b> {d.impact}</p>
            <p><b>Defence:</b> {d.defence}</p>
            <button className="btn small danger" onClick={() => onRun({ ...d.run, target: 'yt-room' })}>💥 Run this drill</button>
          </article>
        ))}
      </div>

      <div className="panel">
        <h3 className="yt-h3">🧱 What fails first, what must not <Badge level="general" /></h3>
        <div className="yt-scroll">
          <table className="yt-table">
            <thead><tr><th>Priority</th><th>Feature</th><th>When things are bad</th></tr></thead>
            <tbody>
              <tr><th>1</th><td>Playing the video you clicked</td><td>Protect at all costs; lower quality before stalling</td></tr>
              <tr><th>2</th><td>Opening a watch page, search</td><td>Serve cached or simpler versions</td></tr>
              <tr><th>3</th><td>Comments, recommendations, like counts</td><td>Hide or show stale data</td></tr>
              <tr><th>4</th><td>Uploads and processing</td><td>Queue and retry; late is acceptable, lost is not</td></tr>
              <tr><th>5</th><td>Analytics, view totals</td><td>Catch up later</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <h3 className="yt-sub">📓 Real incidents</h3>
      <div className="yt-incidents">
        {INCIDENTS.map((x) => (
          <article key={x.when} className="panel">
            <span className="def-icon">{x.icon}</span>
            <small>{x.when}</small>
            <h3>{x.title}</h3>
            <Badge level={x.level} />
            <p>{x.text}</p>
            {x.timeline.length > 0 && <ol>{x.timeline.map(([t, what]) => <li key={t}><b>{t}</b> {what}</li>)}</ol>}
            <p className="yt-lesson">💡 {x.lesson}</p>
            {x.note && <p className="yt-fine">{x.note}</p>}
            <Sources keys={x.sources} />
          </article>
        ))}
      </div>
    </section>
  );
}
