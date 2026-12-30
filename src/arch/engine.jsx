/* =========================================================
   Tiny storyboard engine.
   A scene is { steps: [{ title, text, dur }], draw({ s, p }) }.
   `s` is the step index, `p` is progress 0..1 inside that step,
   so every frame is a pure function of (s, p): play, pause and
   step all come for free.
   ========================================================= */
import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

export const C = {
  cyan: '#4cc9f0', green: '#3ddc84', amber: '#f5c542', red: '#ff4d5e',
  violet: '#b57bff', orange: '#ff8a5b', pink: '#ff6fae', blue: '#6ab4ff', grey: '#7c879d',
};

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** progress of the window [a, b] inside p */
export const seg = (p, a, b) => clamp((p - a) / (b - a));
export const within = (p, a, b = 2) => p >= a && p < b;

/* ---------- paths ---------- */
/** quadratic curve sampled into points */
export function curve(a, c, b, n = 24) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
  });
}

function along(pts, t) {
  const lens = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    lens.push(l);
    total += l;
  }
  let d = clamp(t) * total;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const k = lens[i] ? d / lens[i] : 0;
      return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)];
    }
    d -= lens[i];
  }
  return pts[0];
}

const toD = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');

/* ---------- primitives ---------- */
export function Wire({ pts, color = C.grey, on, dashed, arrow = true, show = true, width = 2 }) {
  const [x2, y2] = pts[pts.length - 1];
  const [x1, y1] = pts[pts.length - 2];
  const a = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const op = !show ? 0 : on ? 0.9 : 0.28;
  return (
    <g style={{ opacity: op, transition: 'opacity .45s' }}>
      <path d={toD(pts)} fill="none" stroke={color} strokeWidth={on ? width + 0.6 : width} strokeLinecap="round"
        strokeDasharray={on || dashed ? '7 8' : undefined} className={on ? 'ax-flow' : undefined} />
      {arrow && <path d="M-9,-6 L1,0 L-9,6 Z" fill={color} transform={`translate(${x2},${y2}) rotate(${a})`} />}
    </g>
  );
}

export function Pill({ x, y, text, color = C.cyan, show = true, solid, size = 12 }) {
  const w = [...String(text)].length * size * 0.57 + 18;
  const h = size + 11;
  return (
    <g className="ax-t" style={{ transform: `translate(${x}px, ${y}px) scale(${show ? 1 : 0.5})`, opacity: show ? 1 : 0, pointerEvents: 'none' }}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={solid ? color : '#0c0f1d'} stroke={color} strokeWidth="1.4" />
      <text y={size * 0.36} textAnchor="middle" fontSize={size} fontWeight="700" fill={solid ? '#07080f' : color}>{text}</text>
    </g>
  );
}

/** a glowing message travelling along `pts` between progress `from` and `to` */
export function Packet({ pts, p, from = 0, to = 1, color = C.cyan, label, r = 7 }) {
  if (p < from || p > to + 0.09) return null;
  const raw = seg(p, from, to);
  const arrived = p > to;
  const [x, y] = along(pts, ease(raw));
  const ripple = seg(p, to, to + 0.09);
  return (
    <g style={{ pointerEvents: 'none' }}>
      {!arrived && [5, 4, 3, 2, 1].map((k) => {
        const [tx, ty] = along(pts, ease(clamp(raw - k * 0.035)));
        return <circle key={k} cx={tx} cy={ty} r={r * (1 - k * 0.13)} fill={color} opacity={0.42 - k * 0.065} />;
      })}
      {arrived ? (
        <circle cx={x} cy={y} r={r + ripple * 24} fill="none" stroke={color} strokeWidth={3 * (1 - ripple)} opacity={1 - ripple} />
      ) : (
        <>
          <circle cx={x} cy={y} r={r * 1.9} fill={color} opacity=".18" />
          <circle cx={x} cy={y} r={r} fill={color} />
          <circle cx={x} cy={y} r={r * 0.42} fill="#fff" />
          {label && <Chip x={x} y={y - 21} text={label} color={color} />}
        </>
      )}
    </g>
  );
}

/* label that follows a packet (no CSS transition, so it stays glued to it) */
function Chip({ x, y, text, color }) {
  const w = [...String(text)].length * 6.9 + 16;
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-w / 2} y={-10.5} width={w} height={21} rx={10.5} fill="#0c0f1d" stroke={color} strokeWidth="1.2" />
      <text y="4.3" textAnchor="middle" fontSize="12" fontWeight="700" fill="#f4f6fb">{text}</text>
    </g>
  );
}

/** a component box; x/y are its centre, so moving it animates smoothly */
export function Box({ x, y, w = 150, h = 70, icon, label, sub, color = C.cyan, hot, dead, dim, show = true, db, dashed }) {
  const c = dead ? C.red : color;
  const scale = !show ? 0.6 : hot ? 1.06 : 1;
  const ry = 10;
  const textX = icon ? -w / 2 + 44 : 0;
  const anchor = icon ? 'start' : 'middle';
  const dy = db ? 5 : 0;
  return (
    <g className="ax-t" style={{ transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity: !show ? 0 : dim ? 0.28 : 1 }}>
      <g className={dead ? 'ax-shake' : undefined}>
        {hot && <rect className="ax-ring" x={-w / 2 - 6} y={-h / 2 - 6} width={w + 12} height={h + 12} rx={19} fill="none" stroke={c} strokeWidth="2" />}
        <g style={{ filter: `drop-shadow(0 0 ${hot || dead ? 14 : 4}px ${c}${hot || dead ? 'aa' : '33'})`, transition: 'filter .35s' }}>
          {db ? (
            <>
              <path d={`M${-w / 2},${-h / 2 + ry} v${h - 2 * ry} a${w / 2},${ry} 0 0 0 ${w},0 v${-(h - 2 * ry)}`} fill="#0f1324" stroke={c} strokeWidth="1.8" />
              <ellipse cy={-h / 2 + ry} rx={w / 2} ry={ry} fill="#171c33" stroke={c} strokeWidth="1.8" />
            </>
          ) : (
            <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={14} fill="#0f1324" stroke={c} strokeWidth="1.8" strokeDasharray={dashed ? '6 5' : undefined} />
          )}
          {hot && !db && <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={14} fill={c} opacity=".13" />}
        </g>
        {icon && <text x={-w / 2 + 12} y={dy + 8} fontSize="23">{dead ? '💥' : icon}</text>}
        <text x={textX} y={dy + (sub ? -3 : 5)} textAnchor={anchor} fontSize="13.5" fontWeight="700" fill="#f4f6fb">{label}</text>
        {sub && <text x={textX} y={dy + 15} textAnchor={anchor} fontSize="11.5" fill={dead ? '#ff9aa2' : '#9aa4b8'}>{sub}</text>}
      </g>
    </g>
  );
}

export function Note({ x, y, children, color = '#9aa4b8', size = 12.5, anchor = 'middle', show = true, bold }) {
  return (
    <text x={x} y={y} fontSize={size} fill={color} textAnchor={anchor} fontWeight={bold ? 700 : 500}
      style={{ opacity: show ? 1 : 0, transition: 'opacity .45s' }}>{children}</text>
  );
}

export function Zone({ x, y, w, h, color, label, show = true, on }) {
  return (
    <g style={{ opacity: show ? 1 : 0, transition: 'opacity .45s' }}>
      <rect x={x} y={y} width={w} height={h} rx={18} fill={color} fillOpacity={on ? 0.12 : 0.05} stroke={color} strokeOpacity={on ? 0.8 : 0.35} strokeDasharray="6 6" style={{ transition: 'fill-opacity .4s' }} />
      {label && <text x={x + 14} y={y + 20} fontSize="11.5" fontWeight="800" letterSpacing="1.2" fill={color}>{label}</text>}
    </g>
  );
}

/** big ✖ that pops in */
export function Cross({ x, y, show }) {
  return (
    <g className="ax-t" style={{ transform: `translate(${x}px, ${y}px) scale(${show ? 1 : 0})`, opacity: show ? 1 : 0 }}>
      <circle r="17" fill="#2a0d14" stroke={C.red} strokeWidth="2.5" />
      <path d="M-7,-7 L7,7 M7,-7 L-7,7" stroke={C.red} strokeWidth="3.5" strokeLinecap="round" />
    </g>
  );
}

/* ---------- player ---------- */
const HOLD = 1.22; // stay on the finished frame a little before moving on
const STILL = 0.62; // frame shown when motion is reduced

const prefersReduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function Player({ scene, label }) {
  const n = scene.steps.length;
  const [reduced] = useState(prefersReduced);
  const [pos, setPos] = useState({ s: 0, p: reduced ? STILL : 0 });
  const [playing, setPlaying] = useState(!reduced);
  const [speed, setSpeed] = useState(1);
  const [visible, setVisible] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) { setVisible(true); return undefined; }
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !visible) return undefined;
    let raf;
    let last;
    const loop = (now) => {
      const dt = last == null ? 0 : Math.min(now - last, 100);
      last = now;
      setPos(({ s, p }) => {
        const next = p + (dt * speed) / ((scene.steps[s].dur || 6) * 1000);
        return next >= HOLD ? { s: (s + 1) % n, p: 0 } : { s, p: next };
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, visible, speed, scene, n]);

  const jump = useCallback((to) => setPos({ s: (to + n) % n, p: playing ? 0 : STILL }), [n, playing]);
  const onKey = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); jump(pos.s + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); jump(pos.s - 1); }
  };

  const step = scene.steps[pos.s];
  const p = clamp(pos.p);

  return (
    <div className="ax-player" ref={ref} onKeyDown={onKey}>
      <div className={`ax-stage ${playing && visible ? '' : 'paused'}`} tabIndex={0} aria-label={`${label} animation. Use left and right arrow keys to change step.`}>
        <svg viewBox={`0 0 1000 ${scene.h || 560}`} role="img" aria-label={`${label}: ${step.title}. ${step.text}`}>
          <defs>
            <pattern id="ax-dots" width="26" height="26" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="1.1" fill="rgba(255,255,255,.07)" />
            </pattern>
          </defs>
          <rect width="1000" height={scene.h || 560} fill="url(#ax-dots)" />
          {scene.draw({ s: pos.s, p })}
        </svg>
      </div>

      {scene.extra?.({ s: pos.s, p })}

      <p className="ax-swipe">↔ Swipe the diagram, or turn your phone sideways</p>

      <motion.div key={pos.s} className="ax-caption" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <span className="ax-stepno">{pos.s + 1}<small>/{n}</small></span>
        <div><b>{step.title}</b><p>{step.text}</p></div>
      </motion.div>

      <div className="ax-bar">
        <button className="ax-play" onClick={() => setPlaying((v) => !v)} aria-label={playing ? 'Pause' : 'Play'}>{playing ? '❚❚ Pause' : '▶ Play'}</button>
        <button onClick={() => jump(pos.s - 1)} aria-label="Previous step">‹</button>
        <div className="ax-track">
          {scene.steps.map((st, i) => (
            <button key={st.title} onClick={() => jump(i)} title={st.title} aria-label={`Step ${i + 1}: ${st.title}`} aria-current={i === pos.s}>
              <i style={{ width: `${i < pos.s ? 100 : i === pos.s ? p * 100 : 0}%` }} />
            </button>
          ))}
        </div>
        <button onClick={() => jump(pos.s + 1)} aria-label="Next step">›</button>
        <button className="ax-speed" onClick={() => setSpeed((v) => (v === 1 ? 1.6 : v === 1.6 ? 0.6 : 1))} title="Playback speed">{speed}×</button>
      </div>
    </div>
  );
}
