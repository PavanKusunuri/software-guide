import { useMemo, useState } from 'react';
import { ChapterHead, Badge, Sources } from './parts.jsx';
import { hash64 } from './codes.js';

const COLORS = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#008300', '#9085e9', '#e66767'];
const point = (text) => Number(hash64(text) >> 32n); // a position on a ring of 2^32 steps
const KEYS = Array.from({ length: 4000 }, (_, i) => point(`code-${i}`));
const SHOWN = 96;

function ringOf(shards, vnodes) {
  const ring = [];
  for (let s = 0; s < shards; s++) for (let v = 0; v < vnodes; v++) ring.push([point(`shard-${s}-vnode-${v}`), s]);
  return ring.sort((a, b) => a[0] - b[0]);
}

function owners(mode, shards, vnodes) {
  if (mode === 'mod') return KEYS.map((k) => k % shards);
  const ring = ringOf(shards, vnodes);
  return KEYS.map((k) => {
    // first point clockwise from the key, wrapping round to the start
    let lo = 0;
    let hi = ring.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (ring[mid][0] < k) lo = mid + 1;
      else hi = mid;
    }
    return ring[lo % ring.length][1];
  });
}

const xy = (pos, r) => {
  const a = (pos / 2 ** 32) * Math.PI * 2 - Math.PI / 2;
  return [160 + r * Math.cos(a), 160 + r * Math.sin(a)];
};

function ShardLab() {
  const [mode, setMode] = useState('mod');
  const [vnodes, setVnodes] = useState(50);
  const [shards, setShards] = useState(4);
  const [previous, setPrevious] = useState(null);

  const now = useMemo(() => owners(mode, shards, vnodes), [mode, shards, vnodes]);
  const before = useMemo(() => (previous == null ? null : owners(mode, previous, vnodes)), [mode, previous, vnodes]);
  const moved = before ? now.filter((s, i) => s !== before[i]).length / KEYS.length : null;
  const load = Array.from({ length: shards }, (_, s) => now.filter((o) => o === s).length / KEYS.length);
  const resize = (n) => { setPrevious(shards); setShards(n); };

  return (
    <div className="panel">
      <div className="us-title"><h3>⭕ Which shard holds this code?</h3><Badge level="model" /></div>
      <div className="us-row">
        <button className={`chip wide ${mode === 'mod' ? 'on' : ''}`} aria-pressed={mode === 'mod'} onClick={() => setMode('mod')}>hash % shards</button>
        <button className={`chip wide ${mode === 'ring' ? 'on' : ''}`} aria-pressed={mode === 'ring'} onClick={() => setMode('ring')}>Consistent hashing</button>
        <span className="us-sep" />
        <button className="btn small" disabled={shards <= 2} onClick={() => resize(shards - 1)}>− Remove a shard</button>
        <button className="btn small primary" disabled={shards >= 8} onClick={() => resize(shards + 1)}>+ Add a shard</button>
      </div>
      {mode === 'ring' && (
        <div className="us-row us-gap">
          <span className="us-label">Points per shard</span>
          {[1, 10, 50, 200].map((v) => <button key={v} className={`chip wide ${vnodes === v ? 'on' : ''}`} aria-pressed={vnodes === v} onClick={() => setVnodes(v)}>{v}</button>)}
        </div>
      )}

      <div className="us-ringgrid">
        <svg viewBox="0 0 320 320" className="us-ring" role="img" aria-label={`${SHOWN} sample codes coloured by the shard that owns them, ${shards} shards`}>
          <circle cx="160" cy="160" r="128" fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="2" />
          {mode === 'ring' && vnodes <= 50 && ringOf(shards, vnodes).map(([pos, s], i) => {
            const [x1, y1] = xy(pos, 136);
            const [x2, y2] = xy(pos, vnodes === 1 ? 154 : 146);
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={COLORS[s]} strokeWidth={vnodes === 1 ? 5 : 2} />;
          })}
          {KEYS.slice(0, SHOWN).map((k, i) => {
            const [x, y] = xy(k, i % 2 ? 114 : 128);
            const changed = before && before[i] !== now[i];
            return <circle key={i} cx={x} cy={y} r="5" fill={COLORS[now[i]]} stroke={changed ? '#fff' : 'none'} strokeWidth="2" />;
          })}
          <text x="160" y="154" textAnchor="middle" fontSize="30" fontWeight="800" fill="#f4f6fb">{moved == null ? shards : `${Math.round(moved * 100)}%`}</text>
          <text x="160" y="176" textAnchor="middle" fontSize="12" fill="#9aa4b8">{moved == null ? 'shards' : 'of codes moved'}</text>
        </svg>
        <div>
          <div className="us-label">Share of codes on each shard (fair is {Math.round(100 / shards)}%)</div>
          <ul className="us-loads">
            {load.map((share, s) => (
              <li key={s}>
                <span><i style={{ background: COLORS[s] }} />Shard {s + 1}</span>
                <div><b style={{ width: `${Math.min(100, share * 100 * 2)}%`, background: COLORS[s] }} /></div>
                <em>{(share * 100).toFixed(1)}%</em>
              </li>
            ))}
          </ul>
          <p className="us-blurb" aria-live="polite">
            {moved == null ? 'Add a shard and see how many codes have to be copied somewhere else.'
              : mode === 'mod' ? `Going from ${previous} to ${shards} shards changes the answer for ${Math.round(moved * 100)}% of codes. All that data has to move while the service is live.`
                : `Going from ${previous} to ${shards} shards moves ${Math.round(moved * 100)}% of codes${vnodes < 10 ? ', but with so few points the shards are badly unbalanced' : ': close to the smallest amount possible'}.`}
          </p>
        </div>
      </div>
      <p className="us-note">White outlines mark codes that changed shard. The percentages come from 4,000 sample codes; {SHOWN} are drawn.</p>
      <Sources keys={['dynamo']} />
    </div>
  );
}

export default function DataLab() {
  return (
    <section id="us-data" className="section">
      <ChapterHead n="4 · Data and sharding" title="Split by the code, and plan to grow">
        Every read asks for one code, so any key-value store fits. The question is how to spread the keys.
      </ChapterHead>
      <div className="us-two">
        <div className="panel">
          <div className="us-title"><h3>The one table that matters</h3><Badge level="general" /></div>
          <pre className="us-code">{`links
  code        text  PRIMARY KEY
  long_url    text
  owner_id    bigint
  created_at  timestamp
  expires_at  timestamp NULL
  disabled    boolean`}</pre>
          <p className="us-blurb">Click totals live elsewhere. Updating a counter on this row for every click would turn a read-heavy table into a write-heavy one.</p>
        </div>
        <div className="panel">
          <div className="us-title"><h3>SQL or key-value?</h3><Badge level="general" /></div>
          <ul className="us-list">
            <li><b>One SQL database with replicas</b> is enough for a long way, and gives you the unique constraint for free.</li>
            <li><b>A key-value store</b> shards itself and suits lookups by one key. Use a conditional write (“insert only if absent”) for uniqueness.</li>
            <li><b>Expired links:</b> treat them as missing when read, and delete them later in the background.</li>
            <li><b>Never reuse a code.</b> An old printed link would start pointing somewhere new.</li>
          </ul>
        </div>
      </div>
      <ShardLab />
    </section>
  );
}
