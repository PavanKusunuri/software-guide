import { useState } from 'react';
import { ArchSvg } from '../instagram/boxes.jsx';
import { fmt } from '../sim/netflix.js';

const VIEW = {
  view: [980, 380],
  nodes: [
    { id: 'user', x: 90, y: 190, w: 140, h: 64, icon: '🧑', title: 'Browser' },
    { id: 'lb', x: 280, y: 190, w: 140, h: 64, icon: '⚖️', title: 'Load balancer', tone: 'hot' },
    { id: 'app', x: 490, y: 190, w: 170, h: 70, icon: '🧩', title: 'App servers', sub: 'stateless', tone: 'good' },
    { id: 'rl', x: 490, y: 55, w: 170, h: 56, icon: '🚦', title: 'Rate limiter' },
    { id: 'kgs', x: 490, y: 325, w: 170, h: 64, icon: '🔑', title: 'Key allocator', sub: 'hands out ID blocks' },
    { id: 'cache', x: 730, y: 110, w: 170, h: 66, icon: '⚡', title: 'Redis cache', sub: 'hot links' },
    { id: 'db', x: 730, y: 250, w: 170, h: 76, icon: '🗄️', title: 'Sharded store', sub: 'key → long URL' },
    { id: 'q', x: 900, y: 345, w: 150, h: 58, icon: '📨', title: 'Click queue', sub: 'async analytics' },
  ],
  edges: [['user', 'lb'], ['lb', 'app'], ['app', 'rl'], ['app', 'cache'], ['app', 'db'], ['app', 'kgs'], ['cache', 'db', 'on a miss'], ['app', 'q']],
};

const FLOWS = {
  create: {
    title: '✍️ Create a short link',
    steps: [
      { lit: ['user', 'lb', 'user>lb'], text: 'POST /links with the long URL (and maybe a custom alias).' },
      { lit: ['lb', 'app', 'lb>app'], text: 'The load balancer picks any app server. They hold no state, so any will do.' },
      { lit: ['app', 'rl', 'app>rl'], text: 'The rate limiter checks this API key. Over the limit? Answer 429 and stop.' },
      { lit: ['app', 'kgs', 'app>kgs'], text: 'Take the next number from a block the allocator gave this server earlier (no network call per link), and write it in base62: 125000 → "00v5g".' },
      { lit: ['app', 'db', 'app>db'], text: 'Store key → long URL. A unique constraint on the key is the safety net: if two writers ever clash, the insert fails and we retry.' },
      { lit: ['app', 'cache', 'app>cache'], text: 'Optionally warm the cache, because a new link is often shared and clicked right away.' },
    ],
  },
  hit: {
    title: '⚡ Click: cache hit',
    steps: [
      { lit: ['user', 'lb', 'user>lb'], text: 'GET /00v5g arrives from someone who clicked the link.' },
      { lit: ['lb', 'app', 'lb>app'], text: 'Any app server takes it.' },
      { lit: ['app', 'cache', 'app>cache'], text: 'Look the key up in Redis. Found: it is already in memory. About 1 ms.' },
      { lit: ['app', 'q', 'app>q'], text: 'Drop a click event on a queue and move on. Counting is done later, so it never slows the redirect.' },
      { lit: ['app', 'lb', 'user', 'lb>app'], text: 'Reply 302 with Location: the long URL. The browser takes it from there.' },
    ],
  },
  miss: {
    title: '🐢 Click: cache miss',
    steps: [
      { lit: ['user', 'lb', 'app', 'user>lb', 'lb>app'], text: 'The click arrives and an app server takes it, as before.' },
      { lit: ['app', 'cache', 'app>cache'], text: 'Redis does not have this key (rarely clicked, or evicted).' },
      { lit: ['cache', 'db', 'cache>db'], text: 'Read the sharded store. The key tells us which shard holds it, so exactly one database is asked.' },
      { lit: ['app', 'cache', 'db', 'app>db'], text: 'Fill the cache so the next click is a hit. If the key does not exist anywhere, cache that fact briefly too, so scanners cannot hammer the database with made-up keys.' },
      { lit: ['app', 'q', 'app>q'], text: 'Queue the click event and redirect.' },
    ],
  },
};

export function Architecture() {
  const [id, setId] = useState('create');
  const [i, setI] = useState(0);
  const f = FLOWS[id];
  const step = f.steps[i];
  const lit = new Set(step.lit);
  return (
    <div className="panel us-lab">
      <div className="us-title"><h3>🧭 Follow a request through the system</h3></div>
      <div className="us-row">
        {Object.entries(FLOWS).map(([k, v]) => <button key={k} className={`chip ${id === k ? 'on' : ''}`} onClick={() => { setId(k); setI(0); }}>{v.title}</button>)}
      </div>
      <ArchSvg id="us" label="URL shortener architecture" {...VIEW} lit={lit} />
      <div className="us-stepbox">
        <b>Step {i + 1} of {f.steps.length}</b>
        <p>{step.text}</p>
        <div className="us-row">
          <button className="btn small" disabled={i === 0} onClick={() => setI(i - 1)}>← Back</button>
          <button className="btn small primary" disabled={i === f.steps.length - 1} onClick={() => setI(i + 1)}>Next →</button>
        </div>
      </div>
    </div>
  );
}

export function Failures() {
  const [dead, setDead] = useState({});
  const toggle = (k) => setDead((d) => ({ ...d, [k]: !d[k] }));
  const reads = 100000; const hit = dead.cache ? 0 : 0.95;
  const dbLoad = reads * (1 - hit);
  const dbCap = dead.shard ? 8000 : 10000 * 4; // 4 shards; losing one leaves 3 replicas' worth
  const cap = dead.shard ? 30000 : 40000;
  const limiterOff = dead.limiter;
  const writes = limiterOff ? 20000 : 1200;
  const writeCap = 5000;
  const KGS = dead.kgs;
  const issues = [];
  if (dbLoad > cap) issues.push(`Reads reaching the database (${fmt(dbLoad, 0)}/s) exceed what it can serve (${fmt(cap, 0)}/s). Redirects slow down, then fail.`);
  if (writes > writeCap) issues.push(`A scraper creates ${fmt(writes, 0)} links per second against a write capacity of ${fmt(writeCap, 0)}/s: real users cannot create links, and the key space burns down.`);
  if (dead.shard) issues.push('Keys on the lost shard cannot be read until its replica is promoted. About 1 in 4 links fail meanwhile.');
  if (KGS) issues.push('App servers keep creating links from the ID blocks they already hold. Only when a block runs out do creates stall: a short outage is invisible.');
  if (!issues.length) issues.push('Everything is healthy: 95% of clicks are served from memory.');

  const bad = dbLoad > cap || writes > writeCap;
  return (
    <div className="panel us-lab">
      <div className="us-title"><h3>🧯 Break it, then see what holds</h3></div>
      <p className="us-blurb">Scenario: 100,000 clicks/s at peak. Switch parts off and read what happens.</p>
      <div className="us-row">
        {[['cache', '⚡ Kill the cache'], ['shard', '🗄️ Lose a database shard'], ['limiter', '🚦 Remove rate limiting'], ['kgs', '🔑 Key allocator down']].map(([k, label]) => (
          <button key={k} className={`chip ${dead[k] ? 'on danger' : ''}`} onClick={() => toggle(k)}>{dead[k] ? '✖ ' : ''}{label}</button>
        ))}
      </div>
      <div className="us-gauge">
        <div><small>Database read load vs capacity</small>
          <div className="us-meter"><u style={{ width: `${Math.min(100, (dbLoad / cap) * 100)}%`, background: dbLoad > cap ? '#ff3b4e' : '#2ecc71' }} /></div>
          <b>{fmt(dbLoad, 0)} / {fmt(cap, 0)} per second</b></div>
        <div><small>Link creation vs capacity</small>
          <div className="us-meter"><u style={{ width: `${Math.min(100, (writes / writeCap) * 100)}%`, background: writes > writeCap ? '#ff3b4e' : '#2ecc71' }} /></div>
          <b>{fmt(writes, 0)} / {fmt(writeCap, 0)} per second</b></div>
      </div>
      <ul className={`us-issues ${bad ? 'bad' : ''}`}>{issues.map((t) => <li key={t}>{t}</li>)}</ul>
      <div className="us-lesson"><b>Design takeaway:</b> the cache is not an optimisation here — at 95% hits it is what makes the database 20× smaller. That is why real systems run the cache as a replicated cluster and add request coalescing so one miss does not become a thousand.</div>
    </div>
  );
}
