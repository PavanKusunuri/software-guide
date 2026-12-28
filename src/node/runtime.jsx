/* =========================================================
   Node.js runtime view, shared by the Call Stack, Microtask
   and Macrotask lessons.

   A scene is a list of steps, each with one or more `frames`.
   A frame is a plain snapshot of the whole runtime:
     { line, stack, apis, micro, macro, logs, loop, hot, pills }
   Items keep the SAME id while they travel (API -> queue -> stack),
   so React keeps the element and CSS slides it to its new slot.
   ========================================================= */
import { useEffect, useState } from 'react';
import { C, Zone, Pill, Note, clamp } from '../arch/engine.jsx';

/** small helper to build an item */
export const it = (id, label, color = C.cyan, sub) => ({ id, label, color, sub });

/* ---------- layout ---------- */
const STACK = { x: 316, w: 180, cx: 406, base: 512, step: 46 };
const LANE = { x: 516, w: 468, first: 574, gap: 112 };
const Y = { apis: 78, micro: 212, macro: 334 };

/* ---------- tiny syntax colouring for the code panel ---------- */
const TOKEN = /('[^']*'|\/\/.*$|\b(?:const|let|function|async|await|return|new|while|if|for|true)\b|\b\d+\b|=>)/g;
function Code({ text }) {
  return text.split(TOKEN).map((t, i) => {
    if (!t) return null;
    let fill = '#d6dbe8';
    if (t.startsWith("'")) fill = '#ffcf7a';
    else if (t.startsWith('//')) fill = '#6c7893';
    else if (/^(const|let|function|async|await|return|new|while|if|for|true|=>)$/.test(t)) fill = '#c79bff';
    else if (/^\d+$/.test(t)) fill = '#7fe0b1';
    return <tspan key={i} fill={fill}>{t}</tspan>;
  });
}

/* ---------- things that pop in when they first appear ---------- */
function usePop() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => setOn(true));
    return () => cancelAnimationFrame(r);
  }, []);
  return on;
}

function RItem({ x, y, w, h, label, sub, color, gone, hot, kind }) {
  const on = usePop() && !gone;
  return (
    <g className="ax-t" style={{ transform: `translate(${x}px, ${y}px) scale(${on ? (hot ? 1.05 : 1) : 0.5})`, opacity: on ? 1 : 0 }}>
      <g style={{ filter: `drop-shadow(0 0 ${hot ? 12 : 3}px ${color}${hot ? 'bb' : '44'})` }}>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={kind === 'frame' ? 8 : 13} fill="#0f1324" stroke={color} strokeWidth="1.8" />
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={kind === 'frame' ? 8 : 13} fill={color} opacity={hot ? 0.22 : 0.1} />
      </g>
      <text y={sub ? -2 : 5} textAnchor="middle" fontSize={kind === 'frame' ? 13 : 12.5} fontWeight="700" fill="#f4f6fb" fontFamily="ui-monospace, Menlo, monospace">{label}</text>
      {sub && <text y="14" textAnchor="middle" fontSize="10.5" fill="#9aa4b8">{sub}</text>}
    </g>
  );
}

function LogLine({ y, text, n }) {
  const on = usePop();
  return (
    <g className="ax-t" style={{ transform: `translate(0px, ${y}px)`, opacity: on ? 1 : 0 }}>
      <rect x="24" y="-13" width="20" height="18" rx="5" fill="rgba(61,220,132,.16)" />
      <text x="34" y="0" textAnchor="middle" fontSize="11" fontWeight="800" fill={C.green}>{n}</text>
      <text x="54" y="0" fontSize="13" fontWeight="700" fill="#e9fff3" fontFamily="ui-monospace, Menlo, monospace">{text}</text>
    </g>
  );
}

/* ---------- build every renderable item of a frame ---------- */
function layout(frame) {
  const out = {};
  (frame.stack || []).forEach((o, i) => {
    out[o.id] = { ...o, x: STACK.cx, y: STACK.base - i * STACK.step, w: 150, h: 38, kind: 'frame', hot: i === frame.stack.length - 1 };
  });
  (frame.apis || []).forEach((o, i) => { out[o.id] = { ...o, x: LANE.first + i * LANE.gap, y: Y.apis, w: 104, h: 56 }; });
  (frame.micro || []).forEach((o, i) => { out[o.id] = { ...o, x: LANE.first + i * LANE.gap, y: Y.micro, w: 104, h: 56, hot: i === 0 && frame.hot === 'micro' }; });
  (frame.macro || []).forEach((o, i) => { out[o.id] = { ...o, x: LANE.first + i * LANE.gap, y: Y.macro, w: 104, h: 56, hot: i === 0 && frame.hot === 'macro' }; });
  return out;
}

/** break a sentence into lines of at most n characters */
const wrap = (text, n) => {
  const lines = [];
  let cur = '';
  text.split(' ').forEach((w) => {
    if ((cur + ' ' + w).trim().length > n) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
  });
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
};

const pickFrame = (step, p) => {
  let f = step.frames[0];
  for (const fr of step.frames) if ((fr.at || 0) <= p) f = fr;
  return f;
};

function RuntimeView({ scene, s, p }) {
  const n = scene.steps.length;
  const step = scene.steps[s];
  const frame = pickFrame(step, p);
  const idx = step.frames.indexOf(frame);
  const prev = idx > 0 ? step.frames[idx - 1] : (() => { const ps = scene.steps[(s - 1 + n) % n]; return ps.frames[ps.frames.length - 1]; })();

  const now = layout(frame);
  const before = layout(prev);
  const all = { ...Object.fromEntries(Object.entries(before).map(([k, v]) => [k, { ...v, gone: true }])), ...now };
  const items = Object.values(all).sort((a, b) => (a.id < b.id ? -1 : 1));

  const lines = step.code || scene.code;
  const hot = frame.hot;
  const [loopText, loopColor] = frame.loop || ['Waiting for work…', C.grey];
  const stackFull = (frame.stack || []).length;

  return (
    <g>
      {/* code */}
      <g>
        <rect x="16" y="16" width="284" height="284" rx="14" fill="#0b0e1b" stroke="rgba(255,255,255,.12)" />
        <text x="30" y="37" fontSize="11" fontWeight="800" letterSpacing="1.2" fill="#8f9ab0">YOUR CODE</text>
        <rect className="ax-t" x="20" y="0" width="276" height="22" rx="6" fill={C.cyan} fillOpacity=".22"
          style={{ transform: `translateY(${56 + (frame.line ?? 0) * 21.5 - 15}px)`, opacity: frame.line == null || frame.line < 0 ? 0 : 1 }} />
        {lines.map((l, i) => (
          <text key={i} x="30" y={56 + i * 21.5} fontSize="12" fontFamily="ui-monospace, Menlo, monospace" xmlSpace="preserve" style={{ whiteSpace: 'pre' }}>
            <Code text={l} />
          </text>
        ))}
      </g>

      {/* console */}
      <g>
        <rect x="16" y="314" width="284" height="230" rx="14" fill="#070a12" stroke="rgba(61,220,132,.35)" />
        <text x="30" y="336" fontSize="11" fontWeight="800" letterSpacing="1.2" fill={C.green}>CONSOLE · output order</text>
        {(frame.logs || []).map((t, i) => <LogLine key={`${i}-${t}`} y={362 + i * 21} text={t} n={i + 1} />)}
        {(frame.logs || []).length === 0 && <text x="30" y="364" fontSize="12.5" fill="#566079">(nothing printed yet)</text>}
      </g>

      {/* call stack */}
      <Zone x={STACK.x} y={16} w={STACK.w} h={528} color={C.cyan} label="CALL STACK" on={hot === 'stack'} />
      <text x={STACK.cx} y="58" textAnchor="middle" fontSize="10.5" fill="#6f7b92">last in, first out</text>
      <line x1={STACK.x + 14} x2={STACK.x + STACK.w - 14} y1="536" y2="536" stroke={C.cyan} strokeOpacity=".5" strokeWidth="2" />
      {stackFull === 0 && <Note x={STACK.cx} y="280" size={13} color="#6f7b92">empty ✓</Note>}

      {/* lanes */}
      <Zone x={LANE.x} y={16} w={LANE.w} h={120} color={C.orange} label="NODE APIs · libuv  (timers, files, network)" on={hot === 'apis'} />
      <Zone x={LANE.x} y={150} w={LANE.w} h={108} color={C.violet} label="MICROTASK QUEUE · the VIP lane" on={hot === 'micro'} />
      <Zone x={LANE.x} y={272} w={LANE.w} h={108} color={C.amber} label="MACROTASK QUEUE · timers, I/O, events" on={hot === 'macro'} />
      <Note x={LANE.x + 12} y={258 - 8} anchor="start" size={10.5} color="#6f7b92">◀ front of the line</Note>
      <Note x={LANE.x + 12} y={380 - 8} anchor="start" size={10.5} color="#6f7b92">◀ front of the line</Note>

      {/* event loop */}
      <g>
        <rect x={LANE.x} y="394" width={LANE.w} height="150" rx="18" fill={loopColor} fillOpacity=".07" stroke={loopColor} strokeOpacity=".5" strokeDasharray="6 6" style={{ transition: 'all .4s' }} />
        <text x={LANE.x + 14} y="414" fontSize="11.5" fontWeight="800" letterSpacing="1.2" fill={loopColor}>EVENT LOOP</text>
        <g transform={`translate(${LANE.x + 62}, 478)`}>
          <circle r="38" fill="none" stroke={loopColor} strokeOpacity=".25" strokeWidth="4" />
          <g className="nd-spin">
            <circle r="38" fill="none" stroke={loopColor} strokeWidth="4" strokeDasharray="60 180" strokeLinecap="round" />
            <path d="M38,0 l-7,-9 l14,0 z" fill={loopColor} />
          </g>
          <text y="7" textAnchor="middle" fontSize="22">🔄</text>
        </g>
        <text x={LANE.x + 124} y="462" fontSize="15" fontWeight="800" fill="#f4f6fb">{loopText}</text>
        {wrap(frame.loopSub || 'Each turn: is the stack empty? What is next in line?', 54).map((l, i) => (
          <text key={i} x={LANE.x + 124} y={485 + i * 17} fontSize="12" fill="#9aa4b8">{l}</text>
        ))}
      </g>

      {/* flying things */}
      {items.map((o) => <RItem key={o.id} {...o} />)}

      {(frame.pills || []).map(([x, y, text, color], i) => <Pill key={`${i}-${text}`} x={x} y={y} text={text} color={color} />)}
    </g>
  );
}

/** build a Player scene from a code listing and steps */
export function runtimeScene({ code, steps }) {
  const scene = { code, steps };
  scene.draw = ({ s, p }) => (scene.steps[s].view ? scene.steps[s].view({ s, p }) : <RuntimeView scene={scene} s={s} p={clamp(p)} />);
  return scene;
}
