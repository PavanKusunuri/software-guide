/* OWASP Top 10 as a castle with ten gates. Attacks keep coming; open gates let them through. */
import { useRef, useState } from 'react';
import { Btn } from '../../playbook/ui.jsx';
import { prefersReduced, useLoop, useOnScreen } from './live.js';

const S = 480; const C = S / 2;
const R = { gate: 128, core: 50, spawn: 232 };
const polar = (deg, r) => { const a = ((deg - 90) * Math.PI) / 180; return [C + Math.cos(a) * r, C + Math.sin(a) * r]; };
const arc = (a, b, r) => { const [x1, y1] = polar(a, r); const [x2, y2] = polar(b, r); return `M${x1},${y1} A${r},${r} 0 0 1 ${x2},${y2}`; };
const LOG = 8; // index of A09, logging and monitoring

export function Siege({ gates, on, toggle }) {
  const ref = useRef(null);
  const visible = useOnScreen(ref);
  const [playing, setPlaying] = useState(() => !prefersReduced());
  const world = useRef({ shots: [], sparks: [], next: 0.2, id: 0, breaches: 0, seen: 0, blocked: 0, shake: 0 });
  const [, frame] = useState(0);

  useLoop((dt) => {
    const w = world.current;
    w.next -= dt;
    w.shake = Math.max(0, w.shake - dt * 3);
    if (w.next <= 0) {
      const g = Math.floor(Math.random() * gates.length);
      w.shots.push({ id: w.id, g, deg: g * 36 + (Math.random() - 0.5) * 20, r: R.spawn });
      w.id += 1;
      w.next = 0.22 + Math.random() * 0.25;
    }
    w.shots = w.shots.filter((s) => {
      s.r -= dt * 105;
      const shielded = on[gates[s.g].id];
      if (shielded && !s.inside && s.r <= R.gate + 12) {
        w.blocked += 1;
        w.sparks.push({ id: s.id, deg: s.deg, r: R.gate + 10, t: 0, tone: '#3ddc84' });
        return false;
      }
      if (s.r < R.gate - 12) s.inside = true; // already through the gate
      if (s.r <= R.core) {
        w.breaches += 1;
        if (on[gates[LOG].id]) w.seen += 1;
        w.shake = 1;
        w.sparks.push({ id: s.id, deg: s.deg, r: R.core, t: 0, tone: '#ff3b4e' });
        return false;
      }
      return true;
    });
    w.sparks = w.sparks.filter((s) => { s.t += dt * 1.8; return s.t < 1; });
    frame((n) => (n + 1) % 1e6);
  }, playing && visible);

  const w = world.current;
  const open = gates.filter((g) => !on[g.id]).length;
  const reset = () => { Object.assign(w, { shots: [], sparks: [], breaches: 0, seen: 0, blocked: 0, shake: 0 }); frame((n) => n + 1); };
  const jolt = w.shake ? Math.sin(w.shake * 40) * 4 * w.shake : 0;
  const coreColor = open === 0 ? '#3ddc84' : open <= 4 ? '#f5c542' : '#ff3b4e';

  return (
    <div className="sm-siege" ref={ref}>
      <svg viewBox={`0 0 ${S} ${S}`} role="group" aria-label="Your app as a castle with ten gates. Select a gate to open or close it.">
        <circle cx={C} cy={C} r={R.spawn} className="sm-orbit" />
        <circle cx={C} cy={C} r={(R.spawn + R.gate) / 2 + 8} className="sm-orbit" />
        {w.shots.map((s) => {
          const [x, y] = polar(s.deg, s.r); const [tx, ty] = polar(s.deg, s.r + 24);
          return <g key={s.id}><line x1={x} y1={y} x2={tx} y2={ty} stroke="#ff3b4e" strokeWidth="3" strokeLinecap="round" opacity=".4" /><circle cx={x} cy={y} r="5" fill="#ff5c6c" /></g>;
        })}
        {gates.map((g, i) => {
          const [lx, ly] = polar(i * 36, R.gate + 31);
          const act = () => toggle(g.id);
          return (
            <g key={g.id} className={`sm-gate ${on[g.id] ? 'ok' : 'open'}`} role="button" tabIndex={0} aria-pressed={!!on[g.id]} aria-label={`${g.id} ${g.name}: ${on[g.id] ? 'defended' : 'open'}`}
              onClick={act} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } }}>
              <title>{`${g.id} ${g.name}`}</title>
              <path d={arc(i * 36 - 18, i * 36 + 18, R.gate + 14)} className="hit" />
              <path d={arc(i * 36 - 14, i * 36 + 14, R.gate)} className="wall" />
              <text x={lx} y={ly + 5} textAnchor="middle">{g.id}</text>
            </g>
          );
        })}
        {w.sparks.map((s) => { const [x, y] = polar(s.deg, s.r); return <circle key={s.id} cx={x} cy={y} r={5 + s.t * 24} fill="none" stroke={s.tone} strokeWidth={3 * (1 - s.t)} opacity={1 - s.t} />; })}
        <g transform={`translate(${C + jolt},${C})`}>
          <circle r={R.core} fill={coreColor} fillOpacity={0.12 + w.shake * 0.3} stroke={coreColor} strokeWidth="2.5" style={{ transition: 'stroke .4s' }} />
          <text y="4" textAnchor="middle" fontSize="34">🏰</text>
          <text y="28" textAnchor="middle" fontSize="13" fontWeight="700" fill="#eef1f8">Your app</text>
        </g>
      </svg>
      <div className="sm-siege-side">
        <div className="sm-count ok"><b>{w.blocked}</b><span>attacks stopped at a gate</span></div>
        <div className="sm-count bad"><b>{w.breaches}</b><span>attacks that got in</span></div>
        <div className={`sm-count ${on[gates[LOG].id] ? 'ok' : 'warn'}`}><b>{w.seen}</b><span>break-ins you know about{on[gates[LOG].id] ? '' : ' (A09 logging is off, so you see none)'}</span></div>
        <div className="pb-row"><Btn small onClick={() => setPlaying((p) => !p)}>{playing ? '⏸ Pause' : '▶ Play'}</Btn><Btn small onClick={reset}>↻ Reset counters</Btn></div>
      </div>
    </div>
  );
}
