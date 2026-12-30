import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';

const VIEW = { w: 790, h: 372 };
const TALL = { w: 470, h: 556 }; // phones: the same scene turned on its side
const NODE = { w: 128, h: 78 };
const FLY = 0.8; // seconds a packet takes to travel
const GAP = 0.85; // seconds between chained packets
const TONES = { info: '#4cc9f0', ok: '#3ddc84', bad: '#ff3b4e', warn: '#f5c542', key: '#b57bff', block: '#ff3b4e' };

/* Where the line from a to b leaves a's box. */
function edge(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.min((NODE.w / 2 + 3) / Math.abs(dx || 1e-6), (NODE.h / 2 + 3) / Math.abs(dy || 1e-6));
  return { x: a.x + dx * t, y: a.y + dy * t };
}

/* Portrait layout: grid columns run top to bottom and rows left to right, so a phone sees the whole scene. */
const tallX = (y) => 75 + ((y - 70) / 120) * 160;
const tallY = (x) => 56 + ((x - 80) / 210) * 146;
const turnNode = (n) => ({ ...n, x: tallX(n.y), y: tallY(n.x) });
const turnZone = (z) => {
  const x = Math.max(1, tallX(z.y));
  const y = Math.max(1, tallY(z.x) - 8);
  return { ...z, x, y, w: Math.min((z.h / 120) * 160, TALL.w - x - 1), h: Math.min((z.w / 210) * 146 + 8, TALL.h - y - 1) };
};

export function useNarrow() {
  const query = '(max-width: 720px)';
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return narrow;
}

/* Replay every step up to `index` to get the current look of each node and zone. */
function stateAt(scene, index) {
  const nodes = {};
  const zones = {};
  scene.nodes.forEach((n) => { nodes[n.id] = { ...n }; });
  (scene.zones || []).forEach((z, k) => { zones[z.id || `z${k}`] = { ...z }; });
  scene.steps.slice(0, index + 1).forEach((step) => {
    const target = (id) => nodes[id] || zones[id];
    (step.show || []).forEach((id) => { if (target(id)) target(id).hidden = false; });
    (step.hide || []).forEach((id) => { if (target(id)) target(id).hidden = true; });
    Object.entries(step.set || {}).forEach(([id, v]) => {
      if (target(id)) Object.assign(target(id), typeof v === 'string' ? { s: v } : v);
    });
  });
  return { nodes, zones };
}

/* Share of a label (centre x,y, width w) that lies on top of node boxes. */
const covered = (x, y, w, boxes) => boxes.reduce((sum, b) => sum
  + Math.max(0, Math.min(x + w / 2, b.x + NODE.w / 2) - Math.max(x - w / 2, b.x - NODE.w / 2))
  * Math.max(0, Math.min(y + 10, b.y + NODE.h / 2) - Math.max(y - 10, b.y - NODE.h / 2)), 0) / (w * 20);

function Packet({ from, to, label, tone = 'info', order = 0, still, view, boxes }) {
  const color = TONES[tone] || TONES.info;
  const s = edge(from, to);
  let e = edge(to, from);
  if (tone === 'block') e = { x: s.x + (e.x - s.x) * 0.72, y: s.y + (e.y - s.y) * 0.72 };
  const len = Math.hypot(e.x - s.x, e.y - s.y) || 1;
  const size = view === TALL ? 14 : 12;
  const width = label ? label.length * size * 0.555 + 14 : 0;
  // The label sits beside the line; opposite directions land on opposite sides.
  const at = (t) => {
    // Next to a landscape vertical line, the label also clears its own width.
    const side = view !== TALL && Math.abs(e.x - s.x) < 30 ? 13 + width / 2 : 13;
    const x = s.x + (e.x - s.x) * t + (-(e.y - s.y) / len) * side;
    let y = s.y + (e.y - s.y) * t + ((e.x - s.x) / len) * 13;
    // Portrait boxes sit close side by side, so a sideways label goes just below or above them.
    if (view === TALL && Math.abs(to.y - from.y) < 20) y = Math.min(view.h - size, Math.max(size, from.y + Math.sign(to.x - from.x) * (NODE.h / 2 + 12)));
    return { x: Math.min(view.w - width / 2 - 2, Math.max(width / 2 + 2, x)), y };
  };
  // Landscape uses the middle. Portrait has less room, so it slides along the line to the clearest spot.
  const spots = (view === TALL ? [0.68, 0.5, 0.32, 0.85, 0.15] : [0.5]).map(at);
  const { x: cx, y: my } = spots.reduce((best, p) => (covered(p.x, p.y, width || 1, boxes) < covered(best.x, best.y, width || 1, boxes) - 0.05 ? p : best));
  const delay = still ? 0 : order * GAP;
  const dur = still ? 0 : FLY;
  return {
    line: (
      <g className="aws-packet">
        <motion.line className="flow-line" x1={s.x} y1={s.y} x2={e.x} y2={e.y} stroke={color} strokeWidth="2" strokeDasharray="6 5"
          initial={{ opacity: 0 }} animate={{ opacity: 0.75 }} transition={{ delay, duration: 0.2 }} />
        <motion.circle r="7" fill={color} style={{ filter: `drop-shadow(0 0 7px ${color})` }}
          initial={{ cx: s.x, cy: s.y, opacity: 0 }} animate={{ cx: e.x, cy: e.y, opacity: 1 }}
          transition={{ delay, duration: dur, ease: 'easeInOut', opacity: { delay, duration: 0.1 } }} />
        {tone === 'block' && (
          <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: delay + dur }}>
            <circle cx={e.x} cy={e.y} r="12" className="aws-stop" />
            <path d={`M${e.x - 5},${e.y - 5}l10,10M${e.x + 5},${e.y - 5}l-10,10`} className="aws-x" />
          </motion.g>
        )}
      </g>
    ),
    label: label ? (
      <motion.g className="aws-tag" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: delay + dur * 0.35 }}>
        <rect x={cx - width / 2} y={my - size * 0.9} width={width} height={size * 1.73} rx={size * 0.865} fill="#0d1020" stroke={color} />
        <text x={cx} y={my + size * 0.32} textAnchor="middle" className="aws-plabel" style={{ fontSize: size }} fill={color}>{label}</text>
      </motion.g>
    ) : null,
  };
}

/* Phones draw the scene at about 0.7 scale, so text starts bigger and shrinks only if the box is too narrow. */
const fit = (text, size) => ({ fontSize: Math.min(size, (NODE.w - 8) / ([...text].length * 0.56)) });

function Node({ n, onClick, tall }) {
  const s = n.s || '';
  return (
    <motion.g className={`aws-node ${s} ${onClick ? 'click' : ''}`} data-id={n.id}
      initial={{ opacity: 0, scale: 0.6, x: n.x, y: n.y }}
      animate={{ opacity: s === 'dim' || s === 'off' ? 0.38 : 1, scale: s === 'hot' ? 1.07 : 1, x: n.x, y: n.y }}
      transition={{ type: 'spring', stiffness: 220, damping: 18 }}
      onClick={onClick ? () => onClick(n.id) : undefined}
      onKeyDown={onClick ? (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onClick(n.id); } } : undefined}
      tabIndex={onClick ? 0 : undefined} role={onClick ? 'button' : undefined} aria-label={onClick ? `Open ${n.label}` : undefined}>
      <motion.g animate={s === 'bad' ? { x: [0, -5, 5, -4, 4, 0] } : { x: 0 }} transition={{ duration: 0.5 }}>
        {(s === 'ok' || s === 'bad' || s === 'hot') && <rect className="aws-halo pulse-ring" x={-NODE.w / 2} y={-NODE.h / 2} width={NODE.w} height={NODE.h} rx="14" />}
        <rect className="aws-box" x={-NODE.w / 2} y={-NODE.h / 2} width={NODE.w} height={NODE.h} rx="14" />
        <text y="-10" textAnchor="middle" className="aws-icon">{n.icon}</text>
        <text y="15" textAnchor="middle" className="aws-label" style={tall ? fit(n.label, 17) : undefined}>{n.label}</text>
        {n.sub && <text y={tall ? 31 : 30} textAnchor="middle" className="aws-sub" style={tall ? fit(n.sub, 14) : undefined}>{n.sub}</text>}
        {n.badge && <text x={NODE.w / 2 - 6} y={-NODE.h / 2 + 12} textAnchor="middle" className="aws-badge">{n.badge}</text>}
      </motion.g>
    </motion.g>
  );
}

export function Stage({ scene, index, runKey, onNodeClick, started = true, label }) {
  const still = useReducedMotion();
  const narrow = useNarrow();
  const view = narrow ? TALL : VIEW;
  const { nodes, zones } = useMemo(() => {
    const state = stateAt(scene, index);
    if (!narrow) return state;
    const map = (obj, fn) => Object.fromEntries(Object.entries(obj).map(([id, v]) => [id, fn(v)]));
    return { nodes: map(state.nodes, turnNode), zones: map(state.zones, turnZone) };
  }, [scene, index, narrow]);
  const step = scene.steps[index];
  const boxes = Object.values(nodes).filter((n) => !n.hidden);
  const packets = !started ? [] : (step.go || [])
    .filter(([from, to]) => nodes[from] && nodes[to])
    .map(([from, to, text, tone, order]) => Packet({ from: nodes[from], to: nodes[to], label: text, tone, order, still, view, boxes }));
  return (
    <div>
      <svg className="aws-svg" viewBox={`0 0 ${view.w} ${view.h}`} role="group" aria-label={label}>
        {Object.entries(zones).filter(([, z]) => !z.hidden).map(([id, z]) => (
          <motion.g key={id} className={`aws-zone ${z.tone || ''} ${z.s || ''}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <rect x={z.x} y={z.y} width={z.w} height={z.h} rx="16" />
            <text x={z.x + 12} y={z.y + 13}>{z.label}</text>
          </motion.g>
        ))}
        {/* lines under the boxes, labels on top of everything */}
        <g key={`l-${runKey}-${index}`}>{packets.map((p, k) => <g key={k}>{p.line}</g>)}</g>
        {boxes.map((n) => <Node key={n.id} n={n} onClick={onNodeClick} tall={narrow} />)}
        <g key={`t-${runKey}-${index}`} pointerEvents="none">{packets.map((p, k) => <g key={k}>{p.label}</g>)}</g>
      </svg>
    </div>
  );
}

const stepMs = (step) => {
  const hops = Math.max(0, ...(step.go || []).map((g) => g[4] || 0));
  return Math.max(2800, 1100 + hops * GAP * 1000 + step.say.length * 32);
};

/* Plays one or more scenes back to back. `modes` is [{ id, label, scene }].
   `aside(step, mode)` can add something under the controls, such as the code a step runs. */
export default function Player({ modes, onNodeClick, label, aside }) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, amount: 0.3 });
  const visible = useInView(ref, { amount: 0.3 });
  const [m, setM] = useState(0);
  const [i, setI] = useState(0);
  const [run, setRun] = useState(0);
  const [playing, setPlaying] = useState(!reduce);
  const mode = modes[m];
  const { steps } = mode.scene;
  const atEnd = m === modes.length - 1 && i === steps.length - 1;

  const jump = (nm, ni) => { setM(nm); setI(ni); setRun((r) => r + 1); };
  const forward = () => {
    if (i < steps.length - 1) setI(i + 1);
    else if (m < modes.length - 1) jump(m + 1, 0);
    else setPlaying(false);
  };
  const back = () => {
    if (i > 0) jump(m, i - 1);
    else if (m > 0) jump(m - 1, modes[m - 1].scene.steps.length - 1);
  };

  useEffect(() => {
    if (!playing || !visible) return undefined;
    const id = setTimeout(forward, stepMs(steps[i]));
    return () => clearTimeout(id);
  }, [playing, visible, m, i, run]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = () => {
    if (!playing && atEnd) jump(0, 0);
    setPlaying((p) => !p);
  };

  return (
    <div className="aws-player" ref={ref}>
      {modes.length > 1 && (
        <div className="aws-modes" role="group" aria-label="Scenario">
          {modes.map((md, k) => (
            <button key={md.id} className={`${md.id} ${k === m ? 'on' : ''}`} aria-pressed={k === m} onClick={() => { jump(k, 0); setPlaying(!reduce); }}>{md.label}</button>
          ))}
        </div>
      )}
      <div className={`aws-frame ${mode.id}`}>
        <Stage scene={mode.scene} index={i} runKey={`${m}-${run}`} onNodeClick={onNodeClick} started={seen} label={label} />
      </div>
      <motion.p key={`${m}-${i}`} className={`aws-say ${mode.id}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} aria-live="polite">
        <span>{i + 1}/{steps.length}</span>{steps[i].say}
      </motion.p>
      <div className="aws-controls">
        <button className="pb-btn small" onClick={() => { setPlaying(false); back(); }} disabled={m === 0 && i === 0}>◀ Back</button>
        <button className="pb-btn small primary" onClick={toggle}>{playing ? '⏸ Pause' : atEnd ? '↻ Replay' : '▶ Play'}</button>
        <button className="pb-btn small" onClick={() => { setPlaying(false); forward(); }} disabled={atEnd}>Next ▶</button>
        <div className="aws-dots">
          {steps.map((st, k) => (
            <button key={k} className={k === i ? 'on' : k < i ? 'past' : ''} onClick={() => { setPlaying(false); jump(m, k); }} aria-label={`Step ${k + 1}: ${st.say}`} />
          ))}
        </div>
      </div>
      {aside?.(steps[i], mode)}
    </div>
  );
}
