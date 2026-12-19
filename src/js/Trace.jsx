import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

/*
 * A data-driven "step through the code" player.
 *
 *   scene = {
 *     code: 'line 1\nline 2',
 *     panels: [{ id: 'stack', title: 'Call stack', icon: '📚', kind: 'stack' | 'queue' | 'table' | 'log' }],
 *     steps: [{ line: 2, say: 'what is happening', set: { stack: [...] }, add: { log: [...] }, drop: { queue: 1 } }],
 *   }
 *
 * Panel items are strings or { t, sub, tone } (tone: ok | bad | warn | hot | key). Table items are [name, value, tone?].
 * State is replayed from step 0, so jumping around always shows a consistent picture.
 */

function replay(scene, index) {
  const state = {};
  scene.panels.forEach((p) => { state[p.id] = []; });
  scene.steps.slice(0, index + 1).forEach((s) => {
    Object.entries(s.set || {}).forEach(([id, v]) => { state[id] = v.slice(); });
    Object.entries(s.add || {}).forEach(([id, v]) => { state[id] = [...state[id], ...v]; });
    Object.entries(s.drop || {}).forEach(([id, n]) => {
      if (n === 'all') state[id] = [];
      else if (n < 0) state[id] = state[id].slice(0, n);
      else state[id] = state[id].slice(n);
    });
    Object.entries(s.edit || {}).forEach(([id, rows]) => {
      // table: replace the value of a row by name (or append when new)
      const next = state[id].slice();
      rows.forEach((r) => {
        const at = next.findIndex((x) => x[0] === r[0]);
        if (at >= 0) next[at] = r; else next.push(r);
      });
      state[id] = next;
    });
  });
  return state;
}

const norm = (it) => (typeof it === 'string' ? { t: it } : it);

function Panel({ p, items, reduce }) {
  return (
    <div className={`jt-panel ${p.kind}`}>
      <h5><span>{p.icon}</span>{p.title}</h5>
      <div className="jt-items">
        {items.length === 0 && <i className="jt-empty">empty</i>}
        <AnimatePresence initial={false} mode="popLayout">
          {items.map((raw, i) => {
            if (p.kind === 'table') {
              const [k, v, tone] = raw;
              return (
                <motion.div layout={!reduce} key={`${k}`} className={`jt-row ${tone || ''}`} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
                  <b>{k}</b><span key={String(v)}>{String(v)}</span>
                </motion.div>
              );
            }
            const it = norm(raw);
            const key = `${it.t}-${p.kind === 'log' ? i : ''}`;
            return (
              <motion.div layout={!reduce} key={key} className={`jt-item ${it.tone || ''}`}
                initial={{ opacity: 0, y: p.kind === 'stack' ? -16 : 10, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 420, damping: 30 }}>
                {it.t}{it.sub && <small>{it.sub}</small>}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function Trace({ scene, label, autoMs = 1900 }) {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = scene.steps.length - 1;
  const step = scene.steps[i];
  const state = useMemo(() => replay(scene, i), [scene, i]);
  const lines = useMemo(() => scene.code.split('\n'), [scene.code]);
  const hot = Array.isArray(step.line) ? step.line : [step.line];
  const codeRef = useRef(null);

  useEffect(() => {
    if (!playing) return undefined;
    if (i >= last) { setPlaying(false); return undefined; }
    const id = setTimeout(() => setI((n) => Math.min(last, n + 1)), autoMs);
    return () => clearTimeout(id);
  }, [playing, i, last, autoMs]);

  useEffect(() => {
    const el = codeRef.current?.querySelector('.jt-line.hot');
    const box = codeRef.current;
    if (el && box) box.scrollTo({ top: Math.max(0, el.offsetTop - box.clientHeight / 2 + 12), behavior: reduce ? 'auto' : 'smooth' });
  }, [i, reduce]);

  const panelCols = scene.panels.length > 3 ? 'many' : '';

  return (
    <div className="jt" aria-label={label}>
      <div className="jt-main">
        <div className="jt-code" ref={codeRef} role="img" aria-label="Code being traced">
          {lines.map((ln, k) => (
            <div key={k} className={`jt-line ${hot.includes(k + 1) ? 'hot' : ''}`}>
              <span className="jt-no">{k + 1}</span>
              <code>{ln || ' '}</code>
            </div>
          ))}
        </div>
        <div className={`jt-panels ${panelCols}`}>
          {scene.panels.map((p) => <Panel key={p.id} p={p} items={state[p.id]} reduce={reduce} />)}
        </div>
      </div>
      <motion.p key={i} className="jt-say" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} aria-live="polite">
        <span>{i + 1}/{scene.steps.length}</span>{step.say}
      </motion.p>
      <div className="jt-controls">
        <button className="pb-btn" onClick={() => { setPlaying(false); setI(0); }} disabled={i === 0}>⏮ Reset</button>
        <button className="pb-btn" onClick={() => { setPlaying(false); setI((n) => Math.max(0, n - 1)); }} disabled={i === 0}>◀ Back</button>
        <button className="pb-btn go" onClick={() => { if (i >= last) { setI(0); setPlaying(true); } else setPlaying((p) => !p); }}>{playing ? '⏸ Pause' : i >= last ? '↻ Replay' : '▶ Play'}</button>
        <button className="pb-btn" onClick={() => { setPlaying(false); setI((n) => Math.min(last, n + 1)); }} disabled={i >= last}>Step ▶</button>
        <div className="jt-dots">{scene.steps.map((_, k) => <button key={k} aria-label={`Step ${k + 1}`} className={k === i ? 'on' : k < i ? 'past' : ''} onClick={() => { setPlaying(false); setI(k); }} />)}</div>
      </div>
    </div>
  );
}
