import { useState } from 'react';
import { Badge, Chapter, Slider, Sources } from '../../casekit/ui.jsx';
import { APPLIANCES, steer, DEMAND, WINDOW, fill, MIXES, ENCODES, cost } from './models.js';

const LAYERS = [
  { id: 'device', icon: '📺', name: 'Your device', distance: 'in your hand', share: 'Its own playback buffer', level: 'general', text: 'The player holds some video ahead, which hides short network problems.', sources: [] },
  { id: 'isp', icon: '🏠', name: 'Appliance inside your internet provider', distance: 'very close', share: 'Video it was filled with', level: 'documented', text: 'Netflix provides the server free to qualifying providers, who supply power, space and connectivity and control which customers are routed to it.', sources: ['ocOverview'] },
  { id: 'ixp', icon: '🔀', name: 'Appliance at an internet exchange', distance: 'same region', share: 'What the provider does not hold', level: 'documented', text: 'Appliances in major exchanges connect to many providers through settlement-free peering. Providers with their own appliances use these as backup and as a source for filling.', sources: ['ocOverview'] },
  { id: 'aws', icon: '☁️', name: 'AWS regions', distance: 'possibly another continent', share: 'All decisions, and the repository of encoded files', level: 'documented', text: 'Sign-in, browsing, licensing checks and steering happen here, along with encoding. Video bytes reach members through appliances, not from here.', sources: ['oca'] },
];

const BOXES = [
  ['Storage appliance (2U)', 'up to 120 TB', '~200 Gbps', '~400 W', 'Exchanges and larger provider sites'],
  ['Global appliance (2U)', 'up to 60 TB', '~80 Gbps', '~250 W', 'Smaller providers and emerging markets'],
];

function Layers() {
  const [id, setId] = useState('isp');
  const layer = LAYERS.find((l) => l.id === id);
  return (
    <div className="ck-two">
      <div className="nfx-layers">
        {LAYERS.map((l, n) => (
          <button key={l.id} className={`nfx-layer ${l.id === id ? 'on' : ''}`} style={{ marginLeft: `${n * 5}%` }} onClick={() => setId(l.id)} aria-pressed={l.id === id}>
            <span>{l.icon}</span>
            <span><b>{l.name}</b><small>{l.distance}</small></span>
          </button>
        ))}
      </div>
      <div className="panel" aria-live="polite">
        <h3 className="ck-h3">{layer.icon} {layer.name} <Badge level={layer.level} /></h3>
        <p className="nfx-muted">Holds: {layer.share}</p>
        <p className="nfx-blurb">{layer.text}</p>
        <Sources keys={layer.sources} />
      </div>
    </div>
  );
}

function SteeringLab() {
  const [state, setState] = useState(() => Object.fromEntries(APPLIANCES.map((a) => [a.id, { healthy: true, hasFile: true }])));
  const flip = (id, key) => setState((s) => ({ ...s, [id]: { ...s[id], [key]: !s[id][key] } }));
  const picks = steer(state);
  return (
    <div className="panel">
      <h3 className="ck-h3">🧭 You pressed play. Which box answers? <Badge level="model" /></h3>
      <div className="nfx-boxes">
        {APPLIANCES.map((a) => {
          const rank = picks.findIndex((p) => p.id === a.id);
          return (
            <div key={a.id} className={`nfx-box ${rank === 0 ? 'first' : ''}`}>
              <b>{a.name}</b>
              <small>{a.load}% busy</small>
              <em>{rank < 0 ? 'not offered' : `URL #${rank + 1}`}</em>
              <button className={`chip ${state[a.id].healthy ? 'on' : ''}`} aria-pressed={state[a.id].healthy} onClick={() => flip(a.id, 'healthy')}>{state[a.id].healthy ? '💚 healthy' : '💔 down'}</button>
              <button className={`chip ${state[a.id].hasFile ? 'on' : ''}`} aria-pressed={state[a.id].hasFile} onClick={() => flip(a.id, 'hasFile')}>{state[a.id].hasFile ? '📼 has file' : '∅ no file'}</button>
            </div>
          );
        })}
      </div>
      <p className={`ck-verdict ${picks.length === 0 ? 'bad' : picks[0].distance === 1 ? 'good' : 'warn'}`} aria-live="polite">
        {picks.length === 0 ? '❌ No appliance can serve this file. Playback cannot start.'
          : picks[0].distance === 1 ? '✅ Served from inside your provider: the video never crosses a long-distance link.'
          : '🐢 Falling back further away. It still plays, but the bytes travel farther.'}
      </p>
      <p className="nfx-fine">Netflix says steering uses which files an appliance holds, its health and its network closeness. The load tie-break and the three-URL list are simplifications.</p>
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
    <div className="panel">
      <h3 className="ck-h3">🌙 Move the bytes while everyone sleeps <Badge level="model" /></h3>
      <div className="ck-two">
        <Slider label="Cache on request: share that misses" min={5} max={40} step={1} value={miss} text={`${miss}%`} onChange={setMiss} />
        <Slider label="Fill ahead: new content each night" min={20} max={200} step={10} value={updates} onChange={setUpdates} />
      </div>
      <div className="nfx-flow">
        <svg viewBox="0 0 760 180" style={{ minWidth: 560 }} role="img" aria-label="Long-distance traffic by hour of day for cache-on-request compared with filling ahead of time">
          <rect x={x(WINDOW[0]) - 4} y="10" width={WINDOW.length * 30 - 2} height="140" rx="8" fill="rgba(76,201,240,.08)" />
          <text x={x(WINDOW[0]) + 4} y="24" fontSize="10.5" fill="#4cc9f0">fill window</text>
          {DEMAND.map((d, h) => (
            <g key={h}>
              <rect x={x(h)} y={150 - bar(f.onDemand[h])} width="11" height={bar(f.onDemand[h])} rx="2" fill="#ff4d57" />
              <rect x={x(h) + 12} y={150 - bar(f.proactive[h])} width="11" height={bar(f.proactive[h])} rx="2" fill="#2ecc71" />
              <circle cx={x(h) + 11} cy={150 - d * 1.2} r="3" fill="#b57bff" />
              {h % 4 === 0 && <text x={x(h) + 11} y="168" fontSize="10.5" fill="#9aa4b8" textAnchor="middle">{String(h).padStart(2, '0')}:00</text>}
            </g>
          ))}
        </svg>
        <small className="nfx-swipe">↔ swipe to see the whole chart</small>
      </div>
      <div className="ck-key"><span><i style={{ background: '#ff4d57' }} />cache on request</span><span><i style={{ background: '#2ecc71' }} />fill ahead</span><span><i style={{ background: '#b57bff' }} />viewing demand</span></div>
      <div className="ck-stats">
        <div><span>Evening-peak long-distance traffic, on request</span><b style={{ color: '#ff6b73' }}>{f.peakOnDemand.toFixed(1)}</b></div>
        <div><span>Evening-peak long-distance traffic, filled ahead</span><b>{f.peakProactive.toFixed(1)}</b></div>
        <div><span>Total per day: on request / ahead</span><b>{Math.round(f.totalOnDemand)} / {Math.round(f.totalProactive)}</b></div>
      </div>
      <p className="nfx-fine">Units are invented: the busiest hour of viewing demand is 100.</p>
      <p className="nfx-blurb">Networks are built for their busiest hour. Filling ahead may move as much in total, or more, but it moves it when the links are idle, so the evening peak barely grows.</p>
      <Sources keys={['ocOverview', 'oca']} />
    </div>
  );
}

function CostLab() {
  const [mix, setMix] = useState('cloud');
  const [enc, setEnc] = useState('fixed');
  const [hours, setHours] = useState(16);
  const now = cost(mix, enc, hours / 16);
  const cheapest = Math.min(...Object.keys(MIXES).flatMap((a) => Object.keys(ENCODES).map((b) => cost(a, b, hours / 16).total)));
  const best = now.total <= cheapest + 1e-9;

  const pick = (label, options, value, set) => (
    <div className="ck-lab-row" role="group" aria-label={label}>
      <span className="nfx-muted">{label}</span>
      {Object.entries(options).map(([k, o]) => <button key={k} className={`chip ${value === k ? 'on' : ''}`} aria-pressed={value === k} onClick={() => set(k)}>{o.label}</button>)}
    </div>
  );

  return (
    <div className="panel">
      <h3 className="ck-h3">💰 Serve a month of viewing <Badge level="model" /></h3>
      <Slider label="Hours watched in the month" min={1} max={24} step={1} value={hours} text={`${hours} billion`} onChange={setHours} />
      {pick('Delivery', MIXES, mix, setMix)}
      {pick('Encoding', ENCODES, enc, setEnc)}
      <div className="ck-bars">
        {[['Delivery', now.delivery, '#ff4d57'], ['Encoding', now.compute, '#ff9e3d'], ['Total', now.total, '#4cc9f0']].map(([label, value, color]) => (
          <div className="ck-bar" key={label}><span>{label}</span><i><b style={{ width: `${Math.min(100, (value / 150) * 100)}%`, background: color }} /></i><em>{value.toFixed(1)}</em></div>
        ))}
      </div>
      <div className="ck-stats">
        <div><span>Sent to members in the month</span><b>{Math.round(hours * 3 * ENCODES[enc].bytes)} EB</b></div>
        <div><span>Cost index (cloud + fixed ladder at 16B hours ≈ 100)</span><b>{now.total.toFixed(1)}</b></div>
      </div>
      <p className={`ck-verdict ${best ? 'good' : ''}`} aria-live="polite">
        {best ? (enc === 'best' ? '🏆 Cheapest at this volume: bytes start next door and there are fewer of them. The delivery saving more than pays for the extra encoding.'
            : '🏆 Cheapest at this volume. With this little viewing, extra encoding would not pay for itself.')
          : mix === 'cloud' ? 'Every byte leaves the cloud over the longest path. Change the delivery choice first: it moves the bill most.'
          : mix === 'isp' && enc === 'best' ? 'At this volume the extra encoding costs more than the bytes it saves.'
          : 'Better. Now see what a different encoding choice does.'}
      </p>
      <p className="nfx-fine">16 billion hours a month is the published 96 billion for half a year, divided by six. The 3 GB per hour is Netflix’s ceiling for HD. Prices and savings are invented, and leave out buying and running the appliances.</p>
      <Sources keys={['letter', 'usage']} />
    </div>
  );
}

export default function DeliveryLabs() {
  return (
    <Chapter id="delivery" eyebrow="📡 Delivery labs" title="Decide in the cloud, deliver from next door" lead="Click a layer. The further down the list you go, the further the data has to travel.">
      <div className="nfx">
        <Layers />
        <div className="panel">
          <h3 className="ck-h3">📦 The appliances <Badge level="documented" /></h3>
          <div className="ck-scroll">
            <table className="ck-table">
              <thead><tr><th>Model</th><th>Storage (raw)</th><th>Throughput</th><th>Power</th><th>Used for</th></tr></thead>
              <tbody>{BOXES.map(([name, ...cells]) => <tr key={name}><th>{name}</th>{cells.map((c) => <td key={c}>{c}</td>)}</tr>)}</tbody>
            </table>
          </div>
          <p className="nfx-blurb">They run FreeBSD, serve files with NGINX and use the BIRD routing daemon to learn network routes and pass them to the control system in AWS.</p>
          <Sources keys={['appliances']} />
        </div>
        <SteeringLab />
        <FillLab />
        <CostLab />
      </div>
    </Chapter>
  );
}
