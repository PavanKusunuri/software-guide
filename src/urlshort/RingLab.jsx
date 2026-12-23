import { useState } from 'react';
import { KEYS, buildRing, ownerOf, fnv } from './logic.js';

const COL = ['#4cc9f0', '#f5c542', '#2ecc71', '#b57bff', '#ff9e3d', '#ff7ac6', '#8fd14f', '#7aa2ff'];
const NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

const modOwner = (k, n) => fnv(`k${k.id}`) % n;

export default function RingLab() {
  const [n, setN] = useState(4);
  const [prev, setPrev] = useState(4);
  const [vn, setVn] = useState(8);
  const servers = NAMES.slice(0, n);
  const ring = buildRing(servers, vn);
  const oldRing = buildRing(NAMES.slice(0, prev), vn);
  const owner = (k) => ownerOf(ring, k.pos);
  const movedRing = KEYS.filter((k) => ownerOf(oldRing, k.pos) !== owner(k)).length;
  const movedMod = KEYS.filter((k) => modOwner(k, prev) !== modOwner(k, n)).length;
  const counts = servers.map((s) => KEYS.filter((k) => owner(k) === s).length);
  const R = 120; const C = 150;
  const xy = (p, r) => [C + r * Math.cos(p * 2 * Math.PI - Math.PI / 2), C + r * Math.sin(p * 2 * Math.PI - Math.PI / 2)];
  const change = (to) => { setPrev(n); setN(to); };

  return (
    <div className="panel us-lab">
      <div className="us-title"><h3>🎡 Spreading keys over databases: the hash ring</h3></div>
      <p className="us-blurb">One database cannot hold every short link, so the keys are split across servers. The obvious rule, <code>server = hash(key) mod N</code>, falls apart when N changes. A <b>hash ring</b> moves only the keys that must move.</p>
      <div className="us-row">
        <button className="btn small" disabled={n >= 8} onClick={() => change(n + 1)}>＋ Add a server</button>
        <button className="btn small" disabled={n <= 2} onClick={() => change(n - 1)}>－ Remove one</button>
        <label className="us-inline">Virtual nodes per server: {vn}<input type="range" min="1" max="32" value={vn} onChange={(e) => { setPrev(n); setVn(+e.target.value); }} /></label>
      </div>
      <div className="us-two">
        <svg viewBox="0 0 300 300" className="us-ring" role="img" aria-label="Hash ring with keys and servers">
          <circle cx={C} cy={C} r={R} fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="2" />
          {KEYS.map((k) => { const [x, y] = xy(k.pos, R); return <circle key={k.id} cx={x} cy={y} r="2.6" fill={COL[servers.indexOf(owner(k))]} opacity=".85" />; })}
          {ring.map((p, i) => { const [x, y] = xy(p.pos, R + 14); return <circle key={i} cx={x} cy={y} r="5" fill={COL[servers.indexOf(p.s)]} stroke="#0a0c16" strokeWidth="1.5" />; })}
          <text x={C} y={C - 2} textAnchor="middle" fontSize="13" fill="#eef1f8" fontWeight="700">{KEYS.length} keys</text>
          <text x={C} y={C + 15} textAnchor="middle" fontSize="11" fill="#9aa4b8">{n} servers</text>
        </svg>
        <div>
          <div className="us-stats one">
            <div><small>Keys moved with <code>mod N</code></small><b className={movedMod > 100 ? 'red' : ''}>{Math.round((movedMod / KEYS.length) * 100)}%</b></div>
            <div><small>Keys moved with the ring</small><b className="green">{Math.round((movedRing / KEYS.length) * 100)}%</b></div>
          </div>
          <div className="us-load">
            {servers.map((s, i) => (
              <div key={s}><span style={{ color: COL[i] }}>Server {s}</span><i><u style={{ width: `${(counts[i] / Math.max(...counts)) * 100}%`, background: COL[i] }} /></i><em>{counts[i]}</em></div>
            ))}
          </div>
          <p className="us-note">Each key walks clockwise to the first server dot it meets. Virtual nodes give every server many dots, which evens out the load bars.</p>
        </div>
      </div>
      <div className="us-lesson"><b>Try this:</b> add a server. With <code>mod N</code> most links change servers, so most cache entries and lookups suddenly miss. With the ring only about 1/N of the keys move. Then set virtual nodes to 1 and watch the load bars become lopsided.</div>
    </div>
  );
}
