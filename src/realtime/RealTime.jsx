import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { rich, Code } from '../playbook/kit.jsx';
import { QUESTIONS, Q_BY_ID, ICATS, RULES } from './content/index.js';
import { getParam, replaceItem } from '../nav/routes.js';
import '../playbook/playbook.css';
import '../patterns/patterns.css';
import './realtime.css';
import { LessonTitle, PageTitle } from '../components/Heading.jsx';
import LessonList from '../components/LessonList.jsx';

const KEY = 'scalelab.realtime.ratings';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } };
const pad = (n) => String(n).padStart(2, '0');
const RATINGS = [
  { id: 'weak', icon: '🔴', label: 'Need to practise' },
  { id: 'ok', icon: '🟡', label: 'Almost there' },
  { id: 'good', icon: '🟢', label: 'I can say it confidently' },
];
const ICON = Object.fromEntries(RATINGS.map((r) => [r.id, r.icon]));
const TARGET = 120; // seconds: a good spoken answer fits in two minutes

function readQuestion() {
  return (Q_BY_ID[getParam('q')] || QUESTIONS[0]).id;
}

/* Mock mode: answer out loud against the clock before the answer is shown */
function MockGate({ onReveal }) {
  const [secs, setSecs] = useState(0);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return undefined;
    const started = Date.now() - secs * 1000;
    const t = setInterval(() => setSecs(Math.floor((Date.now() - started) / 1000)), 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);
  const over = secs > TARGET;
  return (
    <div className="rt-gate">
      <p><b>Your turn.</b> Answer out loud, as if I were sitting in front of you. Aim for less than two minutes.</p>
      <div className={`rt-clock ${over ? 'over' : ''}`} role="timer">{Math.floor(secs / 60)}:{pad(secs % 60)}</div>
      <div className="rt-bar"><i style={{ width: `${Math.min(100, (secs / TARGET) * 100)}%` }} className={over ? 'over' : ''} /></div>
      {over && <p className="rt-over">Over two minutes. In a real interview, stop here and ask “Shall I go deeper into any part?”</p>}
      <div className="rt-gate-btns">
        <button className="pb-btn" onClick={() => setRunning((r) => !r)}>{running ? '⏸ Pause' : secs ? '▶ Continue' : '▶ Start answering'}</button>
        <button className="pb-btn rt-main" onClick={onReveal}>Show the answer</button>
      </div>
    </div>
  );
}

function FollowUp({ f }) {
  return (
    <details className="rt-follow">
      <summary>{rich(f.q)}</summary>
      <p>{rich(f.a)}</p>
    </details>
  );
}

function Answer({ x, rating, onRate }) {
  return (
    <>
      <section className="pbl-sec">
        <h3><span>🗣️</span> {x.own ? 'Sample answer' : 'Say this'}</h3>
        {x.own && <p className="rt-own">⚠️ <b>This is an invented example.</b> Copy its shape, not its facts. Use your own project and your own numbers, because the next question will be about the details.</p>}
        <blockquote className="rt-say">{rich(x.say)}</blockquote>
      </section>

      <section className="pbl-sec">
        <h3><span>🧸</span> In simple words</h3>
        <p className="rt-plain">{rich(x.plain)}</p>
      </section>

      {x.flow && (
        <section className="pbl-sec">
          <h3><span>🧭</span> {x.own ? 'The order to tell it in' : 'The whole thing in one line'}</h3>
          <ol className="rt-flow">{x.flow.map((s) => <li key={s}>{s}</li>)}</ol>
        </section>
      )}

      <section className="pbl-sec">
        <h3><span>🔍</span> {x.own ? 'How to build your answer' : 'The full explanation'}</h3>
        <div className="rt-deep">
          {x.deep.map((d) => <div key={d.t}><h4>{d.t}</h4><p>{rich(d.d)}</p></div>)}
        </div>
      </section>

      {x.real && (
        <section className="pbl-sec">
          <h3><span>📰</span> It really happened</h3>
          <p className="rt-real">{rich(x.real)}</p>
        </section>
      )}

      {x.table && (
        <section className="pbl-sec">
          <h3><span>⚖️</span> Side by side</h3>
          <div className="rt-table" tabIndex={0} role="region" aria-label="Comparison table">
            <table>
              <thead><tr>{x.table.head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
              <tbody>{x.table.rows.map((r) => <tr key={r[0]}>{r.map((c, i) => (i ? <td key={i}>{rich(c)}</td> : <th key={i} scope="row">{rich(c)}</th>))}</tr>)}</tbody>
            </table>
          </div>
        </section>
      )}

      {x.code && (
        <section className="pbl-sec">
          <h3><span>⌨️</span> If they ask you to show it</h3>
          <Code code={x.code} />
        </section>
      )}

      <section className="pbl-sec pbl-two">
        <div className="pbl-box rt-weak"><h4>👎 The answer that loses me</h4><p>{rich(x.weak)}</p></div>
        <div className="pbl-box use"><h4>👍 What makes it a senior answer</h4><p>{rich(x.strong)}</p></div>
      </section>

      {x.prep && (
        <section className="pbl-sec">
          <h3><span>📝</span> Prepare before the interview</h3>
          <ul className="rt-prep">{x.prep.map((p) => <li key={p}>{rich(p)}</li>)}</ul>
        </section>
      )}

      <section className="pbl-sec">
        <h3><span>🎯</span> My next questions</h3>
        <p className="dp-sub rt-sub">Try each one yourself before you open it.</p>
        {x.follow.map((f) => <FollowUp key={f.q} f={f} />)}
      </section>

      <section className="pbl-sec rt-rate">
        <h3><span>🪞</span> Be honest: how did it go?</h3>
        <div>
          {RATINGS.map((r) => (
            <button key={r.id} className={`pb-btn ${rating === r.id ? 'on' : ''}`} aria-pressed={rating === r.id} onClick={() => onRate(r.id)}>{r.icon} {r.label}</button>
          ))}
        </div>
      </section>
    </>
  );
}

function Question({ x, mock, rating, onRate, go }) {
  const [shown, setShown] = useState(false);
  const cat = ICATS[x.cat];
  const prev = QUESTIONS[x.n - 2]; const next = QUESTIONS[x.n];
  return (
    <motion.article className="pbl" style={{ '--cc': cat.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <header className="pbl-head rt-head">
        <span className="pbl-num">{pad(x.n)}</span>
        <div>
          <span className="pbl-cat">{cat.icon} {cat.label}</span>
          <LessonTitle>{x.q}</LessonTitle>
        </div>
      </header>

      {mock && !shown ? <MockGate onReveal={() => setShown(true)} /> : (
        <>
          <section className="pbl-callout"><b>🕵️ What I am really testing</b><p>{rich(x.testing)}</p></section>
          <Answer x={x} rating={rating} onRate={onRate} />
        </>
      )}

      <nav className="pbl-nav" aria-label="Previous and next question">
        {prev ? <button onClick={() => go(prev.id)}><small>← Previous</small><b>{pad(prev.n)} · {prev.short}</b></button> : <span />}
        {next ? <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{pad(next.n)} · {next.short}</b></button> : <span />}
      </nav>
    </motion.article>
  );
}

export default function RealTime() {
  const [id, setId] = useState(readQuestion);
  const [mock, setMock] = useState(false);
  const [ratings, setRatings] = useState(load);
  const [term, setTerm] = useState('');
  const [topic, setTopic] = useState('all');

  const go = useCallback((to) => {
    setId(to);
    replaceItem('realtime', to);
    requestAnimationFrame(() => document.getElementById('realtime-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

  // A shared link opens directly on its question
  useEffect(() => {
    if (Q_BY_ID[getParam('q')]) document.getElementById('realtime-top')?.scrollIntoView();
  }, []);

  const rate = (r) => {
    const n = { ...ratings, [id]: r };
    setRatings(n); save(n);
  };

  // Random pick prefers questions you cannot answer confidently yet
  const askMe = () => {
    const others = QUESTIONS.filter((x) => x.id !== id && (topic === 'all' || x.cat === topic));
    const open = others.filter((x) => ratings[x.id] !== 'good');
    const pool = open.length ? open : others;
    setMock(true);
    go(pool[Math.floor(Math.random() * pool.length)].id);
  };

  const groups = useMemo(() => {
    const t = term.trim().toLowerCase();
    return Object.values(ICATS).filter((c) => topic === 'all' || c.id === topic).map((c) => ({
      ...c,
      items: QUESTIONS.filter((x) => x.cat === c.id && (!t || `${x.short} ${x.q} ${x.say} ${x.deep.map((d) => d.t).join(' ')}`.toLowerCase().includes(t))),
    }));
  }, [term, topic]);

  // Keep the current question visible in the side list (a row on phones) without moving the page
  const listRef = useRef(null);
  useEffect(() => {
    const list = listRef.current; const item = list?.querySelector('.on');
    if (!item) return;
    const a = list.getBoundingClientRect(); const b = item.getBoundingClientRect();
    list.scrollTop += b.top - a.top - (a.height - b.height) / 2;
    list.scrollLeft += b.left - a.left - (a.width - b.width) / 2;
  }, [id, groups]);

  const x = Q_BY_ID[id];
  const good = QUESTIONS.filter((k) => ratings[k.id] === 'good').length;

  return (
    <>
      <section id="realtime" className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🎤 Real-Time Questions</span>
          <PageTitle>{QUESTIONS.length} questions I would ask a full-stack developer with 7 years of experience</PageTitle>
          <p>At this level nobody asks for definitions. You get a <b>situation</b>, and the interviewer watches how you think. Each question shows what is really being tested, an answer you can <b>say out loud</b>, the full explanation behind it, and the follow-up questions that come next.</p>
        </motion.div>

        <div className="dp-principles rt-rules">
          {RULES.map((r, i) => <div key={r.t}><span>{i + 1}</span><div><b>{r.t}</b><p>{r.d}</p></div></div>)}
        </div>

        <div className="rt-topics" role="group" aria-label="Topic">
          <button aria-pressed={topic === 'all'} onClick={() => setTopic('all')}>All topics <small>{QUESTIONS.length}</small></button>
          {Object.values(ICATS).map((c) => (
            <button key={c.id} style={{ '--cc': c.color }} aria-pressed={topic === c.id} onClick={() => setTopic(c.id)}>{c.icon} {c.label} <small>{QUESTIONS.filter((k) => k.cat === c.id).length}</small></button>
          ))}
        </div>

        <div className="rt-tools">
          <div className="pb-seg" role="group" aria-label="Mode">
            <button className={mock ? '' : 'on'} aria-pressed={!mock} onClick={() => setMock(false)}>📖 Study</button>
            <button className={mock ? 'on' : ''} aria-pressed={mock} onClick={() => setMock(true)}>⏱️ Mock interview</button>
          </div>
          <button className="pb-btn rt-main" onClick={askMe}>🎲 {topic === 'all' ? 'Ask me a random question' : `Ask me about ${ICATS[topic].label}`}</button>
          <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search… (try “cache” or “token”)" aria-label="Search questions" />
        </div>
        <p className="rt-mode" aria-live="polite">{mock ? 'Mock interview: answers stay hidden until you have tried it yourself.' : 'Study: all answers are visible.'}</p>

        <div className="pb-progress" role="progressbar" aria-label="Questions you can answer confidently" aria-valuenow={good} aria-valuemin={0} aria-valuemax={QUESTIONS.length}>
          <i style={{ width: `${(good / QUESTIONS.length) * 100}%` }} />
          <span>{good} / {QUESTIONS.length} answered confidently</span>
        </div>

        <LessonList count={QUESTIONS.length} noun="questions">
          {groups.map((g) => (
            <div key={g.id} className="pb-cat" style={{ '--cc': g.color }}>
              <h3>{g.icon} {g.label}</h3>
              <p>{g.blurb}</p>
              <ul>
                {g.items.map((l) => (
                  <li key={l.id}><button className={l.id === id ? 'on' : ''} onClick={() => go(l.id)}><span>{pad(l.n)}</span>{l.short}{ratings[l.id] && <em>{ICON[ratings[l.id]]}</em>}</button></li>
                ))}
                {!g.items.length && <li className="dp-none">No match</li>}
              </ul>
            </div>
          ))}
        </LessonList>
      </section>

      <section id="realtime-top" className="section pb-layout">
        <aside ref={listRef} className="pb-index" aria-label="Questions">
          {groups.map((g) => (
            <div key={g.id} style={{ '--cc': g.color }}>
              <small>{g.icon} {g.label}</small>
              {g.items.map((l) => <button key={l.id} className={l.id === id ? 'on' : ''} onClick={() => go(l.id)} title={l.q}><span>{pad(l.n)}</span><b>{l.short}</b>{ratings[l.id] && <em>{ICON[ratings[l.id]]}</em>}</button>)}
            </div>
          ))}
        </aside>
        <Question key={`${id}-${mock}`} x={x} mock={mock} rating={ratings[id]} onRate={rate} go={go} />
      </section>
    </>
  );
}
