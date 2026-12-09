import { useState } from 'react';
import { motion } from 'framer-motion';

const W = 600;
const H = 300;
const PX_PER_MIN = 60;
const NAMES = ['A', 'B', 'C', 'D', 'E'];

const TRAP = {
  riders: [{ x: 300, y: 80 }, { x: 205, y: 90 }, { x: 330, y: 220 }, { x: 230, y: 230 }],
  drivers: [{ x: 255, y: 80 }, { x: 430, y: 85 }, { x: 285, y: 220 }, { x: 470, y: 230 }],
};

const random = () => {
  const point = () => ({ x: 30 + Math.random() * (W - 60), y: 30 + Math.random() * (H - 60) });
  return { riders: Array.from({ length: 5 }, point), drivers: Array.from({ length: 5 }, point) };
};

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// each rider, in the order they asked, takes the closest driver still free
function nearest({ riders, drivers }) {
  const free = drivers.map((_, i) => i);
  return riders.map((r) => {
    const best = free.reduce((a, b) => (dist(r, drivers[b]) < dist(r, drivers[a]) ? b : a));
    free.splice(free.indexOf(best), 1);
    return best;
  });
}

// wait, look at everyone together and keep the pairing with the smallest total (fine for a handful)
function batched({ riders, drivers }) {
  let best = null;
  let bestCost = Infinity;
  const walk = (i, used, picks, cost) => {
    if (cost >= bestCost) return;
    if (i === riders.length) { best = picks; bestCost = cost; return; }
    drivers.forEach((d, j) => {
      if (!used.includes(j)) walk(i + 1, [...used, j], [...picks, j], cost + dist(riders[i], d));
    });
  };
  walk(0, [], [], 0);
  return best;
}

export default function MatchLab() {
  const [world, setWorld] = useState(TRAP);
  const [mode, setMode] = useState('nearest');
  const pairs = { nearest: nearest(world), batched: batched(world) };
  const total = (p) => p.reduce((sum, d, r) => sum + dist(world.riders[r], world.drivers[d]), 0) / PX_PER_MIN;
  const worst = (p) => Math.max(...p.map((d, r) => dist(world.riders[r], world.drivers[d]))) / PX_PER_MIN;
  const saved = total(pairs.nearest) - total(pairs.batched);

  return (
    <div className="panel">
      <div className="ub-head"><h3 className="ub-h3">🤝 Lab: nearest driver, or best set of pairs?</h3></div>
      <p className="ub-note">Riders asked in the order A, B, C… Switch between the two rules and compare the total wait. Straight lines stand in for road time.</p>
      <div className="trace-tabs">
        <button className={`chip wide ${mode === 'nearest' ? 'on' : ''}`} aria-pressed={mode === 'nearest'} onClick={() => setMode('nearest')}>Nearest, first come</button>
        <button className={`chip wide ${mode === 'batched' ? 'on' : ''}`} aria-pressed={mode === 'batched'} onClick={() => setMode('batched')}>Batched</button>
        <button className="chip wide" onClick={() => setWorld(random())}>🎲 New positions</button>
        <button className="chip wide" onClick={() => setWorld(TRAP)}>↺ The classic trap</button>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="ub-city" role="img" aria-label={`Total pickup time ${total(pairs[mode]).toFixed(1)} minutes`}>
        {pairs[mode].map((d, r) => (
          <motion.line key={r} initial={false} animate={{ x1: world.riders[r].x, y1: world.riders[r].y, x2: world.drivers[d].x, y2: world.drivers[d].y }}
            stroke={mode === 'batched' ? '#2ecc71' : '#f5c542'} strokeWidth="2.5" strokeDasharray="6 5" />
        ))}
        {world.drivers.map((d, i) => <text key={i} x={d.x} y={d.y + 7} textAnchor="middle" fontSize="20">🚗</text>)}
        {world.riders.map((r, i) => (
          <g key={i}>
            <circle cx={r.x} cy={r.y} r="12" fill="#4cc9f0" />
            <text x={r.x} y={r.y + 4.5} textAnchor="middle" fontSize="13" fontWeight="800" fill="#07080f">{NAMES[i]}</text>
          </g>
        ))}
      </svg>
      <div className="ub-sums">
        <div><b className={mode === 'nearest' ? '' : 'dim'}>{total(pairs.nearest).toFixed(1)} min</b><span>total wait, nearest · worst {worst(pairs.nearest).toFixed(1)}</span></div>
        <i>vs</i>
        <div><b className={mode === 'batched' ? 'green' : 'dim'}>{total(pairs.batched).toFixed(1)} min</b><span>total wait, batched · worst {worst(pairs.batched).toFixed(1)}</span></div>
      </div>
      <p className="ub-note">
        {saved > 0.05 ? `Batching saves ${saved.toFixed(1)} minutes of waiting here, in exchange for holding requests a moment before deciding.` : 'Here the simple rule already finds the best pairing. Batching helps when drivers are contested.'}
        {' '}Batching lowers the total; one individual rider can still wait longer than before.
      </p>
    </div>
  );
}
