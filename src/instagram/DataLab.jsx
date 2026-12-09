import { useState } from 'react';
import { STORES } from './data.js';
import { Badge, Sources } from './Badge.jsx';
import { ArchSvg, ChapterHead, TryIt } from './boxes.jsx';

const MAP = {
  view: [980, 330],
  nodes: [
    { id: 'app', x: 490, y: 45, w: 220, h: 62, icon: '🐍', title: 'Application servers', tone: 'hot' },
    { id: 'mc', x: 150, y: 150, w: 220, h: 70, icon: '⚡', title: 'memcache', sub: 'hot objects, counters' },
    { id: 'pg', x: 400, y: 260, w: 230, h: 80, icon: '🐘', title: 'PostgreSQL shards', sub: 'users · posts · follows', tone: 'good' },
    { id: 'cs', x: 660, y: 260, w: 230, h: 80, icon: '📚', title: 'Cassandra', sub: 'feeds · stories · activity' },
    { id: 'obj', x: 850, y: 150, w: 220, h: 70, icon: '🪣', title: 'Object storage', sub: 'photo & video files' },
  ],
  edges: [['app', 'mc', 'read first'], ['app', 'pg', 'truth'], ['app', 'cs', 'lists'], ['app', 'obj', 'files'], ['mc', 'pg', 'on a miss']],
};

// ---------- ID builder ----------
const EPOCH = Date.UTC(2011, 0, 1);
const LOGICAL = 2000;

function IdLab() {
  const [user, setUser] = useState(31341);
  const [seq, setSeq] = useState(7);
  const [now, setNow] = useState(() => Date.now());
  const safeUser = Math.max(0, Math.floor(Number(user) || 0));
  const shard = safeUser % LOGICAL;
  const ms = now - EPOCH;
  const id = (BigInt(ms) << 23n) | (BigInt(shard) << 10n) | BigInt(seq);
  const bits = id.toString(2).padStart(64, '0');
  const parts = [
    { name: '41 bits · time', value: `${ms.toLocaleString('en-US')} ms since the epoch`, bits: bits.slice(0, 41), cls: 'time' },
    { name: '13 bits · shard', value: `shard ${shard}`, bits: bits.slice(41, 54), cls: 'shard' },
    { name: '10 bits · sequence', value: `${seq} of 1,024`, bits: bits.slice(54), cls: 'seq' },
  ];

  return (
    <div className="panel">
      <div className="ig-title"><h3>🔑 Build an ID that knows where it lives</h3><Badge level="reported" /></div>
      <p className="ig-blurb">With many databases, “auto-increment” would hand out the same number twice. Instagram’s published scheme (as reported) builds each 64-bit ID inside PostgreSQL from three pieces.</p>
      <div className="ig-journey">
        <label>Author’s user ID<input type="number" min="0" value={user} onChange={(e) => setUser(e.target.value)} /></label>
        <label>Sequence number: {seq}<input type="range" min="0" max="1023" value={seq} onChange={(e) => setSeq(+e.target.value)} /></label>
        <button className="btn small" onClick={() => setNow(Date.now())}>🕒 New timestamp</button>
      </div>
      <div className="ig-bits" aria-label="The 64 bits of the ID">
        {parts.map((p) => (
          <div key={p.cls} className={p.cls}>
            <code>{p.bits}</code>
            <b>{p.name}</b>
            <span>{p.value}</span>
          </div>
        ))}
      </div>
      <p className="ig-id">ID = <code>{id.toString()}</code></p>
      <ul className="ig-list">
        <li><b>Sorts by time</b>, because the time sits in the highest bits: “newest posts” is just “largest IDs”.</li>
        <li><b>Names its shard</b>: given only the ID, code knows which database to ask. Here {safeUser} mod {LOGICAL} = {shard}.</li>
        <li><b>No central ID service</b> to scale or to lose. The catch: it trusts each machine’s clock not to jump backwards.</li>
      </ul>
      <p className="ig-note">The 2,000 logical shards and the 2011 epoch are choices for this demo.</p>
      <Sources keys={['ids']} />
    </div>
  );
}

// ---------- logical vs physical shards ----------
const SHARDS = 24;
const COLORS = ['#4cc9f0', '#f5c542', '#2ecc71', '#b57bff', '#ff9e3d', '#ff7ac6', '#8fd14f', '#7aa2ff'];

// Each new server takes only what it needs, always from whoever holds the most.
function assign(servers) {
  const owner = Array(SHARDS).fill(0);
  for (let s = 1; s < servers; s++) {
    for (let k = 0; k < Math.floor(SHARDS / (s + 1)); k++) {
      const load = Array.from({ length: s }, (_, i) => owner.filter((o) => o === i).length);
      const from = load.indexOf(Math.max(...load));
      owner[owner.lastIndexOf(from)] = s;
    }
  }
  return owner;
}

function ShardLab() {
  const [n, setN] = useState(3);
  const now = assign(n);
  const before = assign(Math.max(1, n - 1));
  const movedLogical = n === 1 ? 0 : now.filter((o, i) => o !== before[i]).length;
  const movedModulo = n === 1 ? 0 : Array.from({ length: SHARDS }, (_, i) => i).filter((i) => i % n !== i % (n - 1)).length;

  return (
    <div className="panel">
      <div className="ig-title"><h3>🧩 Add a database server without reshuffling the world</h3><Badge level="general" /></div>
      <p className="ig-blurb">Data is split into many small <b>logical shards</b> from the start. Physical servers just hold a set of them, so growing means moving a few whole shards.</p>
      <label className="ig-slider">
        <span>Physical database servers<b>{n}</b></span>
        <input type="range" min="1" max="8" value={n} onChange={(e) => setN(+e.target.value)} aria-label="Physical database servers" />
      </label>
      <div className="ig-shards">
        {now.map((o, i) => (
          <div key={i} className={n > 1 && o !== before[i] ? 'moved' : ''} style={{ '--c': COLORS[o] }} title={`Logical shard ${i} is on server ${o + 1}`}>
            <b>s{i}</b><span>srv {o + 1}</span>
          </div>
        ))}
      </div>
      <div className="ig-sums" aria-live="polite">
        <div><b className="green">{movedLogical} of {SHARDS}</b><span>pieces move with a shard map (outlined above)</span></div>
        <div><b className="red">{movedModulo} of {SHARDS}</b><span>would move with “hash mod number of servers”</span></div>
      </div>
      <p className="ig-note">The comparison is for going from {Math.max(1, n - 1)} to {n} server{n > 1 ? 's' : ''}. Instagram reportedly used thousands of logical shards; 24 fit on a screen.</p>
    </div>
  );
}

export default function DataLab({ run }) {
  return (
    <section id="ig-data" className="section">
      <ChapterHead n="5 · Database decisions" title="Different data, different stores">
        Ask of each kind of data: how is it read, how often is it written, and how wrong may it be for a moment?
      </ChapterHead>
      <div className="panel">
        <ArchSvg id="stores" label="Which data lives in which store" {...MAP} />
        <div className="ig-scroll">
          <table className="ig-table">
            <thead><tr><th>Data</th><th>Store</th><th>Consistency</th><th>Why</th><th>Evidence</th></tr></thead>
            <tbody>
              {STORES.map((s) => (
                <tr key={s.data}><th>{s.data}</th><td>{s.store}</td><td>{s.consistency}</td><td>{s.why}</td><td><Badge level={s.level} /></td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <Sources keys={['qcon', 'tao', 'explore']} />
      </div>
      <IdLab />
      <ShardLab />
      <div className="ig-center ig-row">
        <TryIt run={run} id="primaryDies">Kill a primary</TryIt>
        <TryIt run={run} id="noReplica">Kill one with no replica</TryIt>
      </div>
    </section>
  );
}
