import { useEffect, useState } from 'react';
import { Badge, Sources, Head } from './Badge.jsx';
import { REGIONS, PLANS, sps } from './models.js';

const END = 60;

function RegionLab() {
  const [down, setDown] = useState('use');
  const [plan, setPlan] = useState('none');
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return undefined;
    const id = setTimeout(() => {
      if (t >= END) setPlaying(false);
      else setT(t + 1);
    }, 180);
    return () => clearTimeout(id);
  }, [playing, t]);

  const now = sps(plan, down, t);
  const lost = REGIONS.find((r) => r.id === down).share;
  const moved = plan === 'dns' ? t >= PLANS.dns.done : plan !== 'none' && t >= PLANS[plan].done;
  const x = (m) => 36 + (m / END) * 700;
  const y = (v) => 140 - v * 1.2;
  const points = Array.from({ length: END * 2 + 1 }, (_, i) => `${x(i / 2)},${y(sps(plan, down, i / 2))}`).join(' ');
  // area between normal and actual = stream starts lost in the first hour
  const missed = Array.from({ length: END }, (_, m) => 100 - sps(plan, down, m + 0.5)).reduce((a, b) => a + b, 0) / 100;

  const restart = () => { setT(0); setPlaying(true); };

  return (
    <div id="nf-regionlab" className="panel nf-lab">
      <h3 className="nf-h3">🌎 Lab: a whole region fails <Badge level="model" /></h3>
      <div className="nf-regions">
        {REGIONS.map((r) => {
          const isDown = r.id === down;
          const load = isDown ? 0 : moved ? Math.round(100 / (1 - lost)) : 100;
          const tipped = !isDown && moved && plan === 'dns';
          return (
            <button key={r.id} className={`nf-region ${isDown ? 'down' : tipped ? 'hot' : ''}`} aria-pressed={isDown} onClick={() => { setDown(r.id); setT(0); setPlaying(false); }}>
              <b>{r.name}</b><small>{r.where}</small>
              <span>{isDown ? '💥 failed' : tipped ? `🔥 ${load}% load, overwhelmed` : `${load}% of normal load`}</span>
            </button>
          );
        })}
      </div>
      <div className="nf-opts" role="group" aria-label="Response plan">
        {Object.entries(PLANS).map(([k, p]) => <button key={k} className={`chip wide ${plan === k ? 'on' : ''}`} aria-pressed={plan === k} onClick={() => { setPlan(k); restart(); }}>{p.label}</button>)}
      </div>
      <div className="nf-flow">
        <svg viewBox="0 0 760 170" style={{ minWidth: 560 }} role="img" aria-label="Stream starts per second during the hour after a region fails">
          {[0, 50, 100].map((v) => <g key={v}><line x1="36" x2="736" y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,.1)" /><text x="30" y={y(v) + 3} fontSize="10" fill="#9aa4b8" textAnchor="end">{v}%</text></g>)}
          {[0, 15, 30, 45, 60].map((m) => <text key={m} x={x(m)} y="160" fontSize="10" fill="#9aa4b8" textAnchor="middle">{m} min</text>)}
          <polyline points={points} fill="none" stroke="#4cc9f0" strokeOpacity=".35" strokeWidth="2" strokeDasharray="4 4" />
          <polyline points={points.split(' ').slice(0, t * 2 + 1).join(' ')} fill="none" stroke="#4cc9f0" strokeWidth="3" />
          <circle cx={x(t)} cy={y(now)} r="5" fill="#fff" />
        </svg>
        <small className="nf-swipe">↔ swipe to see the whole chart</small>
      </div>
      <label className="nf-slider">
        <span>Minutes since the failure <b>{t}</b></span>
        <input type="range" min="0" max={END} value={t} onChange={(e) => { setPlaying(false); setT(+e.target.value); }} />
      </label>
      <div className="nf-sums">
        <div><b className={now < 99 ? 'red' : ''}>{Math.round(now)}%</b><span>streams starting, against normal</span></div>
        <div><b>{Math.round(missed)} min</b><span>worth of starts lost in the hour</span></div>
      </div>
      {PLANS[plan].steps.length > 0 && (
        <ol className="nf-steps">
          {PLANS[plan].steps.map(([name, at]) => <li key={name} className={t >= at ? 'done' : ''}>{t >= at ? '✅' : '⏳'} {name} <small>by minute {at}</small></li>)}
        </ol>
      )}
      <p className={`nf-verdict ${plan === 'ready' ? 'good' : plan === 'dns' ? 'bad' : plan === 'classic' ? 'warn' : ''}`}>
        {plan === 'none' && 'With no response, everyone served by that region stays locked out. Choose a plan.'}
        {plan === 'dns' && 'Moving users before there is room for them takes down the healthy regions too.'}
        {plan === 'classic' && 'It works, but most of the time goes on waiting for new servers to start in the surviving regions.'}
        {plan === 'ready' && 'Keeping shadow capacity ready removes the long wait. Netflix reported this needed no extra infrastructure spend, by using capacity it had already reserved.'}
      </p>
      <p className="nf-fine">Three regions, the failover steps and the 45- and 7-minute totals come from the sources. Traffic shares, detection time and the shape of the curve are invented.</p>
      <Sources keys={['failover', 'chaos']} />
    </div>
  );
}

const DRILLS = [
  { icon: '⚡', title: 'Most of the cache is gone', impact: 'Reads fall through to the database.', defence: 'Many nodes, copies in several zones, warm before serving.', run: { hit: 'cache', patch: { viewers: 950000, api: 34, cache: 1, db: 5, cdn: 15 }, say: '⚡ Three of four cache nodes are gone, and the database takes the hit.' } },
  { icon: '🗄️', title: 'Database nodes fail', impact: 'What is left cannot keep up.', defence: 'Spread and copy data; size for losing a zone.', run: { hit: 'db', patch: { viewers: 1000000, api: 34, cache: 4, db: 1, cdn: 15 }, say: '🗄️ Only one database node left. Press “Apply fix”.' } },
  { icon: '🌍', title: 'Appliances go dark', impact: 'Video spills back to the origin, which was never sized for it.', defence: 'Spare appliances, and more than one place to fetch from.', run: { hit: 'cdn', patch: { viewers: 1000000, api: 34, cache: 4, db: 8, cdn: 2 }, say: '🌍 Most appliances are gone and the origin is drowning.' } },
  { icon: '🖥️', title: 'Two thirds of servers die', impact: 'Requests queue, then time out.', defence: 'Stateless instances replaced automatically.', run: { hit: 'api', patch: { viewers: 1000000, api: 11, cache: 4, db: 8, cdn: 15 }, say: '🖥️ Only 11 servers left. Turn on autoscaling and watch it recover.' } },
  { icon: '🎆', title: 'Everyone arrives at once', impact: 'A design sized for half a million meets two million.', defence: 'Capacity ready before the event; you cannot cache a live moment in advance.', run: { patch: { viewers: 2000000, api: 18, cache: 3, db: 5, cdn: 8 }, say: '🎆 Premiere night. Find every bottleneck, one fix at a time.' } },
  { icon: '🐒', title: 'No spares at all', impact: 'Any single loss is a total outage.', defence: 'At least two of everything that matters.', run: { patch: { viewers: 10000, api: 1, cache: 1, db: 1, cdn: 1 }, say: '🐒 One of everything. Press Chaos Monkey and read what it says.' } },
];

const INCIDENTS = [
  {
    when: 'August 2008', icon: '🗄️', title: 'Database corruption stops DVD shipments', level: 'documented', sources: ['migration'],
    text: 'Netflix says a major database corruption left it unable to ship DVDs to members for three days.',
    lesson: 'A single big database is a single point of failure. This event started the cloud migration.',
  },
  {
    when: '24 December 2012', icon: '🎄', title: 'Load balancers lose their state on Christmas Eve', level: 'documented', sources: ['aws2012', 'engadget'],
    text: 'Amazon says a maintenance process was run against production load-balancer state data by mistake, deleting part of it from 12:24 PM Pacific. At the peak 6.8% of its running load balancers were affected, and service was declared normal the next day. Netflix streaming was disrupted, on some devices for hours.',
    lesson: 'A provider’s regional service can fail in all zones at once. Netflix went on to run in more than one region.',
  },
];

export default function Failures({ onRun }) {
  return (
    <section id="nf-failures" className="section">
      <Head eyebrow="🧯 Chapter 7 · Failure handling" title="Assume it breaks. Practise until it is boring.">
        <p>Lose a region below, then send smaller failures into the simulator.</p>
      </Head>

      <RegionLab />

      <div className="nf-drills">
        {DRILLS.map((d) => (
          <article key={d.title} className="panel">
            <span className="def-icon">{d.icon}</span>
            <h3>{d.title}</h3>
            <p><b>Impact:</b> {d.impact}</p>
            <p><b>Defence:</b> {d.defence}</p>
            <button className="btn small danger" onClick={() => onRun(d.run)}>💥 Run this drill</button>
          </article>
        ))}
      </div>

      <div className="panel">
        <h3 className="nf-h3">🧱 What to show when something is broken <Badge level="documented" /></h3>
        <div className="nf-scroll">
          <table className="nf-table">
            <thead><tr><th>This fails</th><th>The member sees instead</th></tr></thead>
            <tbody>
              <tr><th>Bookmarks (“resume where I was”)</th><td>Playback starts from the beginning</td></tr>
              <tr><th>Personalised recommendations or ratings</th><td>A sensible default list</td></tr>
              <tr><th>A cache in front of a service</th><td>Nothing different: the caller goes to the service directly, slower and with more load</td></tr>
            </tbody>
          </table>
        </div>
        <p className="nf-blurb">The test that matters is whether members can find something and start watching. That is why the health signal is stream starts per second (SPS), not CPU load.</p>
        <Sources keys={['chaos']} />
      </div>

      <div className="nf-levers">
        {[
          ['🐒 Chaos Monkey', 'Terminates random production instances, only in working hours, so someone is there if a service copes badly.'],
          ['🦍 Chaos Kong', 'Simulates losing a whole AWS region by redirecting its users to the others.'],
          ['🧪 Failure injection', 'Makes chosen requests between services fail, for a limited set of users, and compares them with everyone else.'],
        ].map(([name, text]) => (
          <div key={name} className="panel"><h3>{name}</h3><p>{text}</p><Badge level="documented" /></div>
        ))}
      </div>

      <h3 className="nf-sub">📓 Real incidents</h3>
      <div className="nf-incidents">
        {INCIDENTS.map((x) => (
          <article key={x.when} className="panel">
            <span className="def-icon">{x.icon}</span>
            <small>{x.when}</small>
            <h3>{x.title}</h3>
            <Badge level={x.level} />
            <p>{x.text}</p>
            <p className="nf-lesson">💡 {x.lesson}</p>
            <Sources keys={x.sources} />
          </article>
        ))}
      </div>
    </section>
  );
}
