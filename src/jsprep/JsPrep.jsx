import { useCallback, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { LESSONS, BY_ID, JCATS, PRACTICE, PUZZLES, QBANK, CHEAT, PLAN } from './content/index.js';
import { runCode } from './run.js';
import { EventLoopLab, DebounceLab, BubbleLab, ProtoLab } from './demos.jsx';
import '../playbook/playbook.css';
import '../patterns/patterns.css';
import './jsprep.css';
import { getParam, replaceItem } from '../nav/routes.js';
import { LessonTitle, PageTitle } from '../components/Heading.jsx';
import LessonList from '../components/LessonList.jsx';

/* inline formatter: **bold**, `code`, *italic* */
function rich(text) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g).map((p, i) => {
    if (p.startsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith('`')) return <code key={i}>{p.slice(1, -1)}</code>;
    if (p.startsWith('*') && p.length > 2) return <em key={i}>{p.slice(1, -1)}</em>;
    return p;
  });
}
const pad = (n) => String(n).padStart(2, '0');
const PRACTICE_IDS = PRACTICE.map((p) => p.id);
const DEMOS = { eventloop: EventLoopLab, debounce: DebounceLab, bubble: BubbleLab, proto: ProtoLab };

function readId() {
  try {
    const p = getParam('j');
    return BY_ID[p] || PRACTICE_IDS.includes(p) ? p : LESSONS[0].id;
  } catch { return LESSONS[0].id; }
}

/* A code sample. Samples with `out` can be run live in the browser; Node-only samples show recorded output. */
function Code({ code }) {
  const [copied, setCopied] = useState(false);
  const [res, setRes] = useState(null); // null | 'running' | string
  const copy = async () => {
    try { await navigator.clipboard.writeText(code.src); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* ignore */ }
  };
  const runnable = code.out !== undefined && !code.node;
  const run = async () => { setRes('running'); setRes(await runCode(code.src)); };
  return (
    <div className="pbl-code">
      <div className="pbl-code-head">
        <span>{code.title}</span><em>js</em>
        {runnable && <button className="jp-run" onClick={run} disabled={res === 'running'}>{res === 'running' ? '… running' : '▶ Run'}</button>}
        <button onClick={copy} style={runnable ? { marginLeft: 0 } : undefined}>{copied ? '✓ copied' : 'Copy'}</button>
      </div>
      <pre><code>{code.src}</code></pre>
      {runnable && res !== null && res !== 'running' && (
        <div className="jp-out"><b>Output in your browser</b><pre>{res || '(no output)'}</pre><button onClick={() => setRes(null)}>hide</button></div>
      )}
      {code.node && <div className="jp-out node"><b>Output in Node 22 (needs Node, so it is not run in the browser)</b><pre>{code.out}</pre></div>}
      {code.out === undefined && <div className="jp-out dim"><b>Illustration only</b> This sample needs a real page, server or module system, so it has no Run button.</div>}
    </div>
  );
}

function Lesson({ l, go }) {
  const idx = LESSONS.findIndex((x) => x.id === l.id);
  const prev = LESSONS[idx - 1]; const next = LESSONS[idx + 1];
  const cat = JCATS[l.cat];
  const Demo = l.demo && DEMOS[l.demo];
  return (
    <motion.article key={l.id} className="pbl" style={{ '--cc': cat.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <header className="pbl-head">
        <span className="pbl-num">{pad(l.n)}</span>
        <div>
          <span className="pbl-cat">{cat.icon} {cat.label}</span>
          <LessonTitle>{l.icon} {l.title}</LessonTitle>
          <p className="pbl-tag">{rich(l.tagline)}</p>
        </div>
      </header>

      <section className="pbl-callout"><b>🎤 What interviewers are after</b><p>{rich(l.ask)}</p></section>

      <section className="pbl-sec">
        <h3><span>💡</span> {l.cat === 'machine' || l.cat === 'dsa' ? 'The approach' : 'The idea'}</h3>
        <div className="pbl-prose">{l.idea.map((t, i) => <p key={i}>{rich(t)}</p>)}</div>
      </section>

      {Demo && <section className="pbl-sec"><h3><span>🎮</span> Try it</h3><Demo /></section>}

      <section className="pbl-sec">
        <h3><span>⌨️</span> {l.cat === 'machine' || l.cat === 'dsa' ? 'Solution & tests' : 'Code'}</h3>
        <div className="jp-codes">{l.codes.map((c, i) => <Code key={i} code={c} />)}</div>
      </section>

      <section className="pbl-sec pbl-two">
        <div className="pbl-box watch"><h4>⚠️ Traps & gotchas</h4><ul>{l.traps.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
        <div className="pbl-box use">
          <h4>❓ Likely questions</h4>
          <div className="jp-qa">
            {l.qa.map((x) => (
              <details key={x.q}><summary>{rich(x.q)}</summary><p>{rich(x.a)}</p></details>
            ))}
          </div>
        </div>
      </section>

      <section className="pbl-sec">
        <h3><span>🔗</span> Related</h3>
        <div className="dp-related">{l.related.map((r) => BY_ID[r] && <button key={r} onClick={() => go(r)}>{BY_ID[r].icon} {BY_ID[r].title}</button>)}</div>
      </section>

      <nav className="pbl-nav">
        {prev ? <button onClick={() => go(prev.id)}><small>← Previous</small><b>{pad(prev.n)} · {prev.title}</b></button> : <span />}
        {next ? <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{pad(next.n)} · {next.title}</b></button> : <button className="next" onClick={() => go('puzzles')}><small>Next →</small><b>🧪 Output puzzles</b></button>}
      </nav>
    </motion.article>
  );
}

/* ───────── Practice pages ───────── */
function Puzzles() {
  const tags = useMemo(() => [...new Set(PUZZLES.map((p) => p.tag))], []);
  const [tag, setTag] = useState('all');
  const [open, setOpen] = useState({});
  const [ran, setRan] = useState({});
  const list = PUZZLES.map((p, i) => ({ ...p, i })).filter((p) => tag === 'all' || p.tag === tag);
  const run = async (p) => {
    setRan((r) => ({ ...r, [p.i]: '…' }));
    const o = await runCode(p.code);
    setRan((r) => ({ ...r, [p.i]: o }));
  };
  return (
    <motion.article className="pbl" style={{ '--cc': '#ff7a59' }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      <header className="pbl-head"><span className="pbl-num">🧪</span><div><span className="pbl-cat">Practice</span><h2>What does this print?</h2><p className="pbl-tag">{PUZZLES.length} output puzzles. Predict first, then reveal. Every answer is checked against real Node.</p></div></header>
      <div className="jp-chips">
        <button className={tag === 'all' ? 'on' : ''} onClick={() => setTag('all')}>All ({PUZZLES.length})</button>
        {tags.map((t) => <button key={t} className={tag === t ? 'on' : ''} onClick={() => setTag(t)}>{t} ({PUZZLES.filter((p) => p.tag === t).length})</button>)}
      </div>
      <div className="jp-puzzles">
        {list.map((p) => (
          <div key={p.i} className="jp-puzzle">
            <div className="jp-puzzle-h"><span>#{p.i + 1}</span><em>{p.tag}</em></div>
            <pre><code>{p.code}</code></pre>
            <div className="jp-ctrls">
              <button className="primary" onClick={() => setOpen((o) => ({ ...o, [p.i]: !o[p.i] }))}>{open[p.i] ? 'Hide answer' : 'Reveal answer'}</button>
              <button onClick={() => run(p)}>▶ Run it</button>
            </div>
            {open[p.i] && (
              <div className="jp-ans">
                <b>Output</b><pre>{p.out}</pre>
                <p>{rich(p.why)}</p>
              </div>
            )}
            {ran[p.i] !== undefined && <div className="jp-out"><b>Your browser printed</b><pre>{ran[p.i] || '(no output)'}</pre></div>}
          </div>
        ))}
      </div>
    </motion.article>
  );
}

function QBank({ go }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const t = q.trim().toLowerCase();
  const items = QBANK.filter((x) => (cat === 'all' || x.cat === cat) && (!t || `${x.q} ${x.a}`.toLowerCase().includes(t)));
  return (
    <motion.article className="pbl" style={{ '--cc': '#4cc9f0' }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      <header className="pbl-head"><span className="pbl-num">❓</span><div><span className="pbl-cat">Practice</span><h2>Question bank</h2><p className="pbl-tag">{QBANK.length} interview questions with model answers. Cover the answer, say it out loud, then compare.</p></div></header>
      <div className="dp-search"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search questions… (try “closure”, “CORS”, “promise”)" aria-label="Search questions" /></div>
      <div className="jp-chips">
        <button className={cat === 'all' ? 'on' : ''} onClick={() => setCat('all')}>All</button>
        {Object.values(JCATS).map((c) => <button key={c.id} className={cat === c.id ? 'on' : ''} onClick={() => setCat(c.id)}>{c.icon} {c.label.slice(4)}</button>)}
      </div>
      <p className="dp-sub">{items.length} question{items.length === 1 ? '' : 's'}</p>
      <div className="jp-qa big">
        {items.map((x) => (
          <details key={`${x.lesson}-${x.q}`}>
            <summary>{rich(x.q)}</summary>
            <p>{rich(x.a)}</p>
            <button className="jp-link" onClick={() => go(x.lesson)}>Open lesson: {BY_ID[x.lesson].title} →</button>
          </details>
        ))}
        {!items.length && <p className="dp-none">No question matches.</p>}
      </div>
    </motion.article>
  );
}

function Cheat() {
  return (
    <motion.article className="pbl" style={{ '--cc': '#3ddc84' }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      <header className="pbl-head"><span className="pbl-num">📝</span><div><span className="pbl-cat">Practice</span><h2>One-page cheat sheet</h2><p className="pbl-tag">Skim this the night before.</p></div></header>
      <div className="jp-cheat">
        {CHEAT.map((s) => (
          <div key={s.t}><h4>{s.icon} {s.t}</h4><ul>{s.items.map((x, i) => <li key={i}>{rich(x)}</li>)}</ul></div>
        ))}
      </div>
    </motion.article>
  );
}

export default function JsPrep() {
  const [id, setId] = useState(readId);
  const [q, setQ] = useState('');

  const go = useCallback((to) => {
    setId(to);
    try {
      replaceItem('jsprep', to);
    } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('jsprep-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

  const groups = useMemo(() => {
    const t = q.trim().toLowerCase();
    return Object.values(JCATS).map((c) => ({
      ...c,
      items: LESSONS.filter((l) => l.cat === c.id && (!t || `${l.title} ${l.tagline} ${l.ask}`.toLowerCase().includes(t))),
    }));
  }, [q]);

  return (
    <>
      <section id="jsprep" className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🟨 JavaScript Interview Prep</span>
          <PageTitle>{LESSONS.length} lessons, {PUZZLES.length} output puzzles and {QBANK.length} questions for full-stack JavaScript interviews</PageTitle>
          <p>From <b>closures and the event loop</b> to <b>CORS, Node streams, live-coding utilities and coding problems</b>. Each lesson says what interviewers are after, explains the idea, gives <b>runnable code</b>, lists the traps and ends with the questions you will actually be asked. Every code sample and answer is verified against a real JavaScript engine.</p>
        </motion.div>

        <div className="dp-intro">
          <div className="dp-card">
            <h3>🧭 How JavaScript interviews are usually shaped</h3>
            <ul>
              <li><b>Concept round:</b> closures, <code>this</code>, prototypes, the event loop, promises.</li>
              <li><b>Output prediction:</b> "what does this print?" with hoisting, timers and promises.</li>
              <li><b>Machine coding:</b> write debounce, <code>Promise.all</code>, deep clone, LRU on the spot.</li>
              <li><b>Coding problems:</b> strings, sliding window, heaps, intervals, graphs, dynamic programming.</li>
              <li><b>Full-stack:</b> CORS, storage and auth, rendering performance, Node concurrency.</li>
            </ul>
          </div>
          <div className="dp-card">
            <h3>📅 A 2-week plan</h3>
            <ul className="jp-plan">{PLAN.map((p) => <li key={p.w}><b>{p.w}</b> {p.t}<small>{rich(p.d)}</small></li>)}</ul>
          </div>
        </div>

        <h3 className="dp-h">📚 All lessons</h3>
        <div className="dp-search"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search lessons… (try “closure”, “CORS”, “promise”)" aria-label="Search lessons" /></div>
        <LessonList count={LESSONS.length} noun="lessons">
          {groups.map((g) => (
            <div key={g.id} className="pb-cat" style={{ '--cc': g.color }}>
              <h3>{g.icon} {g.label}</h3>
              <p>{g.blurb}</p>
              <ul>
                {g.items.map((l) => <li key={l.id}><button className={l.id === id ? 'on' : ''} onClick={() => go(l.id)}><span>{pad(l.n)}</span>{l.title}</button></li>)}
                {!g.items.length && <li className="dp-none">No match</li>}
              </ul>
            </div>
          ))}
          <div className="pb-cat" style={{ '--cc': '#ff5d8f' }}>
            <h3>🎯 7 · Practice</h3>
            <p>Test yourself, then revise.</p>
            <ul>{PRACTICE.map((p) => <li key={p.id}><button className={p.id === id ? 'on' : ''} onClick={() => go(p.id)}><span>{p.icon}</span>{p.title}</button></li>)}</ul>
          </div>
        </LessonList>
      </section>

      <section id="jsprep-top" className="section pb-layout">
        <aside className="pb-index" aria-label="JavaScript lessons">
          {groups.map((g) => (
            <div key={g.id} style={{ '--cc': g.color }}>
              <small>{g.icon} {g.label}</small>
              {g.items.map((l) => <button key={l.id} className={l.id === id ? 'on' : ''} onClick={() => go(l.id)} title={l.title}><span>{pad(l.n)}</span><b>{l.title}</b></button>)}
            </div>
          ))}
          <div style={{ '--cc': '#ff5d8f' }}>
            <small>🎯 7 · Practice</small>
            {PRACTICE.map((p) => <button key={p.id} className={p.id === id ? 'on' : ''} onClick={() => go(p.id)}><span>{p.icon}</span><b>{p.title}</b></button>)}
          </div>
        </aside>
        {id === 'puzzles' ? <Puzzles /> : id === 'qbank' ? <QBank go={go} /> : id === 'cheat' ? <Cheat /> : <Lesson l={BY_ID[id]} go={go} />}
      </section>
    </>
  );
}
