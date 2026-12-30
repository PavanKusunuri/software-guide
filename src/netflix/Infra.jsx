import { useState } from 'react';
import { motion } from 'framer-motion';
import { Badge, Sources, Head } from './Badge.jsx';
import { APPLIANCES, steer, DEMAND, WINDOW, fill } from './models.js';

const LAYERS = [
  { id: 'device', icon: '📺', name: 'Your device', distance: 'in your hand', share: 'Its own playback buffer', level: 'general', text: 'The player holds some video ahead, which hides short network problems.', sources: [] },
  { id: 'isp', icon: '🏠', name: 'Appliance inside your internet provider', distance: 'very close', share: 'Video it was filled with', level: 'documented', text: 'Netflix provides the server free to qualifying providers, who supply power, space and connectivity and control which customers are routed to it.', sources: ['ocOverview'] },
  { id: 'ixp', icon: '🔀', name: 'Appliance at an internet exchange', distance: 'same region', share: 'What the provider does not hold', level: 'documented', text: 'Appliances in major exchanges connect to many providers through settlement-free peering. Providers with their own appliances use these as backup and as a source for filling.', sources: ['ocOverview'] },
  { id: 'aws', icon: '☁️', name: 'AWS regions', distance: 'possibly another continent', share: 'All decisions, and the repository of encoded files', level: 'documented', text: 'Sign-in, browsing, licensing checks and steering happen here, along with encoding. Video bytes reach members through appliances, not from here.', sources: ['isps', 'chaos'] },
];

const BOXES = [
  ['Storage appliance (2U)', 'up to 120 TB', '~200 Gbps', '~400 W', 'Exchanges and larger provider sites'],
  ['Global appliance (2U)', 'up to 60 TB', '~80 Gbps', '~250 W', 'Smaller providers and emerging markets'],
];

function SteeringLab() {
  const [state, setState] = useState(() => Object.fromEntries(APPLIANCES.map((a) => [a.id, { healthy: true, hasFile: true }])));
  const flip = (id, key) => setState((s) => ({ ...s, [id]: { ...s[id], [key]: !s[id][key] } }));
  const picks = steer(state);
  return (
    <div className="panel nf-lab">
      <h3 className="nf-h3">🧭 Lab: you pressed play. Which box answers? <Badge level="model" /></h3>
      <div className="nf-boxes">
        {APPLIANCES.map((a) => {
          const rank = picks.findIndex((p) => p.id === a.id);
          return (
            <div key={a.id} className={`nf-box ${rank === 0 ? 'first' : ''}`}>
              <b>{a.name}</b>
              <small>{a.load}% busy</small>
              <em>{rank < 0 ? 'not offered' : `URL #${rank + 1}`}</em>
              <button className={`chip wide ${state[a.id].healthy ? 'on' : ''}`} aria-pressed={state[a.id].healthy} onClick={() => flip(a.id, 'healthy')}>{state[a.id].healthy ? '💚 healthy' : '💔 down'}</button>
              <button className={`chip wide ${state[a.id].hasFile ? 'on' : ''}`} aria-pressed={state[a.id].hasFile} onClick={() => flip(a.id, 'hasFile')}>{state[a.id].hasFile ? '📼 has file' : '∅ no file'}</button>
            </div>
          );
        })}
      </div>
      <p className={`nf-verdict ${picks.length === 0 ? 'bad' : picks[0].distance === 1 ? 'good' : 'warn'}`} aria-live="polite">
        {picks.length === 0 ? '❌ No appliance can serve this file. Playback cannot start.'
          : picks[0].distance === 1 ? '✅ Served from inside your provider: the video never crosses a long-distance link.'
          : '🐢 Falling back further away. It still plays, but the bytes travel farther.'}
      </p>
      <p className="nf-fine">Netflix says steering uses which files an appliance holds, its health and its network closeness. The load tie-break and the three-URL list are simplifications.</p>
      <Sources keys={['ocOverview']} />
    </div>
  );
}

function FillLab() {
  const [miss, setMiss] = useState(15);
  const [updates, setUpdates] = useState(80);
  const f = fill(miss, updates);
  const max = Math.max(...f.onDemand, ...f.proactive, 1);
  const x = (h) => 30 + h * 30;
  const bar = (v) => (v / max) * 120;
  return (
    <div className="panel nf-lab">
      <h3 className="nf-h3">🌙 Lab: move the bytes while everyone sleeps <Badge level="model" /></h3>
      <div className="nf-two even">
        <label className="nf-slider">
          <span>Cache-on-request: share that misses <b>{miss}%</b></span>
          <input type="range" min="5" max="40" step="1" value={miss} onChange={(e) => setMiss(+e.target.value)} />
        </label>
        <label className="nf-slider">
          <span>Fill ahead: new content each night <b>{updates}</b></span>
          <input type="range" min="20" max="200" step="10" value={updates} onChange={(e) => setUpdates(+e.target.value)} />
        </label>
      </div>
      <div className="nf-flow">
        <svg viewBox="0 0 760 180" style={{ minWidth: 560 }} role="img" aria-label="Long-distance traffic by hour of day for cache-on-request compared with filling ahead of time">
          <rect x={x(WINDOW[0]) - 4} y="10" width={WINDOW.length * 30 - 2} height="140" rx="8" fill="rgba(76,201,240,.08)" />
          <text x={x(WINDOW[0]) + 4} y="24" fontSize="10.5" fill="#4cc9f0">fill window</text>
          {DEMAND.map((d, h) => (
            <g key={h}>
              <rect x={x(h)} y={150 - bar(f.onDemand[h])} width="11" height={bar(f.onDemand[h])} rx="2" fill="#ff4d57" />
              <rect x={x(h) + 12} y={150 - bar(f.proactive[h])} width="11" height={bar(f.proactive[h])} rx="2" fill="#2ecc71" />
              <circle cx={x(h) + 11} cy={150 - d * 1.2} r="2" fill="#9aa4b8" />
              {h % 4 === 0 && <text x={x(h) + 11} y="168" fontSize="10.5" fill="#9aa4b8" textAnchor="middle">{String(h).padStart(2, '0')}:00</text>}
            </g>
          ))}
        </svg>
        <small className="nf-swipe">↔ swipe to see the whole chart</small>
      </div>
      <p className="nf-key"><i style={{ background: '#ff4d57' }} />cache on request <i style={{ background: '#2ecc71' }} />fill ahead <i style={{ background: '#9aa4b8' }} />viewing demand</p>
      <div className="nf-sums">
        <div><b className="red">{f.peakOnDemand.toFixed(1)}</b><span>evening-peak backbone traffic, on request</span></div>
        <div><b>{f.peakProactive.toFixed(1)}</b><span>evening-peak backbone traffic, filled ahead</span></div>
        <div><b>{Math.round(f.totalOnDemand)} / {Math.round(f.totalProactive)}</b><span>total per day: on request / ahead</span></div>
      </div>
      <p className="nf-blurb">Networks are built for their busiest hour. Filling ahead may move as much in total, or more, but it moves it when the links are idle, so the evening peak barely grows.</p>
      <Sources keys={['ocOverview', 'isps']} />
    </div>
  );
}

export default function Infra() {
  const [id, setId] = useState('isp');
  const layer = LAYERS.find((l) => l.id === id);
  return (
    <section id="nf-infra" className="section">
      <Head eyebrow="🌍 Chapter 6 · Infrastructure" title="Decide in the cloud, deliver from next door">
        <p>Click a layer. The further down you go, the further the data has to travel.</p>
      </Head>

      <div className="nf-two">
        <div className="nf-layers">
          {LAYERS.map((l, n) => (
            <button key={l.id} className={`nf-layer ${l.id === id ? 'on' : ''}`} style={{ marginLeft: `${n * 5}%` }} onClick={() => setId(l.id)} aria-pressed={l.id === id}>
              <span>{l.icon}</span>
              <div><b>{l.name}</b><small>{l.distance}</small></div>
            </button>
          ))}
        </div>
        <motion.div key={id} className="panel" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <h3 className="nf-h3">{layer.icon} {layer.name} <Badge level={layer.level} /></h3>
          <p className="nf-pill">Holds: {layer.share}</p>
          <p className="nf-blurb">{layer.text}</p>
          <Sources keys={layer.sources} />
        </motion.div>
      </div>

      <div className="panel">
        <h3 className="nf-h3">📦 The appliances <Badge level="documented" /></h3>
        <div className="nf-scroll">
          <table className="nf-table">
            <thead><tr><th>Model</th><th>Storage (raw)</th><th>Throughput</th><th>Power</th><th>Used for</th></tr></thead>
            <tbody>{BOXES.map(([name, ...cells]) => <tr key={name}><th>{name}</th>{cells.map((c) => <td key={c}>{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
        <p className="nf-blurb">They run FreeBSD, serve files with NGINX and use the BIRD routing daemon to learn network routes and pass them to the control system in AWS.</p>
        <Sources keys={['appliances']} />
      </div>

      <SteeringLab />
      <FillLab />
    </section>
  );
}
