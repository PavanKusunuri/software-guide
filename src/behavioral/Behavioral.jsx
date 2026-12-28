import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Btn, Meter, Seg, useTick } from '../playbook/ui.jsx';
import { THEMES, FOLLOW, QUESTIONS, EXAMPLE, COMPARE, LPS, COMPANIES, SIGNALS, ASK_THEM } from './data.js';
import { analyse, PARTS, WPM } from './analyse.js';
import '../playbook/playbook.css';
import '../method/method.css';
import './behavioral.css';

const TABS = [['how', '1 · How it works'], ['compare', '2 · Weak or strong?'], ['stories', '3 · Story builder'], ['companies', '4 · Companies'], ['practice', '5 · Practice']];
const KEY = 'scalelab.stories'; const theme = (id) => THEMES.find((t) => t.id === id);
const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const NAMES = { s: 'Situation', t: 'Task', a: 'Action', r: 'Result', l: 'Learning' };
const HELP = { s: 'Where, when, what was at stake? Two sentences.', t: 'What exactly was your responsibility?', a: 'What did you decide, and why? Which options did you reject? Say “I”.', r: 'What changed? Before and after, with numbers.', l: 'What do you do differently today?' };
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function How() {
  return (
    <>
      <div className="mt-two">
        <div className="mt-card"><h4>Why this round exists</h4><p>The best prediction of what you will do is <b>what you have already done</b>. So the interviewer collects evidence. A claim such as “I am a team player” is not evidence. “I sat with her for two hours and we found the bug” is.</p><p>They write down what you said and rate it against themes. In many companies this round also decides <b>which level</b> you are offered.</p></div>
        <div className="mt-card"><h4>STAR, with the right proportions</h4><div className="bh-star">{[['S', 'Situation', 10], ['T', 'Task', 10], ['A', 'Action', 60], ['R', 'Result', 15], ['L', 'Learning', 5]].map(([k, l, w]) => <span key={k} style={{ flex: w }} className={k}><b>{k}</b><small>{w >= 15 ? `${l} ${w}%` : ''}</small></span>)}</div><p>Aim for <b>two minutes</b>, then stop. Most people spend half the time on the situation, and the interviewer interrupts before the interesting part.</p></div>
      </div>
      <h3 className="mt-h">The size of the story shows your level</h3>
      <div className="mt-prompts">{SIGNALS.map(([a, b, c]) => <div key={a} className="mt-card"><h4>{a}</h4><p><b>{b}</b></p><p>{c}</p></div>)}</div>
      <h3 className="mt-h">Ten themes cover almost every question</h3>
      <p className="mt-lead">You do not need fifty stories. You need <b>eight good ones</b>, each fitting two or three themes.</p>
      <div className="mt-prompts">{THEMES.map((t) => <div key={t.id} className="mt-card bh-theme"><b>{t.icon} {t.t}</b><p>{t.q}</p></div>)}</div>
      <h3 className="mt-h">Rules that hold everywhere</h3>
      <div className="pbl-two"><div className="pbl-box use"><h4>✅ Do</h4><ul><li>Start with one sentence: “This is about a time I…”</li><li>Use stories from the last two or three years.</li><li>Say “I” for your work and give credit to others by role.</li><li>Pause after the result and let them ask.</li><li>Say “let me think for a moment”. Ten seconds are fine.</li></ul></div><div className="pbl-box watch"><h4>⚠️ Do not</h4><ul><li>Invent a story. Three follow-up questions will show it.</li><li>Speak badly about a former manager.</li><li>Share confidential numbers. Use percentages.</li><li>Learn a text by heart. Learn the points.</li><li>Answer “tell me about a time” with “usually I would”.</li></ul></div></div>
      <h3 className="mt-h">Questions to ask them</h3>
      <ul className="bh-ask">{ASK_THEM.map((q) => <li key={q}>{q}</li>)}</ul>
    </>
  );
}

function Compare() {
  const [i, setI] = useState(0); const [show, setShow] = useState(false); const c = COMPARE[i];
  return (
    <>
      <Seg value={i} onChange={(v) => { setI(v); setShow(false); }} options={COMPARE.map((x, v) => ({ v, l: `${theme(x.theme).icon} ${theme(x.theme).t}` }))} />
      <h3 className="bh-q">“{c.q}”</h3>
      <div className="mt-card bh-weak"><h4>😐 A typical answer</h4><p>{c.weak}</p>{show ? <ul>{c.weakWhy.map((x) => <li key={x}>{x}</li>)}</ul> : <Btn tone="primary" onClick={() => setShow(true)}>What is wrong with it? Decide first, then click</Btn>}</div>
      {show && <motion.div className="mt-card bh-strong" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}><h4>💪 A strong answer</h4>{c.strong.map(([k, t]) => <div key={k} className="bh-part"><b className={k}>{k}</b><p>{t}</p></div>)}<ul>{c.strongWhy.map((x) => <li key={x}>{x}</li>)}</ul></motion.div>}
      <p className="pb-dim small mt-gap">These stories are made up to show the structure. Use your own.</p>
    </>
  );
}

const EMPTY = { title: '', tags: [], s: '', t: '', a: '', r: '', l: '' };
function Stories({ stories, setStories }) {
  const [id, setId] = useState(stories[0]?.id ?? null); const cur = stories.find((x) => x.id === id);
  const put = (patch) => setStories(stories.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const add = (base) => { const n = { ...EMPTY, ...base, id: `${Date.now()}` }; setStories([...stories, n]); setId(n.id); };
  const del = () => { if (!window.confirm(`Delete “${cur.title || 'Untitled story'}”?`)) return; const left = stories.filter((x) => x.id !== id); setStories(left); setId(left[0]?.id ?? null); };
  const an = cur && analyse(cur); const cover = THEMES.map((t) => ({ ...t, n: stories.filter((s) => s.tags.includes(t.id) && analyse(s).score >= 6).length }));
  return (
    <>
      <p className="mt-lead">Write your stories here and get feedback as you type. Everything stays in <b>this browser</b> and is not sent anywhere, so copy important stories to your own notes.</p>
      <div className="bh-tabs">{stories.map((x) => <button key={x.id} className={x.id === id ? 'on' : ''} onClick={() => setId(x.id)}>{x.title || 'Untitled story'} <small>{analyse(x).score}/8</small></button>)}<button className="new" onClick={() => add({})}>＋ New story</button>{!stories.some((x) => x.title === EXAMPLE.title) && <button className="new" onClick={() => add(EXAMPLE)}>See an example</button>}</div>
      {cur ? (
        <div className="bh-edit">
          <div className="mt-card">
            <label className="bh-f">Title<input value={cur.title} onChange={(e) => put({ title: e.target.value })} placeholder="A short name you will remember" /></label>
            {[...PARTS, 'l'].map((p) => <label key={p} className="bh-f"><span><b className={p.toUpperCase()}>{NAMES[p]}</b> <small>{HELP[p]}</small></span><textarea rows={p === 'a' ? 8 : 3} value={cur[p]} onChange={(e) => put({ [p]: e.target.value })} /></label>)}
            <div className="bh-f"><span><b>Fits these themes</b></span><div className="bh-tags">{THEMES.map((t) => <button key={t.id} aria-pressed={cur.tags.includes(t.id)} className={cur.tags.includes(t.id) ? 'on' : ''} onClick={() => put({ tags: cur.tags.includes(t.id) ? cur.tags.filter((x) => x !== t.id) : [...cur.tags, t.id] })}>{t.icon} {t.t}</button>)}</div></div>
            <div><Btn small tone="danger" onClick={del}>Delete this story</Btn></div>
          </div>
          <aside className="mt-card bh-review"><h4>Review: {an.score} of 8</h4>
            <Meter value={an.sec} max={240} tone={an.sec >= 75 && an.sec <= 180 ? 'ok' : 'warn'} label="Speaking time" right={`${mmss(an.sec)} at ${WPM} words/min`} />
            <div className="bh-star small">{PARTS.map((p) => an.n[p] > 0 && <span key={p} style={{ flex: an.n[p] }} className={p.toUpperCase()}><b>{p.toUpperCase()}</b></span>)}</div>
            <ul className="bh-checks">{an.checks.map((c) => <li key={c.t} className={c.ok ? 'ok' : ''}><b>{c.ok ? '✓' : '○'} {c.t}</b>{!c.ok && an.total > 0 && <small>{c.fix}</small>}</li>)}</ul>
            <p className="pb-dim small">These are simple checks on length and wording. They cannot tell whether the story is good. A friend can.</p></aside>
        </div>
      ) : <div className="mt-card mt-center"><p>No stories yet. Start with the project you talk about most easily.</p><Btn tone="primary" onClick={() => add({})}>Write my first story</Btn></div>}
      <h3 className="mt-h">Which questions can you already answer?</h3>
      <div className="bh-cover">{cover.map((t) => <div key={t.id} className={t.n ? (t.n > 1 ? 'ok' : 'one') : ''}><b>{t.icon} {t.t}</b><small>{t.n ? `${t.n} stor${t.n > 1 ? 'ies' : 'y'}` : 'nothing yet'}</small></div>)}</div>
      <p className="pb-dim small mt-gap">Only stories with 6 or more checks count. Ready means eight stories, and two for each theme.</p>
    </>
  );
}

function Companies() {
  const [i, setI] = useState(0); const [open, setOpen] = useState(null); const c = COMPANIES[i];
  return (
    <>
      <Seg value={i} onChange={setI} options={COMPANIES.map((x, v) => ({ v, l: `${x.icon} ${x.n}` }))} />
      <div className="mt-card mt-gap"><h4>{c.icon} {c.n}</h4><p>{c.d}</p><p><b>Prepare:</b> {c.p}</p><a href={c.url} target="_blank" rel="noreferrer">{c.l} ↗</a></div>
      <p className="pb-dim small mt-gap">Processes change and differ by team and country. Your recruiter knows the current one, and asking is normal.</p>
      {i === 0 && <><h3 className="mt-h">The 16 Leadership Principles</h3><p className="mt-lead">Click one to see what is behind it, a typical question and the usual mistake.</p><div className="bh-lps">{LPS.map(([n, d, q, bad, th], k) => <button key={n} className={open === k ? 'on' : ''} onClick={() => setOpen(open === k ? null : k)} aria-expanded={open === k}><b>{n}</b><span>{d}</span>{open === k && <span className="more"><i>🎤 {q}</i><i>⚠️ {bad}</i><i>{theme(th).icon} Use a story about: {theme(th).t.toLowerCase()}</i></span>}</button>)}</div></>}
    </>
  );
}

function Practice({ stories }) {
  const [th, setTh] = useState('any'); const [q, setQ] = useState(null); const [sec, setSec] = useState(0); const [run, setRun] = useState(false); const [fu, setFu] = useState(0); const t0 = useRef(0); const lastQ = useRef('');
  useTick(() => setSec((Date.now() - t0.current) / 1000), 200, run);
  const ask = () => { const ids = th === 'any' ? THEMES.map((t) => t.id) : [th]; const pool = ids.flatMap((id) => QUESTIONS[id].map((x) => ({ id, x }))).filter((o) => o.x !== lastQ.current); const o = pool[Math.floor(Math.random() * pool.length)]; lastQ.current = o.x; setQ(o); setSec(0); setFu(0); setRun(false); };
  const go = () => { t0.current = Date.now(); setSec(0); setRun(true); };
  const fits = q ? stories.filter((s) => s.tags.includes(q.id)) : []; const zone = sec < 60 ? ['Situation and task. Get to your action soon.', ''] : sec < 150 ? ['Action and result. This is the good part.', 'ok'] : sec < 180 ? ['Time to finish.', 'warn'] : ['Too long. The interviewer has stopped writing.', 'bad'];
  return (
    <div className="mt-card bh-prac">
      <div className="mt-head"><label className="bh-f bh-sel">Theme<select value={th} onChange={(e) => setTh(e.target.value)}><option value="any">Any theme</option>{THEMES.map((t) => <option key={t.id} value={t.id}>{t.t}</option>)}</select></label><Btn tone="primary" onClick={ask}>🎲 {q ? 'Another question' : 'Ask me a question'}</Btn></div>
      {!q && <p>You get a question and a clock. Answer <b>out loud</b>, standing up if you can. Then take the follow-ups. They are where weak stories break.</p>}
      {q && <motion.div key={q.x} className="bh-live" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <small>{theme(q.id).icon} {theme(q.id).t}</small><h3 className="bh-q">“{q.x}”</h3>
        {fits.length > 0 && !run && sec === 0 && <details><summary>Which of my stories fit?</summary><p>{fits.map((f) => f.title || 'Untitled story').join(' · ')}</p></details>}
        <div className="mt-clock"><b role="timer">{mmss(sec)}</b><div><Meter value={sec} max={180} tone={zone[1] || 'info'} label={run ? zone[0] : 'Target: about 2 minutes'} right="3:00" /></div>{run ? <Btn tone="primary" onClick={() => { setRun(false); setFu(1); }}>I am done</Btn> : <Btn tone="primary" onClick={go}>{sec ? '↺ Again' : '🎙️ Start talking'}</Btn>}</div>
        {fu > 0 && <div className="bh-fu"><h4>Follow-ups</h4>{FOLLOW[q.id].slice(0, fu).map((f) => <p key={f}>“{f}”</p>)}{fu < 3 ? <Btn small onClick={() => setFu(fu + 1)}>Next follow-up</Btn> : <p className="pb-flag">Did one of them make you uncomfortable? Good. Add that answer to your story now, not in the interview.</p>}</div>}
      </motion.div>}
    </div>
  );
}

export default function Behavioral() {
  const [tab, setTab] = useState(() => { const t = new URLSearchParams(location.search).get('t'); return TABS.some(([v]) => v === t) ? t : 'how'; });
  const [stories, setS] = useState(load); const setStories = (v) => { setS(v); try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage full or blocked */ } };
  const ready = useMemo(() => stories.filter((s) => analyse(s).score >= 6).length, [stories]);
  const pick = (t) => { setTab(t); try { const u = new URL(location.href); u.searchParams.set('ep', 'behavioral'); u.searchParams.set('t', t); history.replaceState(null, '', u); } catch { /* ignore */ } };
  useEffect(() => { if (new URLSearchParams(location.search).get('t')) document.getElementById('bh-top')?.scrollIntoView(); }, []);
  return (
    <section id="bh-top" className="section mt bh">
      <div className="section-head"><span className="eyebrow">🗣️ Behavioral Interview</span><h2>Your work is good. Now make it easy to believe</h2><p>This round is often lost by people who <b>did</b> impressive things and cannot <b>tell</b> them. Learn the structure, build eight stories, and practise until the follow-ups are easy.</p></div>
      <div className="pb-progress"><i style={{ width: `${Math.min(100, (ready / 8) * 100)}%` }} /><span>{ready} / 8 stories ready</span></div>
      <div className="mt-tabs" role="tablist">{TABS.map(([v, l]) => <button key={v} role="tab" aria-selected={tab === v} className={tab === v ? 'on' : ''} onClick={() => pick(v)}>{l}</button>)}</div>
      <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>{tab === 'how' ? <How /> : tab === 'compare' ? <Compare /> : tab === 'stories' ? <Stories stories={stories} setStories={setStories} /> : tab === 'companies' ? <Companies /> : <Practice stories={stories} />}</motion.div>
    </section>
  );
}
