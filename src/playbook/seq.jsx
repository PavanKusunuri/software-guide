import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useTick } from './ui.jsx';

/*
  SeqPlayer — an animated sequence diagram with play / pause / step controls.

  actors: [{ id, name, icon }]            columns (lifelines), left → right
  frames: [{
    from, to,        actor ids. from === to draws a self-action box. Omit both for a time/narration band.
    label,           text on the arrow / box / band
    tone,            '' | 'ok' | 'bad' | 'warn'   colour of this step
    say,             one-sentence narration shown under the diagram
    state,           { actorId: 'text' | ['line', 'line'] }   replaces that actor's state card (persists)
    flag,            { actorId: 'ok' | 'bad' | 'warn' | '' }  border colour of the actor card (persists)
    lost,            true → the arrow stops half-way with a ✕ (message dropped)
  }]
*/

const TONE = { '': '#4cc9f0', ok: '#2ecc71', bad: '#ff5d6c', warn: '#f5c542' };
const W = 640;
const ROW = 44;
const HEAD = 62;

const EMPTY = {};
export default function SeqPlayer({ actors, frames, initial = EMPTY, speed: speed0 = 1100, hint = 'Press ▶ Play — or step through one message at a time.' }) {
  const [cur, setCur] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(speed0);

  // A new scenario (controls changed) restarts the animation.
  useEffect(() => { setCur(-1); setPlaying(false); }, [frames]);

  useTick(() => setCur((c) => Math.min(c + 1, frames.length - 1)), speed, playing && cur < frames.length - 1);
  useEffect(() => { if (cur >= frames.length - 1) setPlaying(false); }, [cur, frames.length]);

  const n = actors.length;
  const xs = useMemo(() => Object.fromEntries(actors.map((a, i) => [a.id, ((i + 0.5) * W) / n])), [actors, n]);
  const H = HEAD + frames.length * ROW + 14;

  const { state, flag } = useMemo(() => {
    const st = { ...initial }; const fl = {};
    for (let i = 0; i <= cur && i < frames.length; i += 1) {
      const f = frames[i];
      if (f.state) Object.assign(st, f.state);
      if (f.flag) Object.assign(fl, f.flag);
    }
    return { state: st, flag: fl };
  }, [frames, cur, initial]);

  const now = frames[cur];
  const atEnd = cur >= frames.length - 1;
  const play = () => {
    if (playing) { setPlaying(false); return; }
    if (atEnd || cur < 0) setCur(0);
    setPlaying(true);
  };

  return (
    <div className="pq">
      <div className="pq-scroll">
        <svg viewBox={`0 0 ${W} ${H}`} className="pq-svg" role="img" aria-label="Animated sequence diagram">
          <defs>
            {Object.entries(TONE).map(([k, c]) => (
              <marker key={k} id={`pq-ah-${k || 'n'}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill={c} /></marker>
            ))}
          </defs>
          {actors.map((a) => (
            <g key={a.id}>
              <rect x={xs[a.id] - 62} y={4} width={124} height={42} rx={12} className="pq-actor" style={{ stroke: flag[a.id] ? TONE[flag[a.id]] : undefined }} />
              <text x={xs[a.id]} y={21} textAnchor="middle" className="pq-icon">{a.icon}</text>
              <text x={xs[a.id]} y={39} textAnchor="middle" className="pq-name">{a.name}</text>
              <line x1={xs[a.id]} x2={xs[a.id]} y1={48} y2={H - 6} className="pq-life" />
            </g>
          ))}
          {frames.slice(0, cur + 1).map((f, i) => {
            const y = HEAD + i * ROW + 18; const isNow = i === cur; const c = TONE[f.tone || ''];
            const op = isNow ? 1 : 0.55;
            if (!f.from && !f.to) {
              return (
                <motion.g key={i} initial={{ opacity: 0 }} animate={{ opacity: isNow ? 1 : 0.6 }}>
                  <rect x={14} y={y - 14} width={W - 28} height={28} rx={8} className="pq-band" style={{ stroke: c, fill: `${c}1f` }} />
                  <text x={W / 2} y={y + 4} textAnchor="middle" className="pq-bandtxt" style={{ fill: c }}>{f.label}</text>
                </motion.g>
              );
            }
            if (f.from === f.to) {
              const x = xs[f.from];
              return (
                <motion.g key={i} initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: op, scale: 1 }} style={{ transformOrigin: `${x}px ${y}px` }}>
                  <rect x={x + 8} y={y - 14} width={Math.min(250, 8 + f.label.length * 6.6)} height={28} rx={8} className="pq-self" style={{ stroke: c, fill: `${c}22` }} />
                  <text x={x + 16} y={y + 4} className="pq-selftxt" style={{ fill: c }}>{f.label}</text>
                </motion.g>
              );
            }
            const x1 = xs[f.from]; const x2 = xs[f.to]; const dir = Math.sign(x2 - x1);
            const xe = f.lost ? x1 + (x2 - x1) * 0.55 : x2 - dir * 2;
            return (
              <g key={i} opacity={op}>
                <motion.line x1={x1} y1={y} x2={xe} y2={y} stroke={c} strokeWidth={2.2} strokeDasharray={f.dashed ? '6 5' : undefined} markerEnd={f.lost ? undefined : `url(#pq-ah-${f.tone || 'n'})`}
                  initial={isNow ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={{ duration: 0.55, ease: 'easeOut' }} />
                {isNow && !f.lost && <motion.circle r={5} cy={y} fill={c} initial={{ cx: x1, opacity: 1 }} animate={{ cx: x2, opacity: 0 }} transition={{ duration: 0.6, ease: 'easeOut' }} />}
                {f.lost && <text x={xe + dir * 8} y={y + 5} className="pq-lost" textAnchor="middle">✕</text>}
                <text x={(x1 + x2) / 2} y={y - 6} textAnchor="middle" className="pq-lbl" style={{ fill: isNow ? '#fff' : '#cdd3e1' }}>{f.label}</text>
              </g>
            );
          })}
          {cur < 0 && <text x={W / 2} y={HEAD + 20} textAnchor="middle" className="pq-hint">{hint}</text>}
        </svg>
      </div>

      <div className="pq-cards" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {actors.map((a) => {
          const s = state[a.id]; const lines = Array.isArray(s) ? s : s ? [s] : [];
          return (
            <div key={a.id} className={`pq-card ${flag[a.id] || ''}`}>
              <b>{a.icon} {a.name}</b>
              {lines.length ? lines.map((l, i) => <span key={i}>{l}</span>) : <span className="dim">—</span>}
            </div>
          );
        })}
      </div>

      <p className={`pq-say ${now?.tone || ''}`} aria-live="polite">{now ? (now.say || now.label) : 'Ready.'}</p>

      <div className="pq-bar">
        <button className="pb-btn" onClick={() => { setPlaying(false); setCur(-1); }} title="Restart">⏮</button>
        <button className="pb-btn" onClick={() => { setPlaying(false); setCur((c) => Math.max(-1, c - 1)); }} disabled={cur < 0} title="Step back">◀</button>
        <button className="pb-btn primary" onClick={play}>{playing ? '⏸ Pause' : atEnd ? '↺ Replay' : cur < 0 ? '▶ Play' : '▶ Resume'}</button>
        <button className="pb-btn" onClick={() => { setPlaying(false); setCur((c) => Math.min(frames.length - 1, c + 1)); }} disabled={atEnd} title="Next step">▶|</button>
        <span className="pq-count">step {Math.max(0, cur + 1)} / {frames.length}</span>
        <label className="pq-speed">speed
          <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
            <option value={1900}>slow</option><option value={1100}>normal</option><option value={600}>fast</option>
          </select>
        </label>
      </div>
    </div>
  );
}
