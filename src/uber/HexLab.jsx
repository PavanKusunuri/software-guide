import { useMemo, useState } from 'react';

const W = 720;
const H = 420;
const R3 = Math.sqrt(3);
const WANT = 3; // drivers to find before stopping

// small seeded generator so the city looks the same on every visit
function city(seed, count = 220) {
  let s = seed * 7919 + 17;
  const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
  return Array.from({ length: count }, (_, i) => {
    // a third of the drivers cluster downtown
    if (i % 3 === 0) return { x: 190 + rnd() * 190, y: 110 + rnd() * 150 };
    return { x: 8 + rnd() * (W - 16), y: 8 + rnd() * (H - 16) };
  });
}

const GRIDS = {
  hex: {
    label: '⬡ Hexagons (H3-style)',
    cell(x, y, s) {
      const q = ((R3 / 3) * x - y / 3) / s;
      const r = ((2 / 3) * y) / s;
      let [cx, cz] = [Math.round(q), Math.round(r)];
      const cy = Math.round(-q - r);
      const [dx, dy, dz] = [Math.abs(cx - q), Math.abs(cy + q + r), Math.abs(cz - r)];
      if (dx > dy && dx > dz) cx = -cy - cz;
      else if (dz >= dy) cz = -cx - cy;
      return [cx, cz];
    },
    distance: ([q1, r1], [q2, r2]) => (Math.abs(q1 - q2) + Math.abs(r1 - r2) + Math.abs(q1 + r1 - q2 - r2)) / 2,
    centre: ([q, r], s) => [s * R3 * (q + r / 2), s * 1.5 * r],
    shape: ([x, y], s) => Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 180) * (60 * i - 30);
      return `${(x + s * Math.cos(a)).toFixed(1)},${(y + s * Math.sin(a)).toFixed(1)}`;
    }).join(' '),
  },
  square: {
    label: '▦ Squares (geohash-style)',
    cell: (x, y, s) => [Math.floor(x / (s * 1.6)), Math.floor(y / (s * 1.6))],
    distance: ([a, b], [c, d]) => Math.max(Math.abs(a - c), Math.abs(b - d)),
    centre: ([a, b], s) => [(a + 0.5) * s * 1.6, (b + 0.5) * s * 1.6],
    shape: ([x, y], s) => {
      const h = s * 0.8;
      return `${x - h},${y - h} ${x + h},${y - h} ${x + h},${y + h} ${x - h},${y + h}`;
    },
  },
};

export default function HexLab() {
  const [kind, setKind] = useState('hex');
  const [size, setSize] = useState(34);
  const [seed, setSeed] = useState(1);
  const [rider, setRider] = useState({ x: 430, y: 220 });
  const grid = GRIDS[kind];
  const drivers = useMemo(() => city(seed), [seed]);

  const { cells, origin } = useMemo(() => {
    const map = new Map();
    for (let y = -size; y <= H + size; y += size / 3) {
      for (let x = -size; x <= W + size; x += size / 3) {
        const c = grid.cell(x, y, size);
        map.set(c.join(), c);
      }
    }
    return { cells: [...map.values()], origin: grid.cell(rider.x, rider.y, size) };
  }, [grid, size, rider]);

  // widen the search one ring at a time until enough drivers are inside
  const rings = drivers.map((d) => grid.distance(grid.cell(d.x, d.y, size), origin));
  let k = 0;
  while (k < 40 && rings.filter((r) => r <= k).length < WANT) k++;
  const examined = rings.filter((r) => r <= k).length;
  const searched = cells.filter((c) => grid.distance(c, origin) <= k);
  const side = kind === 'hex' ? 6 : 8;

  const pick = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    setRider({ x: ((e.clientX - box.left) / box.width) * W, y: ((e.clientY - box.top) / box.height) * H });
  };

  return (
    <div className="panel">
      <div className="ub-head"><h3 className="ub-h3">🔎 Lab: who is near this rider?</h3></div>
      <p className="ub-note">Click anywhere on the city to move the rider. The search opens rings of cells until it holds at least {WANT} drivers, and never looks at the rest.</p>
      <div className="trace-tabs">
        {Object.entries(GRIDS).map(([key, g]) => (
          <button key={key} className={`chip wide ${kind === key ? 'on' : ''}`} aria-pressed={kind === key} onClick={() => setKind(key)}>{g.label}</button>
        ))}
        <button className="chip wide" onClick={() => setRider({ x: 20 + Math.random() * (W - 40), y: 20 + Math.random() * (H - 40) })}>🧍 Random rider</button>
        <button className="chip wide" onClick={() => setSeed((s) => s + 1)}>🚗 Move drivers</button>
      </div>
      <label className="ub-range">Cell size
        <input type="range" min="18" max="70" value={size} onChange={(e) => setSize(+e.target.value)} />
      </label>
      <svg viewBox={`0 0 ${W} ${H}`} className="ub-city" onClick={pick} role="img" aria-label={`City map. ${examined} of ${drivers.length} drivers examined.`}>
        {cells.map((c) => {
          const d = grid.distance(c, origin);
          return <polygon key={c.join()} points={grid.shape(grid.centre(c, size), size)} className={d === 0 ? 'home' : d <= k ? 'near' : ''} />;
        })}
        {drivers.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={rings[i] <= k ? 5 : 2.8} className={rings[i] <= k ? 'found' : 'idle'} />)}
        <text x={rider.x} y={rider.y + 8} textAnchor="middle" fontSize="24">🧍</text>
      </svg>
      <div className="ub-sums">
        <div><b>{searched.length}</b><span>cells looked up</span></div>
        <div><b>{examined}</b><span>drivers examined</span></div>
        <i>vs</i>
        <div><b className="red">{drivers.length}</b><span>if you scanned everyone</span></div>
      </div>
      <p className="ub-note">
        {kind === 'hex'
          ? `A hexagon has ${side} neighbours, all the same distance from its centre, so each ring grows evenly in every direction.`
          : `A square has ${side} neighbours at two different distances: the diagonal ones are about 41% farther.`}
        {' '}Try tiny cells (many lookups) and huge cells (many drivers to compare).
      </p>
    </div>
  );
}
