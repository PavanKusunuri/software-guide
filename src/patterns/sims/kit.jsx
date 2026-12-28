/* Building blocks shared by the live simulations. */
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

/**
 * Drives a simulation: flying tokens, pauses, a log, and one run at a time.
 * `fly` and `wait` return promises, so a scenario reads top to bottom:
 *   await fx.fly('app', 'db', { label: 'SELECT' });
 * After unmount or reset() they never resolve, which abandons the running scenario.
 */
export function useFx() {
  const reduced = useReducedMotion();
  const still = useRef(reduced);
  still.current = reduced;
  const [flights, setFlights] = useState([]);
  const [log, setLog] = useState([]);
  const [busy, setBusy] = useState(false);
  const gen = useRef(0); // bumped by reset and unmount, so older scenarios stop
  const ids = useRef(0);

  useEffect(() => () => { gen.current += 1; }, []);

  const api = useMemo(() => {
    const after = (ms, then) => new Promise((resolve) => {
      const g = gen.current;
      setTimeout(() => { if (g === gen.current) { then?.(); resolve(); } }, ms);
    });
    return {
      wait: (ms) => after(still.current ? Math.min(ms, 150) : ms),
      fly: (from, to, { icon = '', label = '', tone = 'info', dur = 650 } = {}) => {
        const id = ++ids.current;
        const ms = still.current ? 260 : dur;
        setFlights((f) => [...f, { id, from, to, icon, label, tone, ms, still: still.current }]);
        return after(ms, () => setFlights((f) => f.filter((x) => x.id !== id)));
      },
      say: (text, tone = '') => { const id = ++ids.current; setLog((l) => [{ id, text, tone }, ...l].slice(0, 30)); },
      run: async (scenario) => {
        const g = gen.current;
        setBusy(true);
        await scenario();
        if (g === gen.current) setBusy(false);
      },
      reset: () => { gen.current += 1; setFlights([]); setLog([]); setBusy(false); },
    };
  }, []);
  return { ...api, flights, log, busy };
}

/* Long names break at camelCase, and shrink if one word is still wider than its box. */
const words = (t) => String(t).split(/(?<=[a-z])(?=[A-Z])/);
const longest = (t) => Math.max(...words(t).flatMap((w) => w.split(/[\s-]/)).map((w) => w.length));

/**
 * A stage with boxes placed in percent, lines between them and flying tokens.
 * nodes: { id: { x, y, icon, label, sub, s, badge } }, links: [[from, to, tone?]]
 */
export function Board({ nodes, links = [], flights = [], h = 280, onNode, disabled, children, label = 'Simulation' }) {
  return (
    <div className="px-board" style={{ height: h }} role="group" aria-label={label}>
      <svg className="px-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {links.map(([a, b, tone = '']) => nodes[a] && nodes[b] && (
          <line key={`${a}-${b}`} className={tone} x1={nodes[a].x} y1={nodes[a].y} x2={nodes[b].x} y2={nodes[b].y} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <AnimatePresence>
        {Object.entries(nodes).map(([id, n]) => {
          const click = onNode && !n.fixed;
          const Tag = click ? motion.button : motion.div;
          return (
            <Tag key={id} className={`px-node ${n.s || ''} ${click ? 'click' : ''}`} type={click ? 'button' : undefined}
              onClick={click ? () => onNode(id) : undefined} disabled={click ? disabled || n.off : undefined}
              initial={{ opacity: 0, scale: 0.6, left: `${n.x}%`, top: `${n.y}%`, x: '-50%', y: '-50%' }}
              animate={{ opacity: n.s === 'dim' ? 0.4 : 1, scale: n.s === 'hot' ? 1.06 : 1, left: `${n.x}%`, top: `${n.y}%`, x: '-50%', y: '-50%' }}
              exit={{ opacity: 0, scale: 0.6 }} transition={{ type: 'spring', stiffness: 240, damping: 22 }}>
              <span className="px-icon">{n.icon}</span>
              <b style={{ '--n': longest(n.label) }}>{words(n.label).map((w, i) => <Fragment key={i}>{i > 0 && <wbr />}{w}</Fragment>)}</b>
              {n.sub != null && n.sub !== '' && <small>{n.sub}</small>}
              {n.badge != null && <em>{n.badge}</em>}
            </Tag>
          );
        })}
      </AnimatePresence>
      {children}
      {flights.map((f) => nodes[f.from] && nodes[f.to] && (
        <motion.span key={f.id} className={`px-fly ${f.tone} ${f.label ? '' : 'bare'}`}
          initial={{ left: `${nodes[f.still ? f.to : f.from].x}%`, top: `${nodes[f.still ? f.to : f.from].y}%`, scale: 0.5, opacity: 0 }}
          animate={{ left: `${nodes[f.to].x}%`, top: `${nodes[f.to].y}%`, scale: 1, opacity: 1 }}
          transition={{ duration: f.ms / 1000, ease: 'easeInOut', opacity: { duration: 0.12 }, scale: { duration: 0.18 } }}>
          {f.icon}{f.icon && f.label ? ' ' : ''}{f.label}
        </motion.span>
      ))}
    </div>
  );
}

/** The call being made right now, as code. */
export const Line = ({ children, tone = '' }) => <code className={`px-line ${tone}`} aria-live="polite">{children}</code>;

/** Something pops in when its key changes. */
export const Pop = ({ k, children, className = '' }) => (
  <motion.div key={k} className={className} initial={{ opacity: 0, scale: 0.85, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 20 }}>{children}</motion.div>
);

/** Before / after switch used by most simulations. */
export function PatternSwitch({ on, onChange, name, off = 'Without it' }) {
  return (
    <div className="px-switch" role="group" aria-label="With or without the pattern">
      <button className={`no ${on ? '' : 'on'}`} aria-pressed={!on} onClick={() => onChange(false)}>{off}</button>
      <button className={`yes ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => onChange(true)}>With {name}</button>
    </div>
  );
}

export const usd = (n) => `$${n.toFixed(2)}`;
