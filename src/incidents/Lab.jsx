import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CATEGORIES, EVIDENCE, GRADES, INCIDENTS } from './data.js';
import './incidents.css';
import { PageTitle } from '../components/Heading.jsx';

const BASE = 50; // an outage is already under way when the scenario opens
const KEY = 'scalelab-incident-grades';
const RANK = { S: 4, A: 3, B: 2, C: 1 };

const loadBest = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
};
const saveBest = (b) => {
  try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* storage unavailable */ }
};
const gradeFor = (ratio) => GRADES.find(([min]) => ratio >= min);
const clamp = (n) => Math.max(0, Math.min(100, n));
const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function Badge({ ev }) {
  const e = EVIDENCE[ev];
  return <span className={`inc-badge ${ev}`} title={e.hint}>{e.icon} {e.label}</span>;
}

function Gauge({ label, value, unit, tone }) {
  return (
    <div className="inc-gauge">
      <div className="inc-gauge-top"><span>{label}</span><b>{value}{unit}</b></div>
      <div className="inc-bar"><motion.i className={tone} animate={{ width: `${Math.min(100, value)}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} /></div>
    </div>
  );
}

function Player({ incident, onExit, onFinish }) {
  const [idx, setIdx] = useState(0);
  const [log, setLog] = useState([]); // chosen options, in order
  const [picked, setPicked] = useState(null); // option index just chosen, awaiting "next"
  const top = useRef(null);

  const step = incident.steps[idx];
  const done = idx >= incident.steps.length;
  const impact = clamp(BASE + log.reduce((s, o) => s + o.i, 0));
  const minutes = log.reduce((s, o) => s + o.m, 0);
  const score = log.reduce((s, o) => s + o.q, 0);
  const ratio = score / (incident.steps.length * 2);
  const [, letter, verdict] = gradeFor(ratio);

  useEffect(() => { top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, [idx]);
  useEffect(() => { if (done) onFinish(incident.id, letter); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (k) => {
    if (picked !== null) return;
    setPicked(k);
    setLog((l) => [...l, step.opts[k]]);
  };
  const next = () => { setPicked(null); setIdx((i) => i + 1); };
  const restart = () => { setIdx(0); setLog([]); setPicked(null); };
  const tone = impact > 70 ? 'bad' : impact > 40 ? 'warn' : 'good';

  return (
    <div className="inc-play" ref={top}>
      <div className="inc-play-head">
        <button className="btn small" onClick={onExit}>← All incidents</button>
        <div className="inc-title"><span className="inc-ico">{incident.icon}</span><div><h3>{incident.title}</h3><span>{incident.company} · {incident.year}</span></div></div>
        <Badge ev={incident.ev} />
      </div>

      <div className="inc-dash" role="status" aria-label="Incident status">
        <Gauge label={incident.start.label} value={impact} unit="% hit" tone={tone} />
        <div className="inc-clock"><span>Elapsed</span><b>{Math.floor(minutes / 60)}h {String(minutes % 60).padStart(2, '0')}m</b></div>
        <div className="inc-clock"><span>Step</span><b>{Math.min(idx + 1, incident.steps.length)} / {incident.steps.length}</b></div>
      </div>

      <AnimatePresence mode="wait">
        {!done ? (
          <motion.div key={idx} className="panel inc-card" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="inc-pager"><span className="inc-time">🕒 {step.at}</span><span>You are on call.</span></div>
            <p className="inc-say">{step.say}</p>
            <div className="inc-signals">
              {step.signals.map(([k, v, t]) => <div key={k} className={`inc-sig ${t}`}><small>{k}</small><b>{v}</b></div>)}
            </div>
            <h4 className="inc-ask">What do you do?</h4>
            <div className="inc-opts">
              {step.opts.map((o, k) => {
                const state = picked === null ? '' : k === picked ? `chosen q${o.q}` : step.opts[k].q === 2 ? 'best' : 'dim';
                return (
                  <div key={o.t} className="inc-opt-wrap">
                    <button className={`inc-opt ${state}`} onClick={() => choose(k)} disabled={picked !== null} aria-pressed={picked === k}>
                      <span className="inc-letter">{'ABC'[k]}</span>{o.t}
                    </button>
                    {picked !== null && (k === picked || (state === 'best' && step.opts[picked].q !== 2)) && (
                      <div className={`inc-out q${o.q}`}>
                        <b>{k === picked ? (o.q === 2 ? '✅ Best move' : o.q === 1 ? '🟡 Defensible' : '❌ Made it worse') : '💡 The better move'}</b> {o.o}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {picked !== null && <button className="btn primary inc-next" onClick={next}>{idx + 1 < incident.steps.length ? 'Next →' : 'See the postmortem →'}</button>}
          </motion.div>
        ) : (
          <motion.div key="end" className="panel inc-card" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
            <div className="inc-result">
              <div className={`inc-grade g${letter}`}>{letter}</div>
              <div><h3>{verdict}</h3><p>{score} of {incident.steps.length * 2} points · {Math.floor(minutes / 60)}h {minutes % 60}m of impact · final {impact}% affected</p></div>
            </div>
            <h4>What really happened</h4>
            <p className="inc-real">{incident.real}</p>
            <h4>Lessons to keep</h4>
            <ul className="inc-lessons">{incident.lessons.map((l) => <li key={l}>{l}</li>)}</ul>
            <div className="inc-tags">{incident.concepts.map((c) => <span key={c}>{c}</span>)}</div>
            <div className="inc-actions">
              <button className="btn primary" onClick={restart}>↻ Try again</button>
              <button className="btn" onClick={onExit}>Pick another incident</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function IncidentLab() {
  const [openId, setOpenId] = useState(null);
  const [cat, setCat] = useState('All');
  const [best, setBest] = useState(loadBest);

  const list = useMemo(() => INCIDENTS.filter((i) => cat === 'All' || i.cat === cat), [cat]);
  const finish = (id, letter) => setBest((b) => {
    if ((RANK[b[id]] || 0) >= RANK[letter]) return b;
    const n = { ...b, [id]: letter };
    saveBest(n);
    return n;
  });
  const incident = INCIDENTS.find((i) => i.id === openId);
  const cleared = Object.keys(best).length;
  const surprise = () => {
    const fresh = INCIDENTS.filter((i) => !best[i.id]);
    setOpenId(shuffle(fresh.length ? fresh : INCIDENTS)[0].id);
  };

  return (
    <div className="inc">
      <section className="section">
        <div className="section-head">
          <span className="eyebrow">🚨 Incident Lab</span>
          <PageTitle>You are the engineer on call</PageTitle>
          <p>Real and realistic outages. Read the signals, make the call, and see what it costs. <b>{INCIDENTS.length} scenarios</b> across networks, data, deploys, capacity and security. {cleared > 0 && <>You have played <b>{cleared}</b> so far.</>}</p>
        </div>
        {incident ? (
          <Player key={incident.id} incident={incident} onExit={() => setOpenId(null)} onFinish={finish} />
        ) : (
          <>
            <div className="inc-filters">
              {CATEGORIES.map((c) => <button key={c} className={`chip wide ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{c}</button>)}
              <button className="btn small" onClick={surprise}>🎲 Surprise me</button>
            </div>
            <div className="inc-grid">
              {list.map((i) => (
                <button key={i.id} className="panel inc-tile" onClick={() => setOpenId(i.id)}>
                  <div className="inc-tile-top"><span className="inc-ico">{i.icon}</span><Badge ev={i.ev} />{best[i.id] && <span className={`inc-grade-sm g${best[i.id]}`} title="Your best grade">{best[i.id]}</span>}</div>
                  <h3>{i.title}</h3>
                  <small>{i.company} · {i.year} · {i.cat} · {i.level}</small>
                  <p>{i.blurb}</p>
                  <div className="inc-tags">{i.concepts.slice(0, 3).map((c) => <span key={c}>{c}</span>)}</div>
                </button>
              ))}
            </div>
            <p className="inc-note">Public-postmortem scenarios are simplified from each company’s own published write-up; teaching scenarios are invented. Timings and numbers are rounded, so read the original reports for the full story.</p>
          </>
        )}
      </section>
    </div>
  );
}
