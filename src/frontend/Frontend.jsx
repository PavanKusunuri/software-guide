import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { rich, Code } from '../playbook/Playbook.jsx';
import { FE_LESSONS, FE_CATS, QUESTIONS, shuffle } from './content.js';
import { EventLoopDemo, ClosureDemo, ThisDemo, ProtoDemo, PromiseDemo, CopyDemo, DebounceDemo, TypeDemo } from './demosJs.jsx';
import { KeysDemo, StateDemo, EffectDemo, MemoDemo, ContextDemo, HooksDemo, VirtualDemo, SsrDemo } from './demosReact.jsx';
import './frontend.css';

const DEMOS = {
  'event-loop': EventLoopDemo, closures: ClosureDemo, this: ThisDemo, prototypes: ProtoDemo, promises: PromiseDemo, references: CopyDemo, debounce: DebounceDemo, typescript: TypeDemo,
  rendering: KeysDemo, state: StateDemo, effects: EffectDemo, memo: MemoDemo, context: ContextDemo, hooks: HooksDemo, performance: VirtualDemo, ssr: SsrDemo,
};
const KEY = 'scalelab.frontend.done';
const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } };
const pad = (n) => String(n).padStart(2, '0');
const GROUPS = Object.values(FE_CATS).map((c) => ({ ...c, items: FE_LESSONS.filter((l) => l.cat === c.id) }));
const params = () => new URLSearchParams(location.search);
const readTopic = () => { const t = params().get('t'); return (FE_LESSONS.find((l) => l.id === t || String(l.n) === t) || FE_LESSONS[0]).id; };
const setUrl = (t) => { try { const u = new URL(location.href); u.searchParams.set('ep', 'frontend'); u.searchParams.set('t', t); history.replaceState(null, '', u); } catch { /* ignore */ } };

/* Counts down from `secs`. Give it a new key to restart it. */
function Timer({ secs, onEnd }) {
  const [left, setLeft] = useState(secs);
  const end = useRef(Date.now() + secs * 1000);
  const cb = useRef(onEnd); cb.current = onEnd;
  useEffect(() => {
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((end.current - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) { clearInterval(t); cb.current?.(); }
    }, 250);
    return () => clearInterval(t);
  }, []);
  return <span className={`fe-timer ${left <= 10 ? 'low' : ''}`} role="timer">⏱ {Math.floor(left / 60)}:{pad(left % 60)}</span>;
}

function SayIt({ lesson }) {
  const [on, setOn] = useState(false);
  const [show, setShow] = useState(false);
  return (
    <div className="fe-say-box">
      <p className="pbl-q">“{rich(lesson.ask)}”</p>
      <p className="fe-small">Answer out loud before you look. Aim for about a minute: the rule, one example, one trade-off.</p>
      <div className="pb-row">
        {!show && !on && <button className="pb-btn" onClick={() => setOn(true)}>Start 60 s timer</button>}
        {on && !show && <Timer secs={60} />}
        <button className="pb-btn primary" aria-expanded={show} onClick={() => { setShow(!show); setOn(false); }}>{show ? 'Hide answer' : 'Show a strong answer'}</button>
      </div>
      {show && <blockquote>{rich(lesson.answer)}</blockquote>}
    </div>
  );
}

function Challenge({ c }) {
  const [hint, setHint] = useState(false);
  const [show, setShow] = useState(false);
  return (
    <div className="fe-say-box">
      <p className="pbl-q">{rich(c.q)}</p>
      <p className="fe-small">Try it in your own editor for 15 minutes first. Say your plan before you type.</p>
      <div className="pb-row">
        {!hint && !show && <button className="pb-btn" onClick={() => setHint(true)}>Hint</button>}
        <button className="pb-btn primary" aria-expanded={show} onClick={() => setShow(!show)}>{show ? 'Hide solution' : 'Show solution'}</button>
      </div>
      {hint && !show && <p className="pb-note">{rich(c.hint)}</p>}
      {show && <><Code code={{ title: 'One good solution', lang: c.lang, src: c.src }} /><p className="pbl-real"><b>Say this too.</b> {rich(c.note)}</p></>}
    </div>
  );
}

/* One attempt per question, options shuffled, every option explained. Passing needs all correct. */
const deal = (quiz) => quiz.map((q) => ({ ...q, options: shuffle(q.options.map(([text, why], i) => ({ text, why, ok: i === 0 }))) }));
function FeQuiz({ lesson, passed, onPass }) {
  const [qs, setQs] = useState(() => deal(lesson.quiz));
  const [picked, setPicked] = useState({});
  const answered = Object.keys(picked).length;
  const right = qs.filter((q, i) => q.options[picked[i]]?.ok).length;
  const choose = (qi, oi) => {
    if (picked[qi] != null) return;
    const next = { ...picked, [qi]: oi };
    setPicked(next);
    if (qs.every((q, i) => q.options[next[i]]?.ok)) onPass(lesson.id);
  };
  return (
    <div className="pbl-quiz">
      {qs.map((q, qi) => {
        const done = picked[qi] != null;
        return (
          <div key={q.q} className="fe-q">
            <p className="pbl-q">{qi + 1}. {rich(q.q)}</p>
            <div className="pbl-opts">
              {q.options.map((o, oi) => (
                <button key={o.text} className={`pbl-opt ${done ? (o.ok ? 'right' : picked[qi] === oi ? 'wrong' : 'seen') : ''}`} aria-disabled={done} onClick={() => choose(qi, oi)}>
                  <span>{done ? (o.ok ? '✓' : '✕') : 'ABCD'[oi]}</span><i className="pbl-opt-t">{rich(o.text)}{done && <small>{rich(o.why)}</small>}</i>
                </button>
              ))}
            </div>
          </div>
        );
      })}
      <div className="pb-row spread" aria-live="polite">
        <p className="pbl-why ok">{answered === qs.length ? (right === qs.length ? '✅ All correct. Lesson done.' : `${right} of ${qs.length} correct. Read the notes, then try again.`) : passed ? '✅ You passed this before.' : ''}</p>
        {answered === qs.length && <button className="pb-btn" onClick={() => { setQs(deal(lesson.quiz)); setPicked({}); }}>Try again</button>}
      </div>
    </div>
  );
}

function Lesson({ lesson, done, onPass, go }) {
  const Demo = DEMOS[lesson.id];
  const idx = FE_LESSONS.indexOf(lesson);
  const prev = FE_LESSONS[idx - 1]; const next = FE_LESSONS[idx + 1];
  const cat = FE_CATS[lesson.cat];
  return (
    <motion.article className="pbl" style={{ '--cc': cat.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <header className="pbl-head">
        <span className="pbl-num">{pad(lesson.n)}</span>
        <div><span className="pbl-cat">{cat.icon} {cat.label}</span><h2>{lesson.icon} {lesson.title}</h2><p className="pbl-tag">{lesson.tagline}</p></div>
      </header>
      <section className="pbl-callout"><b>😖 The problem</b><p>{rich(lesson.problem)}</p></section>
      <section className="pbl-sec">
        <h3><span>🎮</span> Play with it</h3>
        <div className="pbl-demo"><Demo /></div>
        <div className="pbl-try"><b>Try this</b><ol>{lesson.tryIt.map((t) => <li key={t}>{rich(t)}</li>)}</ol></div>
      </section>
      <section className="pbl-sec"><h3><span>💡</span> The idea</h3><div className="pbl-prose">{lesson.idea.map((p) => <p key={p}>{rich(p)}</p>)}</div></section>
      <section className="pbl-sec"><h3><span>⌨️</span> In code</h3><Code code={lesson.code} /></section>
      <section className="pbl-sec"><h3><span>🎤</span> Say it in the interview</h3><SayIt lesson={lesson} /></section>
      <section className="pbl-sec">
        <h3><span>↪️</span> Likely follow-ups</h3>
        <div className="fe-follow">{lesson.follow.map((f) => <details key={f.q}><summary>{rich(f.q)}</summary><p>{rich(f.a)}</p></details>)}</div>
      </section>
      <section className="pbl-sec"><h3><span>⚠️</span> Mistakes interviewers notice</h3><div className="pbl-box watch"><ul>{lesson.mistakes.map((m) => <li key={m}>{rich(m)}</li>)}</ul></div></section>
      <section className="pbl-sec"><h3><span>🛠️</span> Build it live</h3><Challenge c={lesson.challenge} /></section>
      <section className="pbl-sec"><h3><span>🧠</span> Quick check</h3><FeQuiz lesson={lesson} passed={done.includes(lesson.id)} onPass={onPass} /></section>
      <nav className="pbl-nav" aria-label="Lessons">
        {prev ? <button onClick={() => go(prev.id)}><small>← Previous</small><b>{pad(prev.n)} · {prev.title}</b></button> : <span />}
        {next ? <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{pad(next.n)} · {next.title}</b></button> : <button className="next" onClick={() => go('mock')}><small>Next →</small><b>Take a mock round</b></button>}
      </nav>
    </motion.article>
  );
}

const SIZE = 5;
const RATE = [{ v: 'good', l: 'Clear' }, { v: 'shaky', l: 'Shaky' }, { v: 'no', l: 'Could not answer' }];
/* Pick questions from different lessons so a round covers more ground. */
function draw(cat) {
  const seen = new Set();
  return shuffle(QUESTIONS.filter((q) => cat === 'all' || q.lesson.cat === cat)).filter((q) => !seen.has(q.lesson.id) && seen.add(q.lesson.id)).slice(0, SIZE);
}
function Mock({ go }) {
  const [cat, setCat] = useState('all');
  const [round, setRound] = useState(null);
  const [at, setAt] = useState(0);
  const [show, setShow] = useState(false);
  const [marks, setMarks] = useState([]);
  const start = () => { setRound(draw(cat)); setAt(0); setShow(false); setMarks([]); };
  const rate = (v) => { setMarks([...marks, v]); setAt(at + 1); setShow(false); };
  const q = round?.[at];
  const weak = round && !q ? round.filter((_, i) => marks[i] !== 'good') : [];
  return (
    <article className="pbl" style={{ '--cc': 'var(--violet)' }}>
      <header className="pbl-head"><span className="pbl-num">🎤</span><div><span className="pbl-cat">Practice</span><h2>Mock round</h2><p className="pbl-tag">{SIZE} random questions, 90 seconds each. Speak your answer, then rate it honestly.</p></div></header>
      <div className="fe-say-box">
        {!round && <>
          <div className="pb-seg" role="group" aria-label="Topics">{[['all', 'Both'], ['js', 'JavaScript'], ['react', 'React']].map(([v, l]) => <button key={v} className={cat === v ? 'on' : ''} aria-pressed={cat === v} onClick={() => setCat(v)}>{l}</button>)}</div>
          <button className="pb-btn primary" onClick={start}>Start the round</button>
        </>}
        {q && <>
          <div className="pb-row spread"><small className="fe-small">Question {at + 1} of {round.length}</small>{!show && <Timer key={q.id} secs={90} onEnd={() => setShow(true)} />}</div>
          <p className="fe-mockq">{rich(q.q)}</p>
          {!show ? <button className="pb-btn primary" onClick={() => setShow(true)}>I have answered</button> : <>
            <blockquote>{rich(q.a)}</blockquote>
            <p className="fe-small">How was your answer?</p>
            <div className="pb-row">{RATE.map((r) => <button key={r.v} className="pb-btn" onClick={() => rate(r.v)}>{r.l}</button>)}</div>
          </>}
        </>}
        {round && !q && <>
          <p className="fe-mockq">{marks.filter((m) => m === 'good').length} of {round.length} clear answers</p>
          {weak.length ? <><p className="fe-small">Go over these next:</p><ul className="fe-weak">{weak.map((w) => <li key={w.id}><button className="pb-btn" onClick={() => go(w.lesson.id)}>{w.lesson.icon} {w.lesson.title}</button><span>{rich(w.q)}</span></li>)}</ul></> : <p className="fe-small">Strong round. Try again tomorrow with new questions.</p>}
          <button className="pb-btn primary" onClick={() => setRound(null)}>New round</button>
        </>}
      </div>
    </article>
  );
}

export default function Frontend() {
  const [id, setId] = useState(() => (params().get('t') === 'mock' ? 'mock' : readTopic()));
  const [done, setDone] = useState(load);
  const go = useCallback((to) => {
    setId(to); setUrl(to);
    requestAnimationFrame(() => document.getElementById('fe-lesson-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);
  const pass = useCallback((lid) => setDone((d) => { if (d.includes(lid)) return d; const n = [...d, lid]; save(n); return n; }), []);
  useEffect(() => { if (params().get('t')) document.getElementById('fe-lesson-top')?.scrollIntoView(); }, []);
  const lesson = FE_LESSONS.find((l) => l.id === id);
  const passed = FE_LESSONS.filter((l) => done.includes(l.id)).length;
  const item = (l) => <button key={l.id} className={l.id === id ? 'on' : ''} aria-current={l.id === id ? 'page' : undefined} onClick={() => go(l.id)} title={l.title}><span>{pad(l.n)}</span><b>{l.title}</b>{done.includes(l.id) && <em>✓</em>}</button>;
  return (
    <>
      <section id="frontend" className="section pb-intro">
        <div className="section-head">
          <span className="eyebrow">⚛️ JavaScript & React</span>
          <h2>{FE_LESSONS.length} topics that decide the frontend round</h2>
          <p>See it happen in a <b>live demo</b>, practise a <b>spoken answer</b>, prepare for the <b>follow-ups</b>, then <b>build</b> what interviewers ask you to build.</p>
        </div>
        <div className="pb-progress" role="progressbar" aria-label="Lessons passed" aria-valuenow={passed} aria-valuemin={0} aria-valuemax={FE_LESSONS.length}>
          <i style={{ width: `${(passed / FE_LESSONS.length) * 100}%` }} /><span>{passed} / {FE_LESSONS.length} lessons passed</span>
        </div>
        <div className="pb-overview">
          {GROUPS.map((g) => (
            <div key={g.id} className="pb-cat" style={{ '--cc': g.color }}><h3>{g.icon} {g.label}</h3><p>{g.blurb}</p>
              <ul>{g.items.map((l) => <li key={l.id}><button className={l.id === id ? 'on' : ''} onClick={() => go(l.id)}><span>{pad(l.n)}</span>{l.title}{done.includes(l.id) && <em>✓</em>}</button></li>)}</ul>
            </div>
          ))}
          <div className="pb-cat" style={{ '--cc': 'var(--violet)' }}><h3>🎤 Mock round</h3><p>{QUESTIONS.length} questions from these lessons, asked at random with a timer.</p><button className="pb-btn primary" onClick={() => go('mock')}>Practise out loud</button></div>
        </div>
      </section>
      <section id="fe-lesson-top" className="section pb-layout">
        <aside className="pb-index" aria-label="JavaScript and React topics">
          {GROUPS.map((g) => <div key={g.id} style={{ '--cc': g.color }}><small>{g.icon} {g.label}</small>{g.items.map(item)}</div>)}
          <div style={{ '--cc': 'var(--violet)' }}><small>Practice</small><button className={id === 'mock' ? 'on' : ''} onClick={() => go('mock')}><span>🎤</span><b>Mock round</b></button></div>
        </aside>
        {id === 'mock' ? <Mock go={go} /> : <Lesson key={lesson.id} lesson={lesson} done={done} onPass={pass} go={go} />}
      </section>
    </>
  );
}
