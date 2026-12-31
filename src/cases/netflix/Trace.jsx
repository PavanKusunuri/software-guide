import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '../../casekit/ui.jsx';
import study from './study.js';
import { TRACES } from './trace.js';

export default function Trace({ active, setActive, step, setStep }) {
  const [auto, setAuto] = useState(false);
  const t = active ? TRACES[active] : null;
  const s = t?.steps[step];

  useEffect(() => {
    if (!auto || !t) return undefined;
    const id = setTimeout(() => {
      if (step < t.steps.length - 1) setStep(step + 1);
      else setAuto(false);
    }, 4200);
    return () => clearTimeout(id);
  }, [auto, step, t, setStep]);

  const close = () => { setActive(null); setAuto(false); };
  const pick = (k) => {
    if (active === k) return close();
    setActive(k);
    setStep(0);
    return setAuto(true);
  };

  return (
    <div className="panel trace">
      <div className="trace-head">
        <h3>🔍 Follow a request</h3>
        <span className="trace-sub">Pick a journey and the diagram above lights up step by step.</span>
      </div>
      <div className="trace-tabs">
        {Object.entries(TRACES).map(([k, v]) => (
          <button key={k} className={`chip wide ${active === k ? 'on' : ''}`} aria-pressed={active === k} onClick={() => pick(k)}>{v.label}</button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        {t ? (
          <motion.div key={`${active}-${step}`} className="trace-step" initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }}>
            <div className="trace-num">{step + 1}<small>/{t.steps.length}</small></div>
            <div className="trace-body">
              <div className="trace-title"><b>{s.title}</b> <Badge level={s.level} /></div>
              <p>{s.text}</p>
              {s.src && (
                <div className="srcs">
                  {s.src.map((k) => <a key={k} href={study.src[k].url} target="_blank" rel="noreferrer noopener">↗ {study.src[k].label}</a>)}
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.p key="idle" className="trace-idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            Live traffic is shown until you choose a journey. A journey shows the full path, even through parts your current design has switched off.
          </motion.p>
        )}
      </AnimatePresence>
      {t && (
        <div className="trace-nav">
          <button className="btn small" disabled={step === 0} onClick={() => { setAuto(false); setStep(step - 1); }}>← Back</button>
          <button className="btn small" onClick={() => setAuto((a) => !a)}>{auto ? '⏸ Pause' : '▶ Auto-play'}</button>
          <button className="btn small" disabled={step === t.steps.length - 1} onClick={() => { setAuto(false); setStep(step + 1); }}>Next →</button>
          <button className="btn small ghost" onClick={close}>✕ Exit</button>
        </div>
      )}
    </div>
  );
}
