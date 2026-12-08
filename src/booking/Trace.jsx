import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TRACES, EVIDENCE } from './data.js';

export function Badge({ level }) {
  const e = EVIDENCE[level];
  return <span className={`badge ${level}`} title={e.hint}>{e.icon} {e.label}</span>;
}

export default function Trace({ active, setActive, step, setStep }) {
  const [auto, setAuto] = useState(false);
  const t = active ? TRACES[active] : null;
  const s = t?.steps[step];

  useEffect(() => {
    if (!auto || !t) return;
    const id = setTimeout(() => {
      if (step < t.steps.length - 1) setStep(step + 1);
      else setAuto(false);
    }, 4200);
    return () => clearTimeout(id);
  }, [auto, step, t, setStep]);

  const pick = (k) => {
    if (active === k) { setActive(null); setAuto(false); return; }
    setActive(k); setStep(0); setAuto(true);
  };

  return (
    <div className="panel trace">
      <div className="trace-head">
        <h3>🔍 Follow a booking</h3>
        <span className="trace-sub">Pick a journey and the diagram above lights up step by step.</span>
      </div>
      <div className="trace-tabs">
        {Object.entries(TRACES).map(([k, v]) => (
          <button key={k} className={`chip wide ${active === k ? 'on' : ''}`} onClick={() => pick(k)}>{v.label}</button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        {t ? (
          <motion.div key={`${active}-${step}`} className="trace-step" initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }}>
            <div className="trace-num">{step + 1}<small>/{t.steps.length}</small></div>
            <div className="trace-body">
              <div className="trace-title"><b>{s.title}</b> <Badge level={s.level} /></div>
              <p>{s.text}</p>
            </div>
          </motion.div>
        ) : (
          <motion.p key="idle" className="trace-idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            Live traffic is shown until you choose a journey. Every step is tagged with how well-sourced it is.
          </motion.p>
        )}
      </AnimatePresence>
      {t && (
        <div className="trace-nav">
          <button className="btn small" disabled={step === 0} onClick={() => { setAuto(false); setStep(step - 1); }}>← Back</button>
          <button className="btn small" onClick={() => setAuto((a) => !a)}>{auto ? '⏸ Pause' : '▶ Auto-play'}</button>
          <button className="btn small" disabled={step === t.steps.length - 1} onClick={() => { setAuto(false); setStep(step + 1); }}>Next →</button>
          <button className="btn small ghost" onClick={() => { setActive(null); setAuto(false); }}>✕ Exit</button>
        </div>
      )}
    </div>
  );
}
