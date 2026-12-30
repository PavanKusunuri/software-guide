import { useMemo, useState } from 'react';
import { Badge, Chapter, Slider } from '../../casekit/ui.jsx';
import { fmt } from '../../casekit/sim.js';

const START = 10e6;
const STEP = 5; // seconds
const TOTAL = 900;
const RAMP = [120, 480]; // the crowd grows between these seconds

/** Demand and capacity over 15 minutes. Reactive scaling sees demand now and gets servers `boot` seconds later. */
function run({ growth, boot, headroom, ahead }) {
  const demandAt = (t) => START + (growth / 60) * (Math.min(Math.max(t, RAMP[0]), RAMP[1]) - RAMP[0]);
  const points = [];
  for (let t = 0; t <= TOTAL; t += STEP) {
    const seen = ahead ? demandAt(t + 300) : demandAt(Math.max(0, t - boot));
    points.push({ t, demand: demandAt(t), cap: seen * (1 + headroom / 100) });
  }
  const short = points.filter((p) => p.demand > p.cap * 1.0001);
  return { points, seconds: short.length * STEP, worst: Math.max(0, ...points.map((p) => p.demand - p.cap)), idle: points.reduce((a, p) => a + Math.max(0, p.cap - p.demand), 0) / points.reduce((a, p) => a + p.cap, 0) };
}

export default function Lab() {
  const [v, setV] = useState({ growth: 3e6, boot: 180, headroom: 20, ahead: false });
  const r = useMemo(() => run(v), [v]);
  const set = (k) => (x) => setV((p) => ({ ...p, [k]: x }));
  const max = Math.max(...r.points.map((p) => Math.max(p.demand, p.cap))) * 1.08;
  const X = (t) => 60 + (t / TOTAL) * 720;
  const Y = (n) => 250 - (n / max) * 230;
  const line = (k) => r.points.map((p, i) => `${i ? 'L' : 'M'}${X(p.t).toFixed(1)},${Y(p[k]).toFixed(1)}`).join('');
  const gap = r.points.filter((p) => p.demand > p.cap * 1.0001);
  return (
    <Chapter id="lab" eyebrow="⏱️ Spike lab" title="Why autoscaling arrives too late" lead="Fans pour in for six minutes. New servers need time to start. Find settings where nobody is locked out.">
      <div className="ck-two">
        <div className="panel">
          <div className="ck-lab-row" role="group" aria-label="Scaling style">
            <button className={`chip ${v.ahead ? '' : 'on'}`} aria-pressed={!v.ahead} onClick={() => set('ahead')(false)}>React to load</button>
            <button className={`chip ${v.ahead ? 'on' : ''}`} aria-pressed={v.ahead} onClick={() => set('ahead')(true)}>Scale 5 minutes ahead</button>
          </div>
          <Slider label="Fans arriving per minute" min={2e5} max={6e6} step={2e5} value={v.growth} text={fmt(v.growth)} onChange={set('growth')} />
          <Slider label="Time for a server to become useful" min={15} max={420} step={15} value={v.boot} text={`${v.boot} s`} onChange={set('boot')} />
          <Slider label="Spare capacity kept ready" min={0} max={150} step={5} value={v.headroom} text={`${v.headroom}%`} onChange={set('headroom')} />
          <Badge level="model" />
        </div>
        <div className="panel">
          <svg viewBox="0 0 800 290" className="ck-chart" role="img" aria-label={`Demand and capacity over 15 minutes. ${r.seconds ? `Capacity falls short for ${r.seconds} seconds.` : 'Capacity always covers demand.'}`}>
            {[0, 0.5, 1].map((f) => <g key={f}><line x1="60" x2="780" y1={Y(max * f)} y2={Y(max * f)} stroke="rgba(255,255,255,.1)" /><text x="52" y={Y(max * f) + 5} fontSize="14" fill="#9aa4b8" textAnchor="end">{fmt(max * f)}</text></g>)}
            {[0, 5, 10, 15].map((m) => <text key={m} x={X(m * 60)} y="278" fontSize="14" fill="#9aa4b8" textAnchor="middle">{m} min</text>)}
            {gap.map((p) => <line key={p.t} x1={X(p.t)} x2={X(p.t)} y1={Y(p.demand)} y2={Y(p.cap)} stroke="#ff3b4e" strokeOpacity=".5" strokeWidth="4.2" />)}
            <path d={line('cap')} fill="none" stroke="#2ecc71" strokeWidth="3" strokeDasharray="8 5" />
            <path d={line('demand')} fill="none" stroke="#4cc9f0" strokeWidth="3" />
          </svg>
          <div className="ck-key"><span><i style={{ background: '#4cc9f0' }} />Fans</span><span><i style={{ background: '#2ecc71' }} />Capacity (dashed)</span><span><i style={{ background: '#ff3b4e' }} />Locked out</span></div>
        </div>
      </div>
      <p className={`ck-verdict ${r.seconds ? 'bad' : r.idle > 0.35 ? 'warn' : 'good'}`} aria-live="polite">
        {r.seconds
          ? <><b>{fmt(r.worst)} fans locked out at the worst moment, for {(r.seconds / 60).toFixed(1)} minutes.</b> The autoscaler did its job, but it was always answering a question from {v.boot} seconds ago.</>
          : <><b>Nobody is locked out.</b> The price is {Math.round(r.idle * 100)}% of capacity sitting idle on average. {r.idle > 0.35 ? 'Safe, but expensive. Can you do it with less?' : 'That is a reasonable deal for a final.'}</>}
      </p>
    </Chapter>
  );
}
