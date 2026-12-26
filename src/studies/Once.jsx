import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const ICON = { ok: '', warn: '⚠️ ', bad: '💥 ', guard: '🛡️ ' };
const COLOR = { ok: '#4cc9f0', warn: '#f5c542', bad: '#ff3b4e', guard: '#3ddc84' };

export default function Once({ study }) {
  const { actors, scenarios, guards, counters, lesson, run, preset } = study.once;
  const off = useMemo(() => Object.fromEntries(guards.map(([id]) => [id, false])), [guards]);
  const [scenario, setScenario] = useState(scenarios[0][0]);
  const [on, setOn] = useState({ ...off, ...preset?.[scenarios[0][0]] });
  const [shown, setShown] = useState(0);
  const [playing, setPlaying] = useState(false);

  const result = useMemo(() => run(scenario, on), [run, scenario, on]);
  const total = result.steps.length;
  const finished = shown >= total;
  const now = shown ? result.steps[shown - 1].state : null;
  const lane = Object.fromEntries(actors.map(([id], i) => [id, ((i + 0.5) / actors.length) * 100]));
  const safeWith = (s) => run(s, on).ok;

  useEffect(() => {
    if (!playing) return undefined;
    if (finished) { setPlaying(false); return undefined; }
    const t = setTimeout(() => setShown((n) => n + 1), shown ? 1100 : 150);
    return () => clearTimeout(t);
  }, [playing, shown, finished]);

  const replay = () => { setShown(0); setPlaying(true); };
  const chooseScenario = (s) => { setScenario(s); setOn((v) => ({ ...v, ...preset?.[s] })); setShown(0); setPlaying(true); };
  const flip = (id) => { setOn((v) => ({ ...v, [id]: !v[id] })); setShown(0); setPlaying(true); };

  return (
    <section className="section" id="cs-once">
      <div className="section-head">
        <span className="eyebrow">Chapter 2 · Exactly once</span>
        <h2>Break it, then protect it</h2>
        <p>Pick a failure, watch the messages fly, then switch protections on until every scenario turns green.</p>
      </div>

      <div className="cs-scenarios">
        {scenarios.map(([id, name]) => (
          <button key={id} className={`cs-scn ${scenario === id ? 'on' : ''} ${safeWith(id) ? 'safe' : 'unsafe'}`} onClick={() => chooseScenario(id)}>
            {safeWith(id) ? '🟢' : '🔴'} {name}
          </button>
        ))}
      </div>

      <div className="cs-once">
        <div className="panel cs-guards">
          <h3>Protections</h3>
          {guards.map(([id, name, hint]) => (
            <label key={id} className="cs-guard">
              <span className="toggle"><input type="checkbox" checked={on[id]} onChange={() => flip(id)} /><span className="track"><span className="thumb" /></span></span>
              <span><b>{name}</b><small>{hint}</small></span>
            </label>
          ))}
          <p className="cs-score">{scenarios.filter(([s]) => safeWith(s)).length} / {scenarios.length} failures survived</p>
        </div>

        <div className="panel cs-seq">
          <div className="cs-lanes" style={{ '--n': actors.length }}>
            {actors.map(([id, name]) => <b key={id}>{name}</b>)}
          </div>
          <div className="cs-rows">
            {actors.map(([id]) => <i key={id} className="cs-life" style={{ left: `${lane[id]}%` }} />)}
            <AnimatePresence initial={false}>
              {result.steps.slice(0, shown).map((s, i) => {
                const a = lane[s.from];
                const b = lane[s.to];
                const color = COLOR[s.kind];
                return (
                  <motion.div key={`${scenario}-${i}-${s.text}`} className="cs-row" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    <div className="cs-arrow">
                      {a === b ? (
                        <motion.span className="cs-self" style={{ left: `${a}%`, background: color, boxShadow: `0 0 14px ${color}` }} initial={{ scale: 0 }} animate={{ scale: [0, 1.8, 1] }} />
                      ) : (
                        <>
                          <motion.span className="cs-line" style={{ background: color }} initial={{ left: `${a}%`, width: 0 }} animate={{ left: `${Math.min(a, b)}%`, width: `${Math.abs(b - a)}%` }} transition={{ duration: 0.55 }} />
                          <motion.span className="cs-dot" style={{ background: color, boxShadow: `0 0 12px ${color}` }} initial={{ left: `${a}%` }} animate={{ left: `${b}%` }} transition={{ duration: 0.55 }} />
                        </>
                      )}
                    </div>
                    <p className={s.kind}>{ICON[s.kind]}{s.text}</p>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {!shown && <p className="cs-idle">Press play to send the first message.</p>}
          </div>

          <div className="btn-row">
            <button className="btn primary" onClick={replay}>{shown ? '↺ Replay' : '▶ Play'}</button>
            <button className="btn" onClick={() => { setPlaying(false); setShown((n) => Math.min(total, n + 1)); }} disabled={finished}>Step →</button>
          </div>

          <div className="cs-counters">
            {counters.map(([key, name]) => (
              <div key={key}>
                <motion.b key={now?.[key]} initial={{ scale: 1.7 }} animate={{ scale: 1 }}>{now ? now[key] : '–'}</motion.b>
                <small>{name}</small>
              </div>
            ))}
          </div>
          {finished && (
            <motion.div className={`cs-verdict ${result.ok ? 'good' : 'bad'}`} initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} role="status">
              {result.ok ? '✅ Exactly once. This failure is harmless now.' : '❌ Customers are hurt. Which protection is missing?'}
            </motion.div>
          )}
        </div>
      </div>
      <p className="cs-lesson">💡 {lesson}</p>
    </section>
  );
}
