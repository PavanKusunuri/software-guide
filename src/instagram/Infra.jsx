import { useState } from 'react';
import { Badge, Sources } from './Badge.jsx';
import { ArchSvg, Flow, ChapterHead, TryIt } from './boxes.jsx';

const IDS = ['A', 'B', 'C'];
const X = { A: 160, B: 490, C: 820 };

function RegionLab({ run }) {
  const [home, setHome] = useState('B');
  const [action, setAction] = useState('write');
  const [down, setDown] = useState(null);
  const primary = down === 'A' ? 'B' : 'A';
  const serving = home === down ? IDS.find((r) => r !== down) : home;

  const nodes = IDS.flatMap((r) => {
    const dead = r === down;
    const tone = dead ? 'bad' : undefined;
    return [
      { id: `app${r}`, x: X[r], y: 45, w: 250, h: 56, icon: '🐍', title: `Region ${r}: Django`, sub: dead ? 'offline' : r === serving ? 'serving this user' : null, tone: dead ? 'bad' : r === serving ? 'hot' : undefined },
      { id: `mc${r}`, x: X[r], y: 135, w: 250, h: 50, icon: '⚡', title: 'memcache (local only)', tone },
      { id: `pg${r}`, x: X[r], y: 225, w: 250, h: 56, icon: '🐘', title: r === primary ? 'PostgreSQL PRIMARY' : 'PostgreSQL replica', sub: dead ? 'offline' : null, tone: dead ? 'bad' : r === primary ? 'good' : undefined },
      { id: `cs${r}`, x: X[r], y: 315, w: 250, h: 50, icon: '📚', title: 'Cassandra (no leader)', tone },
    ];
  });
  const others = IDS.filter((r) => r !== primary && r !== down);
  const edges = [
    ...IDS.flatMap((r) => [[`app${r}`, `mc${r}`], [`mc${r}`, `pg${r}`]]),
    ...others.map((r) => [`pg${primary}`, `pg${r}`]),
    ...(action === 'write' && serving !== primary ? [[`app${serving}`, `pg${primary}`]] : []),
  ];
  // replication arrows between far regions would hide the middle box, so draw only neighbours
  const drawn = edges.filter(([a, b]) => !(a.startsWith('pg') && b.startsWith('pg') && Math.abs(X[a.slice(2)] - X[b.slice(2)]) > 400));

  const lit = new Set([`app${serving}`]);
  if (action === 'read') [`mc${serving}`, `pg${serving}`, `cs${serving}`, `app${serving}>mc${serving}`, `mc${serving}>pg${serving}`].forEach((k) => lit.add(k));
  else {
    lit.add(`pg${primary}`);
    lit.add(serving === primary ? `mc${serving}` : `app${serving}>pg${primary}`);
    if (serving === primary) { lit.add(`app${serving}>mc${serving}`); lit.add(`mc${serving}>pg${serving}`); }
    others.forEach((r) => { lit.add(`pg${r}`); lit.add(`pg${primary}>pg${r}`); });
  }

  return (
    <div className="panel">
      <div className="ig-title"><h3>🗺️ Follow a request across regions</h3><Badge level="documented" /></div>
      <div className="ig-journey">
        <label>The user is near
          <select value={home} onChange={(e) => setHome(e.target.value)}>{IDS.map((r) => <option key={r} value={r}>Region {r}</option>)}</select>
        </label>
        <label>And is
          <select value={action} onChange={(e) => setAction(e.target.value)}>
            <option value="read">opening the feed (read)</option>
            <option value="write">posting a comment (write)</option>
          </select>
        </label>
        <div className="ig-row">
          {IDS.map((r) => (
            <button key={r} className={`chip wide ${down === r ? 'on danger' : ''}`} aria-pressed={down === r} onClick={() => setDown(down === r ? null : r)}>
              {down === r ? `♻️ Restore ${r}` : `⛔ Lose ${r}`}
            </button>
          ))}
        </div>
      </div>
      <ArchSvg id="regions" label="Three regions with one database primary" view={[980, 350]} nodes={nodes} edges={drawn} lit={lit} />
      <p className="ig-blurb" aria-live="polite">
        {down && home === down && `Region ${down} is gone, so this user is sent to region ${serving}: further away, with a colder cache. `}
        {action === 'read'
          ? `The read stays inside region ${serving}: cache first, then the local replica or Cassandra. No ocean is crossed.`
          : serving === primary
            ? `The write is handled in region ${serving}, where the primary is. It then replicates outward.`
            : `The write travels from region ${serving} to the primary in region ${primary}, then replicates back. It is slower than a read, on purpose: one place decides.`}
        {down === 'A' && ' Region A held the primary, so a replica in B was promoted. Anything A had not yet replicated may be missing.'}
      </p>
      <p className="ig-note">The 2016 slides describe this pattern: one PostgreSQL primary with replicas in each region, local reads, cross-region writes, a masterless Cassandra and per-region memcache. Three regions and these names are for the demo.</p>
      <div className="ig-foot">
        <TryIt run={run} id="region3">Lose a region at 300M users</TryIt>
        <Sources keys={['qcon', 'multidc']} />
      </div>
    </div>
  );
}

const TIMELINE = [
  { when: '2010–2012', title: 'On Amazon Web Services', text: 'EC2, S3, CloudFront and load balancers. Rented, so a tiny team could grow.', level: 'reported', src: 'hs2011' },
  { when: 'April 2012', title: 'Facebook acquires Instagram', text: 'Android launched the same month.', level: 'documented', src: 'qcon' },
  { when: '2013–2014', title: 'Into Facebook’s data centres', text: 'The whole back end moved without taking the service down, reportedly over about a year.', level: 'reported', src: 'migrate' },
  { when: '2014 onwards', title: 'Several data centres', text: 'Storage replicated; memcache and compute kept local to each site.', level: 'documented', src: 'qcon' },
];

export default function Infra({ run }) {
  return (
    <section id="ig-infra" className="section">
      <ChapterHead n="6 · Infrastructure" title="Where it runs, and how it changes safely">
        Machines, regions and the path a line of code takes to production.
      </ChapterHead>
      <div className="ig-miles">
        {TIMELINE.map((t) => (
          <div key={t.when} className="panel">
            <small>{t.when}</small>
            <h3>{t.title}</h3>
            <p>{t.text}</p>
            <Badge level={t.level} />
            <Sources keys={[t.src]} />
          </div>
        ))}
      </div>
      <RegionLab run={run} />
      <div className="panel">
        <div className="ig-title"><h3>🚀 Shipping code, 2016</h3><Badge level="documented" /></div>
        <Flow steps={['code review', 'unit tests', 'commit to main', 'canary', 'load test', 'everyone']} tone="good" />
        <div className="ig-sums">
          <div><b>40–50</b><span>rollouts a day</span></div>
          <div><b>60–80</b><span>diffs a day</span></div>
          <div><b>120+</b><span>engineers committed in a month</span></div>
        </div>
        <p className="ig-blurb">No long-lived branches: unfinished features sit on the main branch, switched off by configuration. Small releases make a bad one easy to find and revert.</p>
        <p className="ig-blurb">To know how much a server can take, the slides show load testing by deliberately sending some servers more traffic than the rest, and tracking CPU instructions per endpoint to catch regressions.</p>
        <Sources keys={['qcon']} />
      </div>
    </section>
  );
}
