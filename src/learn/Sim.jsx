import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { rich } from '../playbook/Playbook.jsx';

/* Data-driven step simulator.
   sim = { code, panels:[{id,label,kind}], steps:[{ l, say, set:{panelId:[items]} }] }
   or  { sims:[{label, ...sim}] } for tabs.
   `set` only needs the panels that change; the rest keep their previous contents.
   Items: "text" · "!text" = highlighted · "~text" = dimmed.  kind: stack | queue | list | log */

const TONES = { stack: '#4cc9f0', queue: '#f5c542', list: '#b57bff', log: '#3ddc84' };

function Chip({ text, tone }) {
  const hot = text.startsWith('!'); const dim = text.startsWith('~');
  const t = hot || dim ? text.slice(1) : text;
  return (
    <motion.div layout className={`lsim-chip ${hot ? 'hot' : ''} ${dim ? 'dim' : ''}`} style={{ '--tc': tone }}
      initial={{ opacity: 0, scale: 0.7, y: -12 }} animate={{ opacity: dim ? 0.5 : 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.6 }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }}>{t}</motion.div>
  );
}

function Panel({ def, items }) {
  const tone = TONES[def.kind] || TONES.list;
  const seen = {};
  const keyed = items.map((t) => { seen[t] = (seen[t] || 0) + 1; return { t, k: `${t}#${seen[t]}` }; });
  const shown = def.kind === 'stack' ? [...keyed].reverse() : keyed;
  return (
    <div className={`lsim-panel ${def.kind}`} style={{ '--tc': tone }}>
      <small>{def.label}</small>
      <div className="lsim-items">
        <AnimatePresence initial={false}>
          {shown.map((x) => <Chip key={x.k} text={x.t} tone={tone} />)}
        </AnimatePresence>
        {items.length === 0 && <span className="lsim-empty">empty</span>}
      </div>
    </div>
  );
}

function One({ sim }) {
  const [i0, setI] = useState(0);
  const [play, setPlay] = useState(false);
  const last = sim.steps.length - 1;
  const i = Math.min(i0, last);   // never read past the end (lesson or tab changed)
  const timer = useRef(null);

  useEffect(() => { setI(0); setPlay(false); }, [sim]);
  useEffect(() => {
    if (!play) return undefined;
    timer.current = setTimeout(() => { if (i >= last) setPlay(false); else setI(i + 1); }, 1500);
    return () => clearTimeout(timer.current);
  }, [play, i, last]);

  const state = useMemo(() => {
    const s = {}; sim.panels.forEach((p) => { s[p.id] = []; });
    for (let k = 0; k <= i; k++) Object.assign(s, sim.steps[k].set || {});
    return s;
  }, [sim, i]);

  const step = sim.steps[i];
  const lines = sim.code.split('\n');
  const active = [].concat(step.l ?? []);
  return (
    <div className="lsim">
      <div className="lsim-main">
        <div className="lsim-code" role="img" aria-label="Code being executed">
          {lines.map((ln, n) => (
            <div key={n} className={`lsim-line ${active.includes(n + 1) ? 'on' : ''}`}><i>{n + 1}</i><code>{ln || ' '}</code></div>
          ))}
        </div>
        <div className="lsim-panels">
          {sim.panels.map((p) => <Panel key={p.id} def={p} items={state[p.id]} />)}
        </div>
      </div>
      <AnimatePresence mode="wait">
        <motion.p key={i} className="lsim-say" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} aria-live="polite">
          <b>Step {i + 1}/{last + 1}</b> {rich(step.say)}
        </motion.p>
      </AnimatePresence>
      <div className="lsim-ctl">
        <button onClick={() => { setPlay(false); setI(0); }} disabled={i === 0} aria-label="Restart">⏮</button>
        <button onClick={() => { setPlay(false); setI(Math.max(0, i - 1)); }} disabled={i === 0}>◀ Back</button>
        <button className="go" onClick={() => { if (i >= last) setI(0); setPlay(!play); }}>{play ? '⏸ Pause' : i >= last ? '↺ Replay' : '▶ Play'}</button>
        <button onClick={() => { setPlay(false); setI(Math.min(last, i + 1)); }} disabled={i === last}>Next ▶</button>
        <div className="lsim-bar" aria-hidden><i style={{ width: `${(i / Math.max(1, last)) * 100}%` }} /></div>
      </div>
    </div>
  );
}

export default function Sim({ sim }) {
  const [tab, setTab] = useState(0);
  useEffect(() => setTab(0), [sim]);
  if (!sim.sims) return <One sim={sim} />;
  return (
    <div>
      <div className="lsim-tabs" role="tablist">
        {sim.sims.map((s, n) => <button key={s.label} role="tab" aria-selected={tab === n} className={tab === n ? 'on' : ''} onClick={() => setTab(n)}>{s.label}</button>)}
      </div>
      <One key={tab} sim={sim.sims[tab]} />
    </div>
  );
}
