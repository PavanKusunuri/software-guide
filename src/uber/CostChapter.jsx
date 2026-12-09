import { useState } from 'react';
import { motion } from 'framer-motion';
import { fmt } from '../sim/netflix.js';
import Chapter from './Chapter.jsx';
import { Badge, Sources } from './Badge.jsx';
import { RIDERS } from './Controls.jsx';
import { TIERS, DEFAULT_CONFIG, rightSize, isOff } from './sim.js';

const PEAK_OVER_AVERAGE = 2.5;
const FOLLOWS_DEMAND = ['gateway', 'match', 'eta', 'trip', 'pay'];
const ARM_DISCOUNT = 0.85;

const LEVERS = [
  { id: 'push', label: 'Push instead of polling', how: 'Stop millions of apps asking when nothing changed.', give: 'Connection servers to run and a harder protocol.', level: 'documented' },
  { id: 'slowPing', label: 'Drivers report every 8 s, not 4 s', how: 'Half the position writes and events.', give: 'A staler map and slightly worse pickups.', level: 'general' },
  { id: 'autoscale', label: 'Autoscale the stateless tiers', how: 'Run for the average hour, grow for the peak.', give: 'Scaling takes time, so sudden spikes can outrun it.', level: 'general' },
  { id: 'failover', label: 'Failover buffer 1.3× instead of 2×', how: 'Reuse idle failover capacity for work that can be paused.', give: 'Low-priority features stop during a failover. 1.3× is the goal stated in Uber’s paper.', level: 'documented' },
  { id: 'arm', label: 'Move compute to Arm', how: 'Better price for the same work (15% assumed here).', give: 'Every service has to build and test on a second architecture.', level: 'model' },
];

function bill(riders, on) {
  const design = { ...DEFAULT_CONFIG, riders, updates: on.push ? 'push' : 'poll', pingS: on.slowPing ? 8 : 4 };
  const peak = rightSize(design);
  const average = rightSize({ ...design, riders: riders / PEAK_OVER_AVERAGE });
  const rows = TIERS.filter((t) => !isOff(design, t.id)).map((t) => {
    const servers = on.autoscale && FOLLOWS_DEMAND.includes(t.id) ? Math.min(peak[t.id], Math.ceil(average[t.id] * 1.2)) : peak[t.id];
    const cost = servers * t.price * (t.id === 'db' ? 2 : 1) * (on.arm ? ARM_DISCOUNT : 1) * (on.failover ? 1.3 : 2);
    return { id: t.id, name: `${t.icon} ${t.name}`, servers, cost };
  });
  return { rows, total: rows.reduce((s, r) => s + r.cost, 0) };
}

export default function CostChapter() {
  const [riders, setRiders] = useState(1_000_000);
  const [on, setOn] = useState({});
  const before = bill(riders, {});
  const after = bill(riders, on);
  const saved = before.total - after.total;
  const biggest = Math.max(...before.rows.map((r) => r.cost), ...after.rows.map((r) => r.cost));

  return (
    <Chapter id="ub-cost" eyebrow="💰 Chapter 8 · Cost optimisation" title="Same rides, smaller bill"
      lead="Pull one lever at a time. Each saves money and takes something in return.">
      <div className="ub-two top">
        <div className="panel">
          <label className="ub-range">Peak riders online: <b>{fmt(riders)}</b>
            <input type="range" min="0" max="100" step="0.5" value={RIDERS.toPos(riders)} onChange={(e) => setRiders(RIDERS.fromPos(+e.target.value))} />
          </label>
          <div className="ub-levers">
            {LEVERS.map((l) => (
              <label key={l.id} className={`ub-lever ${on[l.id] ? 'on' : ''}`}>
                <input type="checkbox" checked={!!on[l.id]} onChange={(e) => setOn((o) => ({ ...o, [l.id]: e.target.checked }))} />
                <span>
                  <b>{l.label}</b> <Badge level={l.level} />
                  <small>{l.how}</small>
                  <small className="give">You give up: {l.give}</small>
                </span>
              </label>
            ))}
          </div>
        </div>
        <div className="panel">
          <div className="ub-sums">
            <div><b className="dim">${fmt(before.total)}</b><span>per month, no levers</span></div>
            <i>→</i>
            <div><b className="green">${fmt(after.total)}</b><span>per month now</span></div>
          </div>
          <p className="ub-saved" aria-live="polite">{saved > 0 ? `Saving $${fmt(saved)} a month (${Math.round((saved / before.total) * 100)}%)` : 'Switch a lever on to start saving.'}</p>
          <div className="ub-bars">
            {before.rows.map((r) => {
              const now = after.rows.find((x) => x.id === r.id);
              return (
                <div key={r.id} className="ub-bar">
                  <span>{r.name}</span>
                  <div><motion.i animate={{ width: `${((now?.cost || 0) / biggest) * 100}%` }} /><u style={{ left: `${(r.cost / biggest) * 100}%` }} /></div>
                  <small>{now ? `${fmt(now.servers)} × · $${fmt(now.cost)}` : 'not needed'}</small>
                </div>
              );
            })}
            {after.rows.filter((r) => !before.rows.some((b) => b.id === r.id)).map((r) => (
              <div key={r.id} className="ub-bar">
                <span>{r.name}</span>
                <div><motion.i animate={{ width: `${(r.cost / biggest) * 100}%` }} /></div>
                <small>{fmt(r.servers)} × · ${fmt(r.cost)}</small>
              </div>
            ))}
          </div>
          <p className="ub-note">White tick = cost before. Prices, capacities and the peak-to-average ratio of {PEAK_OVER_AVERAGE}× are teaching assumptions, not Uber’s bill.</p>
        </div>
      </div>
      <div className="ub-cards">
        <div className="panel">
          <span className="def-icon">⚡</span><h3>A cache instead of cores</h3><Badge level="documented" />
          <p>For one use case reading over 6M requests a second, Uber estimated about 60,000 CPU cores without CacheFront, against about 3,000 Redis cores with it.</p>
          <Sources keys={['cache']} />
        </div>
        <div className="panel">
          <span className="def-icon">♻️</span><h3>Idle failover capacity</h3><Badge level="documented" />
          <p>The 2026 failover paper reports removing over a million CPU cores from a baseline of about four million by changing what is kept in reserve.</p>
          <Sources keys={['ufa']} />
        </div>
        <div className="panel">
          <span className="def-icon">🧱</span><h3>Efficiency as a reason to rebuild</h3><Badge level="documented" />
          <p>Uber wrote that its older fulfillment stack could handle only 20 online drivers or couriers per CPU core.</p>
          <Sources keys={['spanner']} />
        </div>
      </div>
    </Chapter>
  );
}
