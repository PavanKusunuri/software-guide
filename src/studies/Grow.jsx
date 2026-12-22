import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ArchMap from './ArchMap.jsx';

// the right answer is written first in the data; rotate so it moves around on screen
const TURN = [1, 2, 0, 2, 1, 0];

export default function Grow({ study }) {
  const { stages, start } = study.grow;
  const [step, setStep] = useState(0);
  const [tried, setTried] = useState([]); // option indexes picked at this stage
  const [firstTry, setFirstTry] = useState(0);

  const done = step >= stages.length;
  const stage = stages[Math.min(step, stages.length - 1)];
  const solved = !done && tried.some((i) => stage.options[i].right);
  const built = stages.slice(0, step + (solved ? 1 : 0)).flatMap((s) => s.add || []);
  const visible = new Set([...start, ...built]);
  const fresh = new Set(solved ? stage.add : []);
  const sick = !done && !solved;

  const state = {};
  for (const id of visible) state[id] = { tone: 'ok', isNew: fresh.has(id) };
  // the trouble may be in a part that does not exist yet; then flag its caller
  if (sick) state[visible.has(stage.hot) ? stage.hot : 'api'] = { tone: 'hot', sub: 'in trouble' };

  const pick = (i) => {
    if (solved || tried.includes(i)) return;
    if (stage.options[i].right && tried.length === 0) setFirstTry((n) => n + 1);
    setTried([...tried, i]);
  };
  const next = () => { setStep(step + 1); setTried([]); };
  const restart = () => { setStep(0); setTried([]); setFirstTry(0); };

  const order = stage.options.map((_, k) => (k + TURN[step % TURN.length]) % stage.options.length);

  return (
    <section className="section" id="cs-grow">
      <div className="section-head">
        <span className="eyebrow">Chapter 1 · Grow the system</span>
        <h2>What would you add next?</h2>
        <p>Traffic rises, something breaks, you choose. Wrong answers explain why, which is where the learning is.</p>
      </div>

      <div className="cs-progress" aria-label={`Stage ${Math.min(step + 1, stages.length)} of ${stages.length}`}>
        {stages.map((s, i) => <span key={s.title} className={i < step || (i === step && solved) ? 'done' : i === step ? 'now' : ''} />)}
      </div>

      <div className="cs-grow">
        <div className="panel cs-mapwrap">
          <ArchMap study={study} visible={visible} state={state} flow={() => ({ count: 2 + step, bad: sick ? 0.5 : 0 })} label={`${study.name} architecture`} />
        </div>

        <div className="panel cs-incident">
          <AnimatePresence mode="wait">
            {done ? (
              <motion.div key="win" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="cs-win">
                <span className="trophy">🏆</span>
                <h3>System survived the big day</h3>
                <p>{firstTry} of {stages.length} problems solved on the first try.</p>
                <button className="btn primary" onClick={restart}>↺ Play again</button>
              </motion.div>
            ) : (
              <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }}>
                <span className={`cs-pill ${solved ? 'good' : 'bad'}`}>{solved ? '✓ fixed' : '🚨 incident'} · {stage.traffic}</span>
                <h3>{stage.title}</h3>
                <p className="cs-symptom">{stage.symptom}</p>
                <div className="cs-options">
                  {order.map((i) => {
                    const o = stage.options[i];
                    const seen = tried.includes(i);
                    return (
                      <motion.button key={o.name} className={`cs-option ${seen ? (o.right ? 'right' : 'wrong') : ''}`} onClick={() => pick(i)}
                        animate={seen && !o.right ? { x: [0, -8, 8, -4, 0] } : {}} aria-pressed={seen}>
                        <b>{seen ? (o.right ? '✅ ' : '❌ ') : ''}{o.name}</b>
                        {seen && <span>{o.why}</span>}
                      </motion.button>
                    );
                  })}
                </div>
                {solved && <button className="btn primary" onClick={next}>{step + 1 < stages.length ? 'More traffic →' : 'Finish 🏁'}</button>}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
