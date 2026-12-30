import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ATTACKS, ATTACK_CATEGORIES, MAX_TOOLS, TOOLS, WIN_THREAT } from './data.js';
import '../incidents/incidents.css';
import './defense.css';
import { PageTitle } from '../components/Heading.jsx';

const KEY = 'scalelab-defense-grades';
const RANK = { S: 4, A: 3, B: 2, C: 1 };
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage unavailable */ } };
const clamp = (n) => Math.max(0, Math.min(100, n));
const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function evaluate(attack, picked) {
  const rows = picked.map((id) => {
    const [, p, c, why] = attack.tools.find((t) => t[0] === id);
    return { id, p, c, why };
  });
  const power = rows.reduce((s, r) => s + r.p, 0);
  const collateral = rows.reduce((s, r) => s + r.c, 0);
  const threat = clamp(100 - power);
  const stopped = threat <= WIN_THREAT && collateral <= 30;
  const score = (100 - threat) - collateral * 1.5 - Math.max(0, picked.length - 2) * 3;
  let letter = score >= 85 ? 'S' : score >= 65 ? 'A' : score >= 40 ? 'B' : 'C';
  if (!stopped && (letter === 'S' || letter === 'A')) letter = 'B';
  return { rows, threat, collateral, stopped, letter };
}

function Meter({ label, value, tone, hint }) {
  return (
    <div className="inc-gauge">
      <div className="inc-gauge-top"><span>{label}</span><b>{Math.round(value)}%</b></div>
      <div className="inc-bar"><motion.i className={tone} animate={{ width: `${value}%` }} transition={{ type: 'spring', stiffness: 90, damping: 18 }} /></div>
      {hint && <small className="dl-hint">{hint}</small>}
    </div>
  );
}

function Play({ attack, onExit, onDone }) {
  const [sel, setSel] = useState([]);
  const [result, setResult] = useState(null);
  const [tick, setTick] = useState(0);
  const top = useRef(null);
  const toolbox = useMemo(() => shuffle(attack.tools.map((t) => t[0])), [attack]);

  useEffect(() => { top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, []);
  useEffect(() => {
    if (result) return undefined;
    const t = setInterval(() => setTick((n) => n + 1), 1400);
    return () => clearInterval(t);
  }, [result]);

  const toggle = (id) => {
    if (result) return;
    setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= MAX_TOOLS ? s : [...s, id]));
  };
  const deploy = () => {
    const r = evaluate(attack, sel);
    setResult(r);
    onDone(attack.id, r.letter);
  };
  const retry = () => { setSel([]); setResult(null); };

  const threat = result ? result.threat : 100;
  const best = attack.tools.filter((t) => t[1] >= 30).map((t) => t[0]);
  const missed = result ? best.filter((id) => !sel.includes(id)) : [];

  return (
    <div className="inc-play" ref={top}>
      <div className="inc-play-head">
        <button className="btn small" onClick={onExit}>← All attacks</button>
        <div className="inc-title"><span className="inc-ico">{attack.icon}</span><div><h3>{attack.name}</h3><span>{attack.cat} · {attack.level}</span></div></div>
      </div>

      <div className={`panel dl-story ${result ? (result.stopped ? 'safe' : 'hit') : 'live'}`}>
        <div className="dl-status">{result ? (result.stopped ? '🟢 Attack contained' : '🔴 Attack still getting through') : '🔴 LIVE ATTACK'}</div>
        <p className="inc-say">{attack.story}</p>
        <div className="dl-feed" aria-live="off">
          {attack.feed.map((line, i) => (
            <div key={line} className={!result && tick % attack.feed.length === i ? 'on' : ''}><span>›</span> {line}</div>
          ))}
        </div>
        <div className="dl-meters">
          <Meter label="Attack reaching your app" value={threat} tone={threat > 60 ? 'bad' : threat > WIN_THREAT ? 'warn' : 'good'} />
          <Meter label="Real users harmed" value={result ? clamp(result.collateral) : 0} tone={result && result.collateral > 30 ? 'bad' : 'good'} hint="Blocked customers, slowdowns, cost" />
        </div>
      </div>

      <div className="panel dl-box">
        <div className="dl-box-head">
          <h4>🧰 Choose your defences</h4>
          <span className={sel.length === MAX_TOOLS ? 'full' : ''}>{sel.length} / {MAX_TOOLS} change slots used</span>
        </div>
        <p className="dl-sub">You only have time to ship {MAX_TOOLS} changes. Pick the ones that fit this attack, and watch for tools that sound strong but harm real users.</p>
        <div className="dl-tools">
          {toolbox.map((id) => {
            const [icon, name, desc] = TOOLS[id];
            const row = result?.rows.find((r) => r.id === id);
            const cls = ['dl-tool', sel.includes(id) ? 'on' : '', result && sel.includes(id) ? (row.p >= 30 ? 'good' : row.p >= 10 && row.c < 15 ? 'ok' : 'bad') : '', result && !sel.includes(id) ? 'dim' : ''].join(' ');
            return (
              <button key={id} className={cls} onClick={() => toggle(id)} aria-pressed={sel.includes(id)} disabled={!!result || (!sel.includes(id) && sel.length >= MAX_TOOLS)}>
                <span className="dl-ico">{icon}</span>
                <span><b>{name}</b><small>{desc}</small></span>
              </button>
            );
          })}
        </div>
        {!result && <button className="btn primary dl-deploy" onClick={deploy} disabled={!sel.length}>🚀 Deploy {sel.length || ''} defence{sel.length === 1 ? '' : 's'}</button>}
      </div>

      {result && (
        <motion.div className="panel inc-card" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
          <div className="inc-result">
            <div className={`inc-grade g${result.letter}`}>{result.letter}</div>
            <div>
              <h3>{result.stopped ? 'You saved the application' : 'The attack got through'}</h3>
              <p>{Math.round(100 - result.threat)}% of the attack stopped · {result.collateral}% harm to real users</p>
            </div>
          </div>
          <h4>How each choice did</h4>
          <ul className="dl-verdicts">
            {result.rows.map((r) => (
              <li key={r.id} className={r.p >= 30 ? 'good' : r.p >= 10 && r.c < 15 ? 'ok' : 'bad'}>
                <b>{TOOLS[r.id][0]} {TOOLS[r.id][1]}</b> <em>stops {r.p}%{r.c ? ` · harms ${r.c}%` : ''}</em>
                <span>{r.why}</span>
              </li>
            ))}
          </ul>
          {missed.length > 0 && (
            <>
              <h4>Strong options you did not use</h4>
              <ul className="dl-verdicts">
                {missed.map((id) => <li key={id} className="good"><b>{TOOLS[id][0]} {TOOLS[id][1]}</b><span>{attack.tools.find((t) => t[0] === id)[3]}</span></li>)}
              </ul>
            </>
          )}
          <div className="inc-lessons"><div className="dl-lesson">💡 {attack.lesson}</div></div>
          <p className="inc-real">{attack.real}</p>
          <div className="inc-actions">
            <button className="btn primary" onClick={retry}>↻ Try a different set</button>
            <button className="btn" onClick={onExit}>Next attack</button>
          </div>
        </motion.div>
      )}
    </div>
  );
}

export default function DefenseLab() {
  const [openId, setOpenId] = useState(null);
  const [cat, setCat] = useState('All');
  const [best, setBest] = useState(load);
  const list = ATTACKS.filter((a) => cat === 'All' || a.cat === cat);
  const attack = ATTACKS.find((a) => a.id === openId);
  const done = (id, letter) => setBest((b) => {
    if ((RANK[b[id]] || 0) >= RANK[letter]) return b;
    const n = { ...b, [id]: letter };
    save(n);
    return n;
  });
  const surprise = () => {
    const fresh = ATTACKS.filter((a) => !best[a.id]);
    setOpenId(shuffle(fresh.length ? fresh : ATTACKS)[0].id);
  };

  return (
    <div className="inc">
      <section className="section">
        <div className="section-head">
          <span className="eyebrow">🛡️ Defense Lab</span>
          <PageTitle>The attack is live. Pick the right tools.</PageTitle>
          <p>{ATTACKS.length} real-time scenarios: floods, a viral stream, clickjacking, bots, SQL injection and more. Choose up to {MAX_TOOLS} defences from a toolbox of {Object.keys(TOOLS).length} tools. The wrong ones waste time or hurt your customers. {Object.keys(best).length > 0 && <>You have played <b>{Object.keys(best).length}</b>.</>}</p>
        </div>
        {attack ? (
          <Play key={attack.id} attack={attack} onExit={() => setOpenId(null)} onDone={done} />
        ) : (
          <>
            <div className="inc-filters">
              {ATTACK_CATEGORIES.map((c) => <button key={c} className={`chip wide ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{c}</button>)}
              <button className="btn small" onClick={surprise}>🎲 Surprise me</button>
            </div>
            <div className="inc-grid">
              {list.map((a) => (
                <button key={a.id} className="panel inc-tile" onClick={() => setOpenId(a.id)}>
                  <div className="inc-tile-top"><span className="inc-ico">{a.icon}</span><span className="inc-badge teaching">{a.cat}</span>{best[a.id] && <span className={`inc-grade-sm g${best[a.id]}`} title="Your best grade">{best[a.id]}</span>}</div>
                  <h3>{a.name}</h3>
                  <small>{a.level}</small>
                  <p>{a.story.split('. ')[0]}.</p>
                </button>
              ))}
            </div>
            <p className="inc-note">Power and harm numbers are teaching weights, not benchmarks. Real defences work best layered; use these as a way to learn which tool fits which attack.</p>
          </>
        )}
      </section>
    </div>
  );
}
