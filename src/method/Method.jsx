import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Slider, Seg, Btn, Stat, Stats, Meter, fmtN, useTick } from '../playbook/ui.jsx';
import { PHASES, LATENCY, CAPS, NINES, SIZES, CHOICES, LEVELS, DIALOGUE, PROMPTS, RUBRIC } from './data.js';
import { estimate, PRESETS, verdicts, DAY } from './estimate.js';
import '../playbook/playbook.css';
import './method.css';

const TABS = [['plan', '1 · The plan'], ['numbers', '2 · Estimates'], ['choices', '3 · Trade-offs'], ['levels', '4 · Levels'], ['watch', '5 · Watch one'], ['practice', '6 · Practice']];
const href = ([ep, t]) => `?ep=${ep}${t ? `&t=${t}` : ''}`;
const gb = (v) => (v >= 1e6 ? `${+(v / 1e6).toFixed(1)} PB` : v >= 1000 ? `${+(v / 1000).toFixed(1)} TB` : v >= 1 ? `${+v.toFixed(1)} GB` : `${Math.round(v * 1000)} MB`);

function Plan() {
  const [len, setLen] = useState(45); const [i, setI] = useState(0); const p = PHASES[i];
  let at = 0; const cut = PHASES.map((x) => { const a = at; at += x.pc; return [Math.round((a / 100) * len), Math.round((at / 100) * len)]; });
  return (
    <>
      <div className="mt-head"><h3>Six phases, always in this order</h3><Seg value={len} onChange={setLen} options={[35, 45, 60].map((v) => ({ v, l: `${v} min` }))} /></div>
      <div className="mt-line">{PHASES.map((x, k) => <button key={x.t} style={{ flex: x.pc }} className={k === i ? 'on' : ''} onClick={() => setI(k)}><span>{x.icon}</span><b>{x.t}</b><small>{cut[k][0]}–{cut[k][1]} min</small></button>)}</div>
      <motion.div key={i} className="mt-card" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <div className="mt-goal"><h4>{p.icon} {p.t}</h4><p>{p.goal}</p><p className="mt-out"><b>On the board at the end:</b> {p.out}</p></div>
        <div className="mt-cols"><div><b>Do</b><ul>{p.do.map((x) => <li key={x}>{x}</li>)}</ul></div><div><b>Say</b><p className="mt-say">{p.say}</p><b className="bad">Trap</b><p>{p.trap}</p></div></div>
        <div className="pb-row spread"><Btn disabled={!i} onClick={() => setI(i - 1)}>← Back</Btn><Btn tone="primary" disabled={i === PHASES.length - 1} onClick={() => setI(i + 1)}>Next phase →</Btn></div>
      </motion.div>
      <p className="pbl-real mt-gap"><b>Why the order matters.</b> Each phase gives the next one its reasons. Requirements produce numbers, numbers show the bottleneck, and the bottleneck tells you what to discuss in depth. If you start with the diagram, every box is a guess.</p>
    </>
  );
}

const STEPS_DAU = [1e4, 5e4, 1e5, 5e5, 1e6, 5e6, 10e6, 50e6, 100e6, 200e6, 500e6, 1e9];
function Numbers() {
  const [s, setS] = useState(PRESETS.feed); const set = (k) => (v) => setS({ ...s, l: '', [k]: v }); const e = estimate(s);
  const near = (v) => STEPS_DAU.reduce((a, b, i) => (Math.abs(Math.log(b / v)) < Math.abs(Math.log(STEPS_DAU[a] / v)) ? i : a), 0);
  const kbs = [0.1, 0.2, 0.5, 1, 2, 5, 10, 50, 100, 500, 1000, 5000]; const kbi = kbs.reduce((a, b, i) => (Math.abs(b - s.kb) < Math.abs(kbs[a] - s.kb) ? i : a), 0);
  const L = [
    ['Writes per second', `${fmtN(s.dau)} users × ${s.writes} ÷ ${fmtN(DAY)} s`, `${fmtN(e.w)}/s`, `peak ×${s.peak}: ${fmtN(e.wPeak)}/s`],
    ['Reads per second', `${fmtN(s.dau)} users × ${s.reads} ÷ ${fmtN(DAY)} s`, `${fmtN(e.r)}/s`, `peak ×${s.peak}: ${fmtN(e.rPeak)}/s`],
    ['New data per day', `${fmtN(s.dau * s.writes)} writes × ${s.kb} KB`, gb(e.dayGB), ''],
    [`Storage for ${s.years} year${s.years > 1 ? 's' : ''}`, `${gb(e.dayGB)} × 365 × ${s.years} × ${s.copies} copies`, gb(e.totalTB * 1000), ''],
    ['Outgoing bandwidth at peak', `${fmtN(e.rPeak)}/s × ${s.kb} KB × 8 bits`, e.outGbit >= 1 ? `${fmtN(e.outGbit)} Gbit/s` : `${(e.outGbit * 1000).toFixed(0)} Mbit/s`, ''],
    ['Cache', `${s.hot}% of ${gb(e.cacheFrom)} (${e.cacheWhat})`, gb(e.cacheGB), ''],
    ['App servers', `${fmtN(e.rPeak + e.wPeak)}/s ÷ ${fmtN(s.perServer)} each`, fmtN(e.servers), 'then add spare ones'],
  ];
  return (
    <>
      <div className="mt-head"><h3>Capacity calculator</h3><div className="pb-row">{Object.values(PRESETS).map((p) => <Btn key={p.l} small tone={s.l === p.l ? 'primary' : ''} onClick={() => setS(p)}>{p.l}</Btn>)}</div></div>
      <div className="pbl-demo"><div className="pb-demo-grid">
        <div className="pb-stage">
          <ol className="mt-calc">{L.map(([t, f, r, x]) => <li key={t}><span><b>{t}</b><code>{f}</code></span><strong>{r}{x && <small>{x}</small>}</strong></li>)}</ol>
          <h4 className="pb-h4">So what? This is the part that earns points.</h4>
          <ul className="pb-log">{verdicts(e, s.kb).map(([c, t, d]) => <li key={t} className={c}><b>{t}:</b> {d}</li>)}</ul>
        </div>
        <div className="pb-controls">
          <Slider label="Daily active users" value={near(s.dau)} min={0} max={STEPS_DAU.length - 1} onChange={(v) => set('dau')(STEPS_DAU[v])} fmt={(v) => fmtN(STEPS_DAU[v])} />
          <Slider label="Reads per user per day" value={s.reads} min={1} max={200} onChange={set('reads')} />
          <Slider label="Writes per user per day" value={s.writes} min={0.1} max={50} step={0.1} onChange={set('writes')} />
          <Slider label="Size of one item" value={kbi} min={0} max={kbs.length - 1} onChange={(v) => set('kb')(kbs[v])} fmt={(v) => `${kbs[v]} KB`} />
          <Slider label="Keep for" value={s.years} min={1} max={10} onChange={set('years')} fmt={(v) => `${v} y`} />
          <Slider label="Copies" value={s.copies} min={1} max={5} onChange={set('copies')} />
          <Slider label="Peak factor" value={s.peak} min={1} max={10} onChange={set('peak')} fmt={(v) => `×${v}`} />
          <Slider label="Hot share to cache" value={s.hot} min={1} max={50} onChange={set('hot')} fmt={(v) => `${v}%`} />
        </div></div>
        <p className="pb-note mt-gap">A day has 86,400 seconds. Use 100,000 and divide by moving the comma. Being 15% off never changes a design. Being 10 times off does.</p>
      </div>
      <h3 className="mt-h">Numbers worth knowing by heart</h3>
      <div className="mt-two">
        <div className="mt-card"><h4>Latency (logarithmic scale)</h4>{LATENCY.map(([l, ns]) => <Meter key={l} value={Math.log10(ns)} max={8.6} tone={ns < 1e4 ? 'ok' : ns < 5e6 ? 'warn' : 'bad'} label={l} right={ns < 1000 ? `${ns} ns` : ns < 1e6 ? `${ns / 1000} µs` : `${ns / 1e6} ms`} />)}<p className="pb-dim small">Memory is about 1,000 times faster than an SSD read. Another continent costs more than 100 database queries.</p></div>
        <div className="mt-card"><h4>What one machine can do</h4><dl className="mt-dl">{CAPS.map(([a, b, c]) => <div key={a}><dt>{a}<b>{b}</b></dt><dd>{c}</dd></div>)}</dl><p className="pb-dim small">Planning values for an interview, not benchmarks. Real numbers depend on hardware and queries.</p></div>
        <div className="mt-card"><h4>Availability</h4><table className="pb-table"><thead><tr><th>Target</th><th>Down per month</th><th>Down per year</th></tr></thead><tbody>{NINES.map((r) => <tr key={r[0]}>{r.map((x) => <td key={x}>{x}</td>)}</tr>)}</tbody></table></div>
        <div className="mt-card"><h4>Powers of ten</h4><table className="pb-table"><thead><tr><th>Name</th><th>Size</th><th>Bytes</th><th>Think of</th></tr></thead><tbody>{SIZES.map((r) => <tr key={r[0]}>{r.map((x) => <td key={x}>{x}</td>)}</tr>)}</tbody></table><p className="pb-dim small">Million × KB = GB. Billion × KB = TB. Million × MB = TB.</p></div>
      </div>
    </>
  );
}

function Choices() {
  return (
    <>
      <div className="mt-head"><h3>Six decisions that appear in almost every interview</h3></div>
      <p className="mt-lead">The answer is never “X is better”. It is <b>“for this requirement I choose X, and I accept Y”</b>. Learn the sentence, not the winner.</p>
      <div className="mt-choices">{CHOICES.map((c) => <div key={c.q} className="mt-card"><h4>{c.q}</h4><div className="mt-ab"><div><b>{c.a[0]}</b><p>{c.a[1]}</p></div><div><b>{c.b[0]}</b><p>{c.b[1]}</p></div></div><p className="mt-say">{c.say}</p><a href={href(c.link)}>Learn it: {c.link[2]} →</a></div>)}</div>
    </>
  );
}

function Levels() {
  const [lv, setLv] = useState('senior'); const N = { mid: 'Mid-level', senior: 'Senior', staff: 'Staff' };
  return (
    <>
      <div className="mt-head"><h3>Same question, three levels: “Design a news feed”</h3><Seg value={lv} onChange={setLv} options={Object.entries(N).map(([v, l]) => ({ v, l }))} /></div>
      <div className="mt-levels">{LEVELS.map((r) => <div key={r.t}><h4>{r.t}</h4>{Object.keys(N).map((k) => <p key={k} className={k === lv ? 'on' : ''}><small>{N[k]}</small>{r[k]}</p>)}</div>)}</div>
      <p className="pbl-real mt-gap"><b>What really changes.</b> Not the number of technologies. A mid-level engineer gives a correct answer. A senior engineer leads and explains the cost of each choice. A staff engineer also questions the problem and plans how it would be built and run. Companies name and cut their levels differently, so ask your recruiter which level you are interviewing for.</p>
    </>
  );
}

function Watch() {
  const [n, setN] = useState(1); const [open, setOpen] = useState(false); const end = useRef(null); const last = n - 1;
  const next = () => { if (!open) { setOpen(true); return; } setN(n + 1); setOpen(false); requestAnimationFrame(() => end.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })); };
  const over = open && n === DIALOGUE.length;
  return (
    <>
      <div className="mt-head"><h3>A strong interview, line by line</h3><Btn small onClick={() => { setN(over ? 1 : DIALOGUE.length); setOpen(!over); }}>{over ? '↺ From the start' : 'Show everything'}</Btn></div>
      <p className="mt-lead">Read the interviewer’s line, <b>answer out loud</b>, then compare. The notes say why the answer works.</p>
      <div className="mt-chat">{DIALOGUE.slice(0, n).map((d, i) => { const show = i < last || open; return (
        <div key={d.m} className="mt-turn"><time>{d.m} min</time><div><p className="mt-i"><small>Interviewer</small>{d.i}</p>{show ? <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}><p className="mt-c"><small>Candidate</small>{d.c}</p><p className="mt-n">✍️ {d.n}</p></motion.div> : <p className="mt-c hidden">Your turn. What would you say?</p>}</div></div>); })}</div>
      <div ref={end} className="mt-center">{!over && <Btn tone="primary" onClick={next}>{open ? 'Next question' : 'Compare my answer'}</Btn>}{over && <p className="mt-lead">Now try one yourself in <b>6 · Practice</b>.</p>}</div>
    </>
  );
}

const PKEY = 'scalelab.method.mocks';
const loadMocks = () => { try { return JSON.parse(localStorage.getItem(PKEY) || '[]'); } catch { return []; } };
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function Practice() {
  const [hist, setHist] = useState(loadMocks); const [p, setP] = useState(null); const [len, setLen] = useState(45); const [lv, setLv] = useState('Any');
  const [sec, setSec] = useState(0); const [run, setRun] = useState(false); const [stage, setStage] = useState('pick'); const [score, setScore] = useState({}); const [hint, setHint] = useState(false); const t0 = useRef(0);
  useTick(() => { const s = (Date.now() - t0.current) / 1000; setSec(s); if (s >= len * 60) { setRun(false); setStage('score'); } }, 250, run);
  const start = (q) => { setP(q); setSec(0); setScore({}); setHint(false); setStage('run'); t0.current = Date.now(); setRun(true); };
  const random = () => { const seen = hist.slice(0, 5).map((h) => h.q); const pool = PROMPTS.filter((x) => lv === 'Any' || x.lv === lv); const fresh = pool.filter((x) => !seen.includes(x.q)); const from = fresh.length ? fresh : pool; start(from[Math.floor(Math.random() * from.length)]); };
  const pause = () => { if (run) setRun(false); else { t0.current = Date.now() - sec * 1000; setRun(true); } };
  const pc = (sec / (len * 60)) * 100; let acc = 0; const phase = Math.max(0, PHASES.findIndex((x) => { acc += x.pc; return pc < acc; }));
  const total = Object.values(score).reduce((a, b) => a + b, 0); const done = Object.keys(score).length === RUBRIC.length;
  const save = () => { const h = [{ q: p.q, at: Date.now(), total, min: Math.round(sec / 60), score }, ...hist].slice(0, 30); setHist(h); try { localStorage.setItem(PKEY, JSON.stringify(h)); } catch { /* ignore */ } setStage('result'); };
  const weak = RUBRIC.map((r) => ({ ...r, avg: hist.length ? hist.slice(0, 5).reduce((a, h) => a + (h.score[r.t] || 0), 0) / Math.min(5, hist.length) : 0 })).sort((a, b) => a.avg - b.avg);
  const verdict = total >= 20 ? ['Strong hire signal', 'ok'] : total >= 15 ? ['Hire signal', 'ok'] : total >= 10 ? ['Borderline', 'warn'] : ['Not yet', 'bad'];
  return (
    <>
      {stage === 'pick' && <>
        <div className="mt-card mt-start"><h4>Take a mock interview</h4><p>Use paper or a whiteboard, and talk out loud. Recording yourself on your phone helps more than you expect.</p>
          <div className="mt-opts"><Seg label="Length" value={len} onChange={setLen} options={[35, 45, 60].map((v) => ({ v, l: `${v} min` }))} /><Seg label="Difficulty" value={lv} onChange={setLv} options={['Any', 'Easier', 'Core', 'Hard'].map((v) => ({ v, l: v }))} /></div>
          <Btn tone="primary" onClick={random}>🎲 Give me a question</Btn></div>
        <h3 className="mt-h">Or choose one</h3>
        <div className="mt-prompts">{PROMPTS.map((x) => { const b = hist.filter((h) => h.q === x.q); return <button key={x.q} onClick={() => start(x)}><b>{x.q}</b><small>{x.lv}{b.length ? ` · best ${Math.max(...b.map((h) => h.total))}/24` : ''}</small></button>; })}</div>
        {hist.length > 0 && <><h3 className="mt-h">Your progress</h3><div className="mt-two"><div className="mt-card"><h4>Last interviews</h4><ul className="pb-log">{hist.slice(0, 6).map((h) => <li key={h.at} className={h.total >= 15 ? 'ok' : h.total >= 10 ? 'warn' : 'bad'}>{h.q} · <b>{h.total}/24</b> · {h.min} min · {new Date(h.at).toLocaleDateString()}</li>)}</ul></div><div className="mt-card"><h4>Work on these next</h4>{weak.slice(0, 3).map((w) => <div key={w.t}><Meter value={w.avg} max={3} tone={w.avg < 1.5 ? 'bad' : w.avg < 2.2 ? 'warn' : 'ok'} label={w.t} right={`${w.avg.toFixed(1)} / 3`} /><a href={href(w.link)}>{w.link[2]} →</a></div>)}</div></div></>}
      </>}
      {stage === 'run' && <div className="mt-card mt-run">
        <div className="mt-clock"><h4>{p.q}</h4><b className={len * 60 - sec < 300 ? 'bad' : ''} role="timer">{mmss(Math.max(0, len * 60 - sec))}</b></div>
        <div className="mt-prog">{PHASES.map((x, i) => <span key={x.t} style={{ flex: x.pc }} className={i < phase ? 'done' : i === phase ? 'now' : ''}><b>{x.icon} {x.t}</b></span>)}<i style={{ left: `${Math.min(100, pc)}%` }} /></div>
        <p className="pb-flag"><b>You should be on: {PHASES[phase].t}.</b> {PHASES[phase].goal} On the board: {PHASES[phase].out.toLowerCase()}.</p>
        {hint ? <ul className="mt-hints">{p.hint.map((h) => <li key={h}>{h}</li>)}</ul> : null}
        <div className="pb-row"><Btn onClick={pause}>{run ? '⏸ Pause' : '▶ Continue'}</Btn><Btn onClick={() => setHint(!hint)}>{hint ? 'Hide' : '💡 Show'} hints</Btn><Btn tone="primary" onClick={() => { setRun(false); setStage('score'); }}>Finish and score</Btn><Btn onClick={() => { setRun(false); setStage('pick'); }}>Give up</Btn></div>
      </div>}
      {stage === 'score' && <div className="mt-card"><h4>Be strict: how did it go?</h4><p className="pb-dim">{p.q} · {mmss(sec)}. Choose the sentence that is true, not the one you intended.</p>
        <div className="mt-rubric">{RUBRIC.map((r) => <fieldset key={r.t}><legend>{r.t}</legend>{r.d.map((d, v) => <label key={d} className={score[r.t] === v ? 'on' : ''}><input type="radio" name={r.t} checked={score[r.t] === v} onChange={() => setScore({ ...score, [r.t]: v })} /><b>{v}</b>{d}</label>)}</fieldset>)}</div>
        <Btn tone="primary" disabled={!done} onClick={save}>{done ? 'Save my score' : `${RUBRIC.length - Object.keys(score).length} left to score`}</Btn></div>}
      {stage === 'result' && <div className="mt-card"><h4>{p.q}</h4><Stats><Stat label="Score" value={`${total} / 24`} tone={verdict[1]} sub={verdict[0]} /><Stat label="Time used" value={mmss(sec)} sub={`of ${len}:00`} /><Stat label="Weakest today" value={[...RUBRIC].sort((a, b) => score[a.t] - score[b.t])[0].t} tone="warn" /></Stats>
        <p>Compare your drawing with the walkthrough: <a href={href([p.ref[0], p.ref[2]])}>{p.ref[1]} →</a>. Then repeat this question in a week, without notes.</p>
        <Btn tone="primary" onClick={() => setStage('pick')}>Back to the questions</Btn></div>}
    </>
  );
}

const VIEW = { plan: Plan, numbers: Numbers, choices: Choices, levels: Levels, watch: Watch, practice: Practice };
export default function Method() {
  const [tab, setTab] = useState(() => { const t = new URLSearchParams(location.search).get('t'); return VIEW[t] ? t : 'plan'; }); const V = VIEW[tab];
  const pick = (t) => { setTab(t); try { const u = new URL(location.href); u.searchParams.set('ep', 'method'); u.searchParams.set('t', t); history.replaceState(null, '', u); } catch { /* ignore */ } };
  useEffect(() => { if (new URLSearchParams(location.search).get('t')) document.getElementById('method-top')?.scrollIntoView(); }, []);
  return (
    <section id="method-top" className="section mt">
      <div className="section-head"><span className="eyebrow">🧭 System Design Interview Method</span><h2>Know the parts? Now learn to run the 45 minutes</h2><p>Strong engineers fail this round because they talk about the right things in the <b>wrong order</b>. Learn the plan, the numbers and the sentences, then practise with a clock.</p></div>
      <div className="mt-tabs" role="tablist">{TABS.map(([v, l]) => <button key={v} role="tab" aria-selected={tab === v} className={tab === v ? 'on' : ''} onClick={() => pick(v)}>{l}</button>)}</div>
      <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}><V /></motion.div>
    </section>
  );
}
