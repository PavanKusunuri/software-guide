import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Sparkline from '../components/Sparkline.jsx';
import { Node, Particles } from '../components/kit.jsx';
import { Badge, Toggle, useStudy } from './ui.jsx';
import { clamp, defaults, fmt, link, missionMet, simulate } from './sim.js';

const HIST = 60;
const TICK = 700;
const HOLD = 5; // ticks a mission's goal must hold
const COLORS = { smooth: '#2ecc71', degraded: '#f5c542', down: '#ff3b4e' };

function Diagram({ sim, cfg, s, selected, onSelect, flash, focus }) {
  const { nodes, edges, parts } = sim;
  return (
    <svg viewBox="0 0 1000 480" className="diagram" role="img" aria-label="Architecture diagram; the numbers are repeated in the panels beside and below it">
      <defs>
        <pattern id="ck-dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1.1" fill="rgba(255,255,255,.07)" /></pattern>
      </defs>
      <rect width="1000" height="480" fill="url(#ck-dots)" />
      {edges.map((e) => {
        const path = link(nodes[e.from], nodes[e.to]);
        const id = `ck-${e.from}-${e.to}`;
        const [amount, drop = 0] = s.edges[`${e.from}-${e.to}`] ?? [0];
        return (
          <g key={id}>
            <path id={id} d={path.d} fill="none" stroke={e.color} strokeOpacity=".3" strokeWidth="2.2" strokeDasharray="4 7" className="flow-line" />
            <Particles edge={{ id, color: e.color }} count={amount > 0 ? Math.log10(amount + 1) * 2 : 0} drop={drop} speed={2.8} />
            {e.label && <text className="ck-edge-label" x={path.x + (e.dx ?? 0)} y={path.y + (e.dy ?? -8)} fontSize="12" fill={e.color} textAnchor="middle">{e.label}</text>}
          </g>
        );
      })}
      {Object.entries(nodes).map(([id, n]) => {
        const p = parts[id];
        const t = s.tiers[id];
        return (
          <Node key={id} id={id} n={n} icon={n.icon ?? p.icon} label={n.label ?? p.label} util={t ? t.u : null}
            count={p ? cfg[id] : null} off={p ? cfg[id] === 0 : false} detail={s.detail?.[id] ?? (t ? `${fmt(t.load)} / ${fmt(t.total)} ${p?.unit ?? ''}` : '')}
            selected={selected === id} active={focus === id} onSelect={onSelect} flash={flash?.id === id ? flash.t : null} />
        );
      })}
    </svg>
  );
}

function Controls({ sim, cfg, set, onEvent, event, onChaos, onReset }) {
  const lo = Math.log10(sim.load.min);
  const hi = Math.log10(sim.load.max);
  const toPos = (v) => ((Math.log10(v) - lo) / (hi - lo)) * 100;
  const fromPos = (p) => {
    const raw = 10 ** (lo + (p / 100) * (hi - lo));
    const mag = 10 ** (Math.floor(Math.log10(raw)) - 1);
    return clamp(Math.round(raw / mag) * mag, sim.load.min, sim.load.max);
  };
  return (
    <div className="panel controls">
      <h3>🎛️ Control room</h3>
      <div className="ctl viewers">
        <div className="ctl-head">
          <span className="ctl-label"><span className="ctl-icon">{sim.load.icon}</span>{sim.load.label}</span>
          <b className="big">{fmt(cfg.load)}</b>
        </div>
        <input type="range" min="0" max="100" step="0.5" value={toPos(cfg.load)} aria-label={sim.load.label} aria-valuetext={fmt(cfg.load)} onChange={(e) => set('load', fromPos(+e.target.value))} />
        <div className="chips">
          {sim.load.chips.map((v) => <button key={v} className={`chip ${cfg.load === v ? 'on' : ''}`} onClick={() => set('load', v)}>{fmt(v)}</button>)}
        </div>
      </div>
      {(sim.knobs ?? []).map((k) => (
        <div key={k.key} className="ctl compact">
          <div className="ctl-head"><span className="ctl-label"><span className="ctl-icon">{k.icon}</span>{k.label}</span><b className="knob-val">{fmt(cfg[k.key])}</b></div>
          <input type="range" min={k.min} max={k.max} step={k.step} value={cfg[k.key]} aria-label={k.label} onChange={(e) => set(k.key, +e.target.value)} />
          <div className="ctl-hint">{k.hint}</div>
        </div>
      ))}
      <div className="ctl-section">Servers</div>
      {Object.entries(sim.parts).filter(([, p]) => !p.fixed).map(([k, p]) => (
        <div key={k} className="ctl compact">
          <div className="ctl-head">
            <span className="ctl-label"><span className="ctl-icon">{p.icon}</span>{p.label}</span>
            <div className="stepper">
              <button disabled={cfg[k] <= p.min} onClick={() => set(k, cfg[k] - 1)} aria-label={`Remove one: ${p.label}`}>−</button>
              <b>{cfg[k]}</b>
              <button disabled={cfg[k] >= p.max} onClick={() => set(k, cfg[k] + 1)} aria-label={`Add one: ${p.label}`}>+</button>
            </div>
          </div>
          <input type="range" min={p.min} max={p.max} value={cfg[k]} aria-label={p.label} onChange={(e) => set(k, +e.target.value)} />
          <div className="ctl-hint">{fmt(p.cap)} {p.unit} each · ${p.cost}/hr</div>
        </div>
      ))}
      <div className="ctl-section">Design switches</div>
      {sim.toggles.map((t) => (
        <div key={t.key} className="ck-switch">
          <Toggle checked={cfg[t.key]} onChange={(v) => set(t.key, v)}><b>{t.label}</b></Toggle>
          <div className="ctl-hint">{t.hint}</div>
        </div>
      ))}
      <div className="ctl-section">Make something happen</div>
      <div className="ck-events">
        {sim.events.map((e) => (
          <button key={e.key} className={`btn small ${event?.key === e.key ? 'on' : ''}`} disabled={!!event} onClick={() => onEvent(e)}>{e.icon} {e.label}</button>
        ))}
      </div>
      <div className="btn-row">
        <button className="btn danger" onClick={onChaos}>💥 Kill servers</button>
        <button className="btn ghost" onClick={onReset}>↺ Reset</button>
      </div>
    </div>
  );
}

function Metrics({ sim, s, history, set, event }) {
  const [text, icon] = sim.status[s.status];
  const b = s.bottleneck;
  return (
    <div className="panel metrics">
      <div className="status" style={{ '--c': COLORS[s.status] }}>
        <span className="status-dot">{icon}</span>
        <div aria-live="polite"><div className="status-title">{text}</div><div className="status-sub">{event ? `${event.icon} ${event.label} in progress` : sim.statusSub}</div></div>
      </div>
      <div className="stats">
        {s.stats.map((x) => (
          <div className="stat" key={x.label}><span className="stat-label">{x.label}</span><span className="stat-value" style={{ color: x.color }}>{x.value}</span>{x.sub && <span className="stat-sub">{x.sub}</span>}</div>
        ))}
        <div className="stat"><span className="stat-label">Cost</span><span className="stat-value">${fmt(s.cost)}/hr</span><span className="stat-sub">teaching prices</span></div>
      </div>
      <div className="sparks">
        <div><span>Response time</span><Sparkline data={history.latency} max={(sim.latencyLimit ?? 400) * 1.5} color="#4cc9f0" /></div>
        <div><span>Failures</span><Sparkline data={history.fail} max={100} color="#ff3b4e" /></div>
      </div>
      {b ? (
        <div className="hint warn">
          <strong>🚧 Bottleneck: {b.label}</strong>
          <p>{b.text}</p>
          <span className="ck-fixes">
            {b.lever && <button className="btn small ck-lever" onClick={() => set(b.lever.key, true)}>Smarter: turn on “{b.lever.label}”</button>}
            {b.fix && <button className="btn small" onClick={() => set(b.fix.key, b.fix.value)}>{sim.parts[b.fix.key].more ?? 'Add servers'} → {b.fix.value}</button>}
          </span>
        </div>
      ) : s.status !== 'smooth' ? (
        <div className="hint warn"><strong>⚠️ Not healthy yet</strong><p>{s.note ?? 'No tier is full, but users still feel it. Check the design switches.'}</p></div>
      ) : (
        <div className="hint good"><strong>✅ Everything is healthy</strong><p>{s.note ?? 'Raise the load, trigger an event, or kill some servers.'}</p></div>
      )}
    </div>
  );
}

function Trace({ traces, active, setActive, step, setStep }) {
  const [auto, setAuto] = useState(false);
  const t = active == null ? null : traces[active];
  useEffect(() => {
    if (!auto || !t) return undefined;
    const id = setTimeout(() => (step < t.steps.length - 1 ? setStep(step + 1) : setAuto(false)), 4500);
    return () => clearTimeout(id);
  }, [auto, step, t, setStep]);
  const s = t?.steps[step];
  const go = (n) => { setAuto(false); setStep(n); };
  return (
    <div className="panel trace">
      <div className="trace-head"><h3>🔍 Follow one request</h3><span className="trace-sub">Pick a journey and the diagram lights up step by step.</span></div>
      <div className="trace-tabs">
        {traces.map((v, i) => (
          <button key={v.label} className={`chip wide ${active === i ? 'on' : ''}`} onClick={() => { setActive(active === i ? null : i); setStep(0); setAuto(active !== i); }}>{v.label}</button>
        ))}
      </div>
      {t && (
        <>
          <div className="trace-step">
            <div className="trace-num">{step + 1}<small>/{t.steps.length}</small></div>
            <div className="trace-body"><div className="trace-title"><b>{s.title}</b> <Badge level={s.level} /></div><p>{s.text}</p></div>
          </div>
          <div className="trace-nav">
            <button className="btn small" disabled={step === 0} onClick={() => go(step - 1)}>← Back</button>
            <button className="btn small" onClick={() => setAuto((a) => !a)}>{auto ? '⏸ Pause' : '▶ Auto-play'}</button>
            <button className="btn small" disabled={step === t.steps.length - 1} onClick={() => go(step + 1)}>Next →</button>
          </div>
        </>
      )}
    </div>
  );
}

export default function Playground() {
  const study = useStudy();
  const { sim } = study;
  const [cfg, setCfg] = useState(() => defaults(sim));
  const [jit, setJit] = useState(1);
  const [event, setEvent] = useState(null);
  const [selected, setSelected] = useState(sim.first);
  const [flash, setFlash] = useState(null);
  const [toast, setToast] = useState(null);
  const [mission, setMission] = useState(null);
  const [done, setDone] = useState([]);
  const [won, setWon] = useState(null);
  const [history, setHistory] = useState({ latency: [], fail: [] });
  const [trace, setTrace] = useState(null);
  const [step, setStep] = useState(0);

  const s = useMemo(() => simulate(sim, cfg, event?.key, jit), [sim, cfg, event, jit]);
  const live = useRef({});
  live.current = { ...live.current, s, cfg, event, mission };
  const set = useCallback((k, v) => setCfg((c) => ({ ...c, [k]: v })), []);

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    let streak = 0;
    let clean = true; // stayed smooth for the whole of the current event
    const finish = (m) => { streak = 0; setDone((d) => [...new Set([...d, m.id])]); setWon(m); setMission(null); };
    const id = setInterval(() => {
      const t = Date.now();
      setJit(1 + 0.025 * Math.sin(t / 1700) + 0.015 * Math.sin(t / 430));
      const { s: now, cfg: c, event: ev, mission: m } = live.current;
      setHistory((h) => ({ latency: [...h.latency.slice(1 - HIST), now.latency], fail: [...h.fail.slice(1 - HIST), (1 - now.ok) * 100] }));
      const met = m && missionMet(m, c, now);
      if (ev) {
        clean = clean && !!met;
        if (t >= ev.until) {
          setEvent(null);
          if (m?.event === ev.key && clean) finish(m);
          clean = true;
        }
      } else {
        clean = true;
        streak = met && !m.event ? streak + 1 : 0;
        if (streak >= HOLD) finish(m);
      }
    }, TICK);
    return () => clearInterval(id);
  }, []);

  const fire = (e) => { setEvent({ ...e, until: Date.now() + 14000 }); setToast(`${e.icon} ${e.text}`); };
  const chaos = () => {
    const pool = Object.entries(sim.parts).filter(([k, p]) => cfg[k] > Math.max(1, p.min));
    if (!pool.length) { setToast('💥 Nothing to kill: every tier is down to its last server. Each one is a single point of failure.'); return; }
    const [k, p] = pool[Math.floor(Math.random() * pool.length)];
    const lost = Math.max(1, Math.round(cfg[k] / 4));
    const left = Math.max(p.min, cfg[k] - lost);
    set(k, left);
    setFlash({ id: k, t: Date.now() });
    setToast(`💥 ${p.label}: ${cfg[k]} → ${left}. Is there enough headroom left?`);
  };
  const start = (m) => {
    setCfg((c) => ({ ...c, load: m.load, ...m.set }));
    setMission(m);
    document.getElementById('ck-stage')?.scrollIntoView({ behavior: 'smooth' });
  };

  const sel = study.parts[selected];
  const focus = trace == null ? null : study.traces[trace].steps[step].node;

  return (
    <section id="ck-play" className="section playground">
      <div className="section-head">
        <span className="eyebrow">🎮 Playground</span>
        <h2>{sim.title}</h2>
        <p>{sim.lead} <span className="dot g" /> traffic flowing · <span className="dot r" /> dropped.</p>
      </div>
      <div className="missions">
        {sim.missions.map((m) => {
          const state = mission?.id === m.id ? 'active' : done.includes(m.id) ? 'done' : '';
          return (
            <button key={m.id} className={`mission ${state}`} onClick={() => start(m)}>
              <span className="m-check">{state === 'done' ? '✓' : state === 'active' ? '●' : '○'}</span>
              <span><b>{m.title}</b><small>{m.text}</small></span>
            </button>
          );
        })}
      </div>
      <div className="stage" id="ck-stage">
        <div className="ck-main">
          <div className="panel diagram-wrap">
            <Diagram sim={sim} cfg={cfg} s={s} selected={selected} onSelect={setSelected} flash={flash} focus={focus} />
            <div className="selected-card">
              <span className="def-icon">{sel.icon}</span>
              <div>
                <b>{sel.title}</b> <em>· {sel.real}</em>
                <p>{sel.what}</p>
                <button className="ck-again" onClick={() => document.getElementById(`ck-def-${selected}`)?.scrollIntoView({ behavior: 'smooth' })}>Full definition ↓</button>
              </div>
            </div>
          </div>
          <Metrics sim={sim} s={s} history={history} set={set} event={event} />
        </div>
        <div className="side"><Controls sim={sim} cfg={cfg} set={set} event={event} onEvent={fire} onChaos={chaos} onReset={() => { setCfg(defaults(sim)); setMission(null); setEvent(null); }} /></div>
      </div>
      <Trace traces={study.traces} active={trace} setActive={setTrace} step={step} setStep={setStep} />

      <AnimatePresence>
        {toast && <motion.div key={toast} role="status" className="toast" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}>{toast}</motion.div>}
        {won && (
          <motion.div className="celebrate" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setWon(null)}>
            <motion.div className="celebrate-card" role="dialog" aria-label="Mission complete" initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring' }}>
              <div className="trophy">🏆</div>
              <h3>Mission complete: {won.title}</h3>
              <p>{won.win}</p>
              <button className="btn primary" autoFocus>Keep playing</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
