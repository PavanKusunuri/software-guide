import { useState } from 'react';
import { PATTERNS, runLimiter } from './logic.js';

export default function LimitLab() {
  const [algo, setAlgo] = useState('bucket');
  const [pattern, setPattern] = useState('burst');
  const [cap, setCap] = useState(10);
  const [refill, setRefill] = useState(5);
  const rows = runLimiter({ algo, pattern, capacity: cap, refill });
  const peak = Math.max(10, ...rows.map((r) => r.want));
  const total = rows.reduce((a, r) => a + r.want, 0);
  const allowed = rows.reduce((a, r) => a + r.ok, 0);
  const w = 14; const H = 150;

  return (
    <div className="panel us-lab">
      <div className="us-title"><h3>🚦 Rate limiting: don’t let one client eat the service</h3></div>
      <p className="us-blurb">Creating links costs more than redirecting, and bots love free endpoints. A limiter answers <code>429 Too Many Requests</code> once a client goes over. Each bar is one second of one client’s traffic: <span className="green">green = served</span>, <span className="red">red = rejected</span>.</p>
      <div className="us-row">
        <button className={`chip ${algo === 'bucket' ? 'on' : ''}`} onClick={() => setAlgo('bucket')}>🪣 Token bucket</button>
        <button className={`chip ${algo === 'window' ? 'on' : ''}`} onClick={() => setAlgo('window')}>🪟 Fixed window (10 s)</button>
      </div>
      <p className="us-note">{algo === 'bucket'
        ? 'The bucket holds up to the capacity in tokens and refills at a steady rate. Each request takes a token. Short bursts are fine while the bucket has tokens; sustained overload drains it.'
        : 'Count requests in each 10-second window and reject past the limit. Cheap, but a client can use the end of one window and the start of the next to double the allowed rate.'}</p>
      <div className="us-row">
        {Object.entries(PATTERNS).map(([id, p]) => <button key={id} className={`chip ${pattern === id ? 'on' : ''}`} onClick={() => setPattern(id)}>{p.label}</button>)}
      </div>
      <p className="us-note">{PATTERNS[pattern].note}</p>
      <div className="us-controls">
        <label>{algo === 'bucket' ? 'Bucket capacity' : 'Limit per 10 s window'}: {cap}<input type="range" min="5" max="40" value={cap} onChange={(e) => setCap(+e.target.value)} /></label>
        {algo === 'bucket' && <label>Refill: {refill} tokens / s<input type="range" min="1" max="20" value={refill} onChange={(e) => setRefill(+e.target.value)} /></label>}
      </div>
      <svg viewBox={`0 0 ${rows.length * w + 10} ${H + 18}`} className="us-bars" role="img" aria-label="Requests served and rejected per second">
        {rows.map((r, i) => {
          const sc = H / peak;
          return (
            <g key={r.t}>
              <rect x={5 + i * w} y={H - r.ok * sc} width={w - 3} height={r.ok * sc} fill="#2ecc71" />
              <rect x={5 + i * w} y={H - (r.ok + r.no) * sc} width={w - 3} height={r.no * sc} fill="#ff3b4e" />
              {algo === 'window' && i % 10 === 0 && <line x1={5 + i * w - 1.5} x2={5 + i * w - 1.5} y1="0" y2={H} stroke="rgba(255,255,255,.25)" strokeDasharray="3 3" />}
            </g>
          );
        })}
        <polyline fill="none" stroke="#f5c542" strokeWidth="2" points={rows.map((r, i) => `${5 + i * w + (w - 3) / 2},${H - Math.min(r.level, peak) * (H / peak)}`).join(' ')} />
        <text x="6" y={H + 14} fontSize="10" fill="#9aa4b8">0 s</text>
        <text x={rows.length * w - 24} y={H + 14} fontSize="10" fill="#9aa4b8">30 s</text>
      </svg>
      <small className="us-note"><span className="amber">Gold line</span> = {algo === 'bucket' ? 'tokens left in the bucket' : 'requests still allowed in this window'}.</small>
      <div className="us-stats">
        <div><small>Sent</small><b>{total}</b></div>
        <div><small>Served</small><b className="green">{allowed}</b></div>
        <div><small>Rejected (429)</small><b className={total - allowed ? 'red' : ''}>{total - allowed}</b></div>
      </div>
      <div className="us-lesson"><b>Try this:</b> pick <i>Window-edge trick</i> on the fixed window: 20 requests squeeze through in two seconds although the limit is {cap} per window. Switch to the token bucket and the same trick is smoothed out. Real limiters keep the counters in a shared store like Redis (per API key or IP) so every app server agrees.</div>
    </div>
  );
}
