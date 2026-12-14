import { useEffect, useRef, useState } from 'react';

const STEPS = [
  { id: 'req', icon: '❓', t: 'Clarify requirements', share: 0.11,
    do: 'Ask what the product must do (functional) and how well (non-functional). Agree a small scope out loud and write it down.',
    ask: ['Who are the users and how many? Is it global?', 'What are the 3 most important features? What is out of scope?', 'Read-heavy or write-heavy? Real-time or eventual is fine?', 'What matters most: latency, consistency, availability, cost?', 'Any compliance or data-retention limits?'],
    score: 'You did not jump to boxes and arrows. You scoped the problem and named the priorities.',
    slip: 'Designing before you know the scale, or trying to build every feature.' },
  { id: 'est', icon: '🧮', t: 'Estimate scale', share: 0.11,
    do: 'Turn users into QPS, storage and bandwidth. Round aggressively and state your assumptions. The goal is to find out what is hard, not to be exact.',
    ask: ['DAU × actions per day ÷ 86,400 = average QPS', 'Peak is usually 2–5× average', 'Writes per day × bytes × retention × replicas = storage', 'Which number is huge? That is where the design effort goes.'],
    score: 'Your numbers drive decisions ("100k read QPS means we need a cache"), not decoration.',
    slip: 'Spending 10 minutes on arithmetic, or never using the numbers afterwards.' },
  { id: 'api', icon: '🔌', t: 'Define the API', share: 0.11,
    do: 'List the main endpoints or RPCs with inputs and outputs. Mention auth, pagination and idempotency where they matter.',
    ask: ['REST, GraphQL or gRPC, and why?', 'Which writes must be idempotent (payments, orders)?', 'How do list endpoints paginate? (keyset beats offset at scale)', 'What are the error and rate-limit responses?'],
    score: 'Clean contracts that map to the requirements, with the tricky cases (retries, pagination) mentioned.',
    slip: 'Listing 20 endpoints, or forgetting how clients retry safely.' },
  { id: 'data', icon: '🗄️', t: 'Model the data', share: 0.11,
    do: 'Sketch the key entities, their relationships and the access patterns. Pick the database from the access patterns, not fashion.',
    ask: ['What are the main queries and how often does each run?', 'Relational (joins, transactions) or key-value / document (scale, flexible)?', 'What is the partition (shard) key and is it hot-spot prone?', 'Which indexes do the queries need?'],
    score: 'Storage choices justified by access patterns and consistency needs.',
    slip: '"We will use MongoDB / Postgres" with no reason.' },
  { id: 'hld', icon: '🗺️', t: 'High-level design', share: 0.22,
    do: 'Draw the simplest end-to-end flow that meets requirements: client, load balancer, services, cache, database, queue. Walk one read and one write through it.',
    ask: ['Where do requests enter and how are they balanced?', 'What is stateless and what holds state?', 'What can be async (queue) vs must be synchronous?', 'Where does caching or a CDN take load off?'],
    score: 'A coherent, simple design you can trace a request through. Complexity added only when a number demands it.',
    slip: 'Drawing 15 boxes at once, or microservices for a 1k-QPS product.' },
  { id: 'deep', icon: '🔬', t: 'Deep dive', share: 0.22,
    do: 'The interviewer will pick one or two hard areas (or you propose them). Go deep: data structures, algorithms, failure handling, hot keys, consistency.',
    ask: ['What breaks at 10× load? Where is the bottleneck?', 'What happens when this node, queue or region fails?', 'How do we avoid duplicates, lost messages, double spends?', 'How do we keep cache and database consistent?'],
    score: 'Depth and honesty about trade-offs. This step separates levels.',
    slip: 'Staying shallow everywhere, or defending a flawed choice instead of adapting.' },
  { id: 'wrap', icon: '🏁', t: 'Trade-offs and wrap-up', share: 0.12,
    do: 'Summarise the design, name its weak points, and say what you would do next: monitoring, security, cost, rollout and evolution.',
    ask: ['What would you change with 10× budget or 10× users?', 'How do we monitor it and what do we alert on?', 'How do we deploy safely (canary, flags, rollback)?', 'What are the security and privacy risks?'],
    score: 'Self-critique, operational maturity, and clear communication to finish.',
    slip: 'Ending when time runs out with no summary.' },
];

const SCORECARD = [
  ['Requirements & scoping', 'Asked good questions, set priorities'],
  ['Scale thinking', 'Used numbers to justify choices'],
  ['Design quality', 'Simple, coherent, meets requirements'],
  ['Depth', 'Went deep on the hard parts'],
  ['Trade-offs', 'Named alternatives and costs'],
  ['Reliability & operations', 'Failures, monitoring, deployment'],
  ['Communication', 'Structured, drove the conversation, took hints'],
];

const BY_LEVEL = [
  ['SDE-1', 'Builds a working basic design, knows the building blocks, responds well to guidance.'],
  ['SDE-2', 'Drives the conversation, justifies database and cache choices, covers failure handling.'],
  ['Senior', 'Leads with trade-offs, finds the bottleneck early, brings cost, operations and evolution.'],
  ['Staff+', 'Reframes the problem, spots org and platform implications, designs for years not weeks.'],
];

const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

function Timer() {
  const [total, setTotal] = useState(45);
  const [secs, setSecs] = useState(0);
  const [on, setOn] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!on) return undefined;
    ref.current = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(ref.current);
  }, [on]);
  const budget = total * 60;
  let acc = 0; let cur = STEPS.length - 1;
  for (let i = 0; i < STEPS.length; i += 1) { acc += STEPS[i].share * budget; if (secs < acc) { cur = i; break; } }
  const over = secs >= budget;
  return (
    <div className="iv-card">
      <h3>⏱️ Practice timer</h3>
      <p className="iv-muted">Start it when you begin a practice design. It shows which step you should be on, so you learn to pace yourself.</p>
      <div className="iv-timer">
        <div className="iv-clock" aria-live="off">{fmt(secs)}<small> / {total}:00</small></div>
        <div className="iv-timer-ctl">
          {[45, 60].map((m) => <button key={m} className={total === m ? 'on' : ''} onClick={() => { setTotal(m); setSecs(0); setOn(false); }}>{m} min</button>)}
          <button className="btn primary" onClick={() => setOn((v) => !v)}>{on ? 'Pause' : secs ? 'Resume' : 'Start'}</button>
          <button className="btn" onClick={() => { setOn(false); setSecs(0); }}>Reset</button>
        </div>
      </div>
      <div className="iv-segs" aria-hidden="true">
        {STEPS.map((s, i) => <i key={s.id} className={i < cur ? 'past' : i === cur && secs > 0 ? 'cur' : ''} style={{ flexGrow: s.share }} title={s.t} />)}
      </div>
      <p className={`iv-now ${over ? 'over' : ''}`}>
        {secs === 0 ? 'Ready when you are.' : over ? "Time's up. Wrap up in one sentence." : <>Now: <b>{STEPS[cur].icon} {STEPS[cur].t}</b> · aim to finish by {fmt(Math.round(STEPS.slice(0, cur + 1).reduce((a, s) => a + s.share, 0) * budget))}</>}
      </p>
    </div>
  );
}

export default function Framework() {
  const [open, setOpen] = useState('req');
  const [score, setScore] = useState({});
  const sum = Object.values(score).reduce((a, b) => a + b, 0);
  return (
    <div className="iv-stack">
      <div className="iv-card">
        <h3>The 7-step answer structure</h3>
        <p className="iv-muted">Interviewers grade the <b>process</b> as much as the answer. Follow these steps in order, say what you are doing, and check in with the interviewer between steps. Times below assume a 45-minute round.</p>
        <ol className="iv-steps">
          {STEPS.map((s, i) => (
            <li key={s.id} className={open === s.id ? 'open' : ''}>
              <button onClick={() => setOpen(open === s.id ? '' : s.id)} aria-expanded={open === s.id}>
                <span className="n">{i + 1}</span><span className="ic">{s.icon}</span><b>{s.t}</b><small>~{Math.round(s.share * 45)} min</small><i aria-hidden="true">{open === s.id ? '−' : '+'}</i>
              </button>
              {open === s.id && (
                <div className="body">
                  <p><b>What to do.</b> {s.do}</p>
                  <p className="lbl">Questions and checks</p>
                  <ul>{s.ask.map((a) => <li key={a}>{a}</li>)}</ul>
                  <p className="good"><b>What gets scored.</b> {s.score}</p>
                  <p className="bad"><b>Common slip.</b> {s.slip}</p>
                </div>
              )}
            </li>
          ))}
        </ol>
      </div>

      <Timer />

      <div className="iv-card">
        <h3>📋 Self-scorecard</h3>
        <p className="iv-muted">After each practice run, rate yourself honestly (1 = weak, 4 = strong). Track which row stays low and study that area next.</p>
        <div className="iv-score">
          {SCORECARD.map(([k, d]) => (
            <div key={k}>
              <span><b>{k}</b><small>{d}</small></span>
              <div role="radiogroup" aria-label={k}>
                {[1, 2, 3, 4].map((n) => <button key={n} role="radio" aria-checked={score[k] === n} className={score[k] === n ? 'on' : ''} onClick={() => setScore({ ...score, [k]: n })}>{n}</button>)}
              </div>
            </div>
          ))}
        </div>
        <p className="iv-now">Total: <b>{sum}</b> / {SCORECARD.length * 4}{sum ? ` · weakest: ${SCORECARD.filter(([k]) => score[k]).sort((a, b) => score[a[0]] - score[b[0]])[0][0]}` : ''}</p>
      </div>

      <div className="iv-card">
        <h3>What changes by level</h3>
        <dl className="iv-lvl">
          {BY_LEVEL.map(([l, d]) => <div key={l}><dt>{l}</dt><dd>{d}</dd></div>)}
        </dl>
      </div>

      <div className="iv-card">
        <h3>Habits that win rounds</h3>
        <ul className="iv-list">
          <li>Think out loud. Silence is the only unrecoverable mistake.</li>
          <li>State a trade-off every time you choose: "X gives us…, but costs…, so given our scale I pick…".</li>
          <li>Start simple, then scale it. A single server and database first, then break it with numbers.</li>
          <li>Use the interviewer: ask whether to go deeper on this or move on.</li>
          <li>Treat hints as gifts and adapt. Defending a flawed design costs more than changing it.</li>
          <li>Leave 3 minutes to summarise and name what you would do next.</li>
        </ul>
      </div>
    </div>
  );
}
