import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { rich, Code } from '../playbook/text.jsx';
import { Refs } from '../Refs.jsx';
import { QUESTIONS, QCATS, Q_BY_ID, show } from './questions/index.js';
import { GUIDES, GCATS, G_BY_ID } from './guides.js';
import { OOD, OOD_STEPS } from './ood.js';
import { STEPS, QUALITIES, MISTAKES, LEVELS, ROADMAPS, CARDS } from './method.js';
import '../playbook/playbook.css';
import '../patterns/patterns.css';
import './interview.css';

const TABS = [
  { id: 'framework', icon: '🧭', name: 'The method' },
  { id: 'questions', icon: '🎯', name: `${QUESTIONS.length} design questions` },
  { id: 'guides', icon: '⚖️', name: 'X or Y?' },
  { id: 'ood', icon: '🧩', name: 'Object design' },
  { id: 'roadmaps', icon: '🗓️', name: 'Study plans' },
  { id: 'flashcards', icon: '🃏', name: 'Flashcards' },
];

const store = (key) => ({
  load: () => { try { const v = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } },
  save: (v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* ignore */ } },
});
const DONE = store('scalelab.interview.done');
const KNOWN = store('scalelab.interview.cards');
const pad = (n) => String(n).padStart(2, '0');
const readUrl = () => { try { const u = new URLSearchParams(location.search); return { tab: TABS.some((t) => t.id === u.get('tab')) ? u.get('tab') : 'framework', id: u.get('id') }; } catch { return { tab: 'framework', id: null }; } };
const writeUrl = (tab, id) => { try { const u = new URL(location.href); u.search = ''; u.searchParams.set('ep', 'interview'); u.searchParams.set('tab', tab); if (id) u.searchParams.set('id', id); history.replaceState(null, '', u); } catch { /* ignore */ } };
const toTop = (id) => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
const stars = (n) => '●'.repeat(n) + '○'.repeat(3 - n);
const LEVEL = ['', 'Easier', 'Medium', 'Hard'];

/* ---------- the method ---------- */
function Timer() {
  const [end, setEnd] = useState(null); const [left, setLeft] = useState(45 * 60); const on = end !== null; const total = 45 * 60;
  useEffect(() => { if (!on) return undefined; const id = setInterval(() => { const l = Math.max(0, Math.round((end - Date.now()) / 1000)); setLeft(l); if (!l) setEnd(null); }, 250); return () => clearInterval(id); }, [on, end]);
  const gone = (total - left) / 60; let acc = 0; const now = STEPS.findIndex((s) => { acc += s.min; return gone < acc; }); const cur = now < 0 ? STEPS.length - 1 : now;
  return (
    <div className="iv-timer">
      <div className="iv-clock" role="timer" aria-label="Time left"><b>{pad(Math.floor(left / 60))}:{pad(left % 60)}</b><small>{!left ? 'Time is up. Did you sum up?' : gone > 0 ? `Now: ${STEPS[cur].icon} ${STEPS[cur].t}` : '45 minutes, like the real one'}</small></div>
      <div className="iv-bar">{STEPS.map((s, i) => { const from = STEPS.slice(0, i).reduce((a, x) => a + x.min, 0); const f = Math.max(0, Math.min(1, (gone - from) / s.min)); return <div key={s.id} style={{ flex: s.min }} className={i === cur && gone > 0 && left ? 'on' : ''}><i style={{ width: `${f * 100}%` }} /><span>{s.icon}<em> {s.min}</em></span></div>; })}</div>
      <div className="pb-row"><button className="pb-btn primary" onClick={() => (on ? setEnd(null) : setEnd(Date.now() + (left || total) * 1000))}>{on ? 'Pause' : gone > 0 && left ? 'Continue' : 'Start the clock'}</button><button className="pb-btn" onClick={() => { setEnd(null); setLeft(total); }}>Reset</button></div>
    </div>
  );
}

function Framework({ go }) {
  return (
    <>
      <p className="iv-lead">A system design interview is not an exam with one right answer. The interviewer wants to see <b>how you think</b>: do you ask, calculate, decide, and know the price of your decision? These six steps keep you on track.</p>
      <Timer />
      <div className="iv-steps">
        {STEPS.map((s, i) => (
          <article key={s.id} className="iv-step">
            <header><span>{i + 1}</span><h3>{s.icon} {s.t}</h3><em>{s.min} min</em></header>
            <p className="iv-goal">{s.goal}</p>
            <ul>{s.do.map((x) => <li key={x}>{rich(x)}</li>)}</ul>
            <p className="iv-say">{s.say}</p>
            <p className="iv-out"><b>Result:</b> {s.out}</p>
          </article>
        ))}
      </div>

      <h3 className="dp-h">❓ Two kinds of requirements</h3>
      <p className="iv-lead"><b>Functional</b>: what the system does (“post a message”). <b>Non-functional</b>: how well (“visible to everyone within a second”). The second kind decides the design. Always ask for numbers:</p>
      <div className="iv-scroll"><table className="iv-table"><thead><tr><th>Quality</th><th>Ask</th><th>Example of an answer</th></tr></thead><tbody>{QUALITIES.map((r) => <tr key={r[0]}><th scope="row">{r[0]}</th><td>{r[1]}</td><td>{r[2]}</td></tr>)}</tbody></table></div>

      <h3 className="dp-h">⚠️ The nine most common mistakes</h3>
      <div className="dp-anti">{MISTAKES.map(([t, d]) => <div key={t}><b>{t}</b><p>{d}</p></div>)}</div>

      <h3 className="dp-h">🪜 What is expected at each level</h3>
      <div className="iv-levels">{LEVELS.map((l) => <div key={l.t}><h4>{l.icon} {l.t}</h4><p>{l.d}</p><ul>{l.signs.map((x) => <li key={x}>{x}</li>)}</ul></div>)}</div>

      <div className="iv-next"><p>Ready? Take an easy question, start the clock, and talk aloud. Really.</p><div className="pb-row"><button className="pb-btn primary" onClick={() => go('questions', 'url-shortener')}>🔗 Begin with the URL shortener</button><button className="pb-btn" onClick={() => go('roadmaps')}>🗓️ Choose a study plan</button></div></div>
    </>
  );
}

/* ---------- design questions ---------- */
function Part({ icon, title, hint, practice, children }) {
  const [open, setOpen] = useState(false); const shown = !practice || open;
  return (
    <section className="pbl-sec">
      <h3><span>{icon}</span> {title}</h3>
      {shown ? children : <button className="iv-reveal" onClick={() => setOpen(true)}><b>Your turn.</b> {hint} <u>Show my guide’s answer</u></button>}
    </section>
  );
}

function Question({ q, go, done, toggle, practice, setPractice }) {
  const i = q.n - 1; const prev = QUESTIONS[i - 1]; const next = QUESTIONS[i + 1]; const cat = QCATS[q.cat]; const isDone = done.includes(q.id);
  return (
    <motion.article className="pbl" style={{ '--cc': cat.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <header className="pbl-head">
        <span className="pbl-num">{pad(q.n)}</span>
        <div>
          <span className="pbl-cat">{cat.icon} {cat.label} · <span title="Difficulty">{stars(q.level)} {LEVEL[q.level]}</span></span>
          <h2>{q.icon} {q.title}</h2>
          <p className="pbl-tag">{q.ask}</p>
        </div>
      </header>

      <div className="iv-tools">
        <label className="pb-check"><input type="checkbox" checked={practice} onChange={(e) => setPractice(e.target.checked)} /><span className="pb-box" /><span>Practice mode<small>Hides the answers until you have thought about them.</small></span></label>
        <button className={`pb-btn small ${isDone ? 'primary' : ''}`} onClick={() => toggle(q.id)} aria-pressed={isDone}>{isDone ? '✓ Practised' : 'Mark as practised'}</button>
      </div>

      <Part key={`r${q.id}${practice}`} icon="❓" title="What do we need?" hint="Which functions? Which qualities, with numbers?" practice={practice}>
        <div className="pbl-two">
          <div className="pbl-box"><h4>What it does</h4><ul>{q.need.map((x) => <li key={x}>{x}</li>)}</ul></div>
          <div className="pbl-box"><h4>How well</h4><ul>{q.quality.map((x) => <li key={x}>{x}</li>)}</ul></div>
        </div>
      </Part>

      <Part key={`m${q.id}${practice}`} icon="🧮" title="Quick numbers" hint="How many requests per second? How much storage in a year?" practice={practice}>
        <div className="iv-math">{q.math.map((m) => <div key={m.label}><small>{m.label}</small><b>{show(m.value, m.unit)}</b><span>{m.how}</span></div>)}</div>
        <p className="pb-dim small">The starting numbers are assumptions. In an interview, say yours aloud.</p>
      </Part>

      <Part key={`a${q.id}${practice}`} icon="🔌" title="API and data" hint="Which calls? Which tables, and which key?" practice={practice}>
        <div className="pbl-two">
          <div className="iv-mono"><h4>Calls</h4>{q.api.map((x) => <code key={x}>{x}</code>)}</div>
          <div className="iv-mono"><h4>Data</h4>{q.data.map((x) => <code key={x}>{x}</code>)}</div>
        </div>
      </Part>

      <Part key={`d${q.id}${practice}`} icon="🗺️" title="The design" hint="Draw the boxes on paper and follow one request through them." practice={practice}>
        <div className="iv-flows">{q.flow.map((x) => <div key={x.name} className="iv-flow"><small>{x.name}</small><div>{x.steps.map((s, k) => <span key={k}>{s}</span>)}</div></div>)}</div>
        <div className="pbl-prose">{q.design.map((x, k) => <p key={k}>{rich(x)}</p>)}</div>
      </Part>

      <Part key={`e${q.id}${practice}`} icon="🔬" title="Going deeper" hint="Where is the hard part? What breaks first?" practice={practice}>
        <div className="pbl-terms">{q.deep.map((x) => <div key={x.t}><b>{x.t}</b><p>{rich(x.d)}</p></div>)}</div>
      </Part>

      <Part key={`f${q.id}${practice}`} icon="💬" title="What they ask next" hint={`“${q.follow[0].q}”`} practice={practice}>
        <div className="iv-qa">{q.follow.map((x) => <details key={x.q} open={!practice}><summary>{x.q}</summary><p>{rich(x.a)}</p></details>)}</div>
        <div className="pbl-box watch" style={{ marginTop: 14 }}><h4>🪤 Typical traps</h4><ul>{q.traps.map((x) => <li key={x}>{rich(x)}</li>)}</ul></div>
      </Part>

      <section className="pbl-sec"><h3><span>🔗</span> Learn the parts</h3><Refs list={q.links} /></section>

      <nav className="pbl-nav">
        {prev ? <button onClick={() => go('questions', prev.id)}><small>← Previous</small><b>{pad(prev.n)} · {prev.title}</b></button> : <span />}
        {next ? <button className="next" onClick={() => go('questions', next.id)}><small>Next →</small><b>{pad(next.n)} · {next.title}</b></button> : <span />}
      </nav>
    </motion.article>
  );
}

function Questions({ id, go }) {
  const [text, setText] = useState(''); const [level, setLevel] = useState(0); const [done, setDone] = useState(DONE.load); const [practice, setPractice] = useState(false);
  const toggle = (x) => setDone((d) => { const n = d.includes(x) ? d.filter((y) => y !== x) : [...d, x]; DONE.save(n); return n; });
  const groups = useMemo(() => { const t = text.trim().toLowerCase(); return Object.values(QCATS).map((c) => ({ ...c, items: QUESTIONS.filter((q) => q.cat === c.id && (!level || q.level === level) && (!t || `${q.title} ${q.ask} ${q.need.join(' ')}`.toLowerCase().includes(t))) })); }, [text, level]);
  const q = Q_BY_ID[id] || QUESTIONS[0]; const count = done.filter((x) => Q_BY_ID[x]).length;
  return (
    <>
      <p className="iv-lead">Each question is worked out from the requirements to the follow-up questions. The estimates, the drawing and the decisions are <b>one good solution</b>, not the only one. Seven more are full case studies that you can break yourself:</p>
      <Refs list={['case:netflix', 'case:whatsapp', 'case:uber', 'case:youtube', 'case:instagram', 'case:booking', 'case:phonepe']} />
      <div className="pb-progress" role="progressbar" aria-label="Questions practised" aria-valuenow={count} aria-valuemin={0} aria-valuemax={QUESTIONS.length} style={{ marginTop: 20 }}><i style={{ width: `${(count / QUESTIONS.length) * 100}%` }} /><span>{count} / {QUESTIONS.length} practised</span></div>
      <div className="iv-filter">
        <div className="dp-search"><input value={text} onChange={(e) => setText(e.target.value)} placeholder="Search questions… (try “chat”, “booking”, “AI”)" aria-label="Search questions" /></div>
        <div className="pb-seg" role="group" aria-label="Difficulty">{[[0, 'All'], [1, 'Easier'], [2, 'Medium'], [3, 'Hard']].map(([v, l]) => <button key={v} className={level === v ? 'on' : ''} aria-pressed={level === v} onClick={() => setLevel(v)}>{l}</button>)}</div>
      </div>
      <div className="pb-overview">
        {groups.filter((g) => g.items.length).map((g) => (
          <div key={g.id} className="pb-cat" style={{ '--cc': g.color }}>
            <h3>{g.icon} {g.label}</h3><p>{g.blurb}</p>
            <ul>{g.items.map((x) => <li key={x.id}><button className={x.id === q.id ? 'on' : ''} onClick={() => go('questions', x.id)}><span>{pad(x.n)}</span>{x.title}{done.includes(x.id) && <em>✓</em>}</button></li>)}</ul>
          </div>
        ))}
      </div>
      {!groups.some((g) => g.items.length) && <p className="iv-lead">No question matches. Try another word.</p>}
      <div id="iv-top" className="pb-layout iv-layout">
        <aside className="pb-index" aria-label="Questions">{Object.values(QCATS).map((g) => <div key={g.id} style={{ '--cc': g.color }}><small>{g.icon} {g.label}</small>{QUESTIONS.filter((x) => x.cat === g.id).map((x) => <button key={x.id} className={x.id === q.id ? 'on' : ''} onClick={() => go('questions', x.id)} title={x.title}><span>{pad(x.n)}</span><b>{x.title}</b>{done.includes(x.id) && <em>✓</em>}</button>)}</div>)}</aside>
        <Question key={q.id} q={q} go={go} done={done} toggle={toggle} practice={practice} setPractice={setPractice} />
      </div>
    </>
  );
}

/* ---------- decision guides ---------- */
function Guides({ id, go }) {
  const g = G_BY_ID[id] || GUIDES[0];
  return (
    <>
      <p className="iv-lead">“Why this and not that?” is the question behind every follow-up. Say your choice, the reason, and the price.</p>
      <div className="pb-overview">
        {Object.entries(GCATS).map(([c, l]) => <div key={c} className="pb-cat"><h3>{l}</h3><ul style={{ marginTop: 10 }}>{GUIDES.filter((x) => x.cat === c).map((x) => <li key={x.id}><button className={x.id === g.id ? 'on' : ''} onClick={() => go('guides', x.id)}>{x.icon} {x.title}</button></li>)}</ul></div>)}
      </div>
      <motion.article id="iv-top" key={g.id} className="pbl iv-guide" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
        <header className="pbl-head"><div><span className="pbl-cat">{GCATS[g.cat]}</span><h2>{g.icon} {g.title}</h2></div></header>
        <section className="pbl-callout"><b>In one sentence</b><p>{rich(g.short)}</p></section>
        <div className="iv-scroll" tabIndex={0} role="region" aria-label="Comparison table"><table className="iv-table"><thead><tr><th aria-label="Aspect" />{g.opts.map((o) => <th key={o}>{o}</th>)}</tr></thead><tbody>{g.rows.map((r) => <tr key={r[0]}><th scope="row">{r[0]}</th>{r.slice(1).map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody></table></div>
        <section className="pbl-sec"><h3><span>👉</span> So which one?</h3><div className="iv-pick">{g.pick.map(([a, b]) => <div key={a}><p>{a}</p><b>{b}</b></div>)}</div></section>
        <p className="iv-trap"><b>🪤 Trap.</b> {g.trap}</p>
        <section className="pbl-sec"><h3><span>🔗</span> Learn the parts</h3><Refs list={g.links} /></section>
      </motion.article>
    </>
  );
}

/* ---------- object design ---------- */
function Ood({ id, go }) {
  const o = OOD.find((x) => x.id === id) || OOD[0];
  return (
    <>
      <p className="iv-lead">Here you design <b>classes</b>, not servers. Good designs have few classes with clear jobs, and a new rule changes only one of them.</p>
      <ol className="pbl-steps" style={{ marginBottom: 24 }}>{OOD_STEPS.map(([t, d], i) => <li key={t}><span>{i + 1}</span><div><b>{t}</b><p>{d}</p></div></li>)}</ol>
      <div className="pb-overview"><div className="pb-cat iv-wide"><h3>🧩 Seven classics, with code that runs</h3><ul style={{ marginTop: 10 }}>{OOD.map((x) => <li key={x.id}><button className={x.id === o.id ? 'on' : ''} onClick={() => go('ood', x.id)}>{x.icon} {x.title}</button></li>)}</ul></div></div>
      <motion.article id="iv-top" key={o.id} className="pbl iv-guide" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
        <header className="pbl-head"><div><h2>{o.icon} {o.title}</h2><p className="pbl-tag">{o.ask}</p></div></header>
        <section className="pbl-sec"><h3><span>🧱</span> The classes</h3><div className="iv-mono">{o.classes.map((c) => <code key={c}>{c}</code>)}</div></section>
        <section className="pbl-sec"><h3><span>💡</span> The decisions</h3><div className="pbl-prose">{o.decide.map((d) => <p key={d}>{rich(d)}</p>)}</div></section>
        <section className="pbl-sec"><h3><span>⌨️</span> The code</h3><Code code={{ title: o.title, lang: 'js', src: o.code }} /></section>
        <section className="pbl-sec"><h3><span>💬</span> What they ask next</h3><div className="pbl-box"><ul>{o.follow.map((x) => <li key={x}>{rich(x)}</li>)}</ul></div></section>
        <section className="pbl-sec"><h3><span>🔗</span> Related</h3><Refs list={o.links} /></section>
      </motion.article>
    </>
  );
}

/* ---------- study plans ---------- */
function Roadmaps() {
  const [id, setId] = useState('week'); const r = ROADMAPS.find((x) => x.id === id);
  return (
    <>
      <p className="iv-lead">How much time do you have? Reading alone does not help much: play with the simulators, and explain each topic aloud in your own words.</p>
      <div className="iv-plans" role="group" aria-label="Time available">{ROADMAPS.map((x) => <button key={x.id} className={x.id === id ? 'on' : ''} aria-pressed={x.id === id} onClick={() => setId(x.id)}><span>{x.icon}</span><b>{x.t}</b><small>{x.who}</small></button>)}</div>
      <ol className="iv-road">{r.weeks.map(([t, refs]) => <li key={t}><h4>{t}</h4><Refs list={refs} /></li>)}</ol>
    </>
  );
}

/* ---------- flashcards ---------- */
const GROUPS = ['All', ...new Set(CARDS.map((c) => c[0]))];
function Flashcards() {
  const [group, setGroup] = useState('All'); const [known, setKnown] = useState(KNOWN.load); const [at, setAt] = useState(0); const [open, setOpen] = useState(false); const [all, setAll] = useState(false);
  const inGroup = CARDS.filter((c) => group === 'All' || c[0] === group); const deck = all ? inGroup : inGroup.filter((c) => !known.includes(c[1])); const c = deck[at % Math.max(1, deck.length)];
  const step = (d) => { setOpen(false); setAt((a) => (a + d + deck.length) % Math.max(1, deck.length)); };
  const mark = (yes) => { const n = yes ? [...new Set([...known, c[1]])] : known.filter((x) => x !== c[1]); setKnown(n); KNOWN.save(n); setOpen(false); const stays = all || !yes; setAt((a) => (stays ? (a + 1) % deck.length : a % Math.max(1, deck.length - 1))); };
  const got = inGroup.filter((x) => known.includes(x[1])).length;
  return (
    <>
      <p className="iv-lead">Answer aloud first, then turn the card. Cards you know disappear until you bring them back.</p>
      <div className="iv-filter"><div className="pb-seg" role="group" aria-label="Topic">{GROUPS.map((x) => <button key={x} className={group === x ? 'on' : ''} aria-pressed={group === x} onClick={() => { setGroup(x); setAt(0); setOpen(false); }}>{x}</button>)}</div></div>
      <div className="pb-progress" role="progressbar" aria-label="Cards known" aria-valuenow={got} aria-valuemin={0} aria-valuemax={inGroup.length}><i style={{ width: `${(got / inGroup.length) * 100}%` }} /><span>{got} / {inGroup.length} known</span></div>
      {c ? (
        <div className="iv-card">
          <button className={open ? 'open' : ''} onClick={() => setOpen(!open)} aria-expanded={open}><small>{c[0]}</small><b>{c[1]}</b>{open ? <p>{c[2]}</p> : <em>Tap to see the answer</em>}</button>
          <div className="pb-row"><button className="pb-btn" onClick={() => step(-1)} aria-label="Previous card">←</button><button className="pb-btn danger" disabled={!open} onClick={() => mark(false)}>Again</button><button className="pb-btn primary" disabled={!open} onClick={() => mark(true)}>I knew it</button><button className="pb-btn" onClick={() => step(1)} aria-label="Next card">→</button></div>
          {open && <Refs list={[c[3]]} />}
        </div>
      ) : <div className="iv-card"><p className="iv-lead">🎉 You know all of these.</p></div>}
      <div className="pb-row" style={{ justifyContent: 'center' }}><button className="pb-btn small" onClick={() => { setAll(!all); setAt(0); setOpen(false); }}>{all ? 'Hide the ones I know' : 'Show all cards'}</button><button className="pb-btn small" onClick={() => { setKnown([]); KNOWN.save([]); setAt(0); setOpen(false); }}>Start over</button></div>
    </>
  );
}

export default function Interview() {
  const [at, setAt] = useState(readUrl);
  const go = useCallback((tab, id = null) => { setAt({ tab, id }); writeUrl(tab, id); toTop(id ? 'iv-top' : 'iv-tabs'); }, []);
  useEffect(() => { if (at.id) document.getElementById('iv-top')?.scrollIntoView({ behavior: 'instant' }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section id="interview" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">🎯 Interview Prep</span>
        <h2>Practise designing whole systems</h2>
        <p>A clear method, {QUESTIONS.length} worked-out design questions, {GUIDES.length} decision guides, object-oriented design with running code, study plans and flashcards.</p>
      </motion.div>
      <nav id="iv-tabs" className="iv-tabs" aria-label="Interview sections">{TABS.map((t) => <button key={t.id} className={at.tab === t.id ? 'on' : ''} aria-current={at.tab === t.id} onClick={() => go(t.id)}>{t.icon} {t.name}</button>)}</nav>
      {at.tab === 'framework' && <Framework go={go} />}
      {at.tab === 'questions' && <Questions id={at.id} go={go} />}
      {at.tab === 'guides' && <Guides id={at.id} go={go} />}
      {at.tab === 'ood' && <Ood id={at.id} go={go} />}
      {at.tab === 'roadmaps' && <Roadmaps />}
      {at.tab === 'flashcards' && <Flashcards />}
    </section>
  );
}
