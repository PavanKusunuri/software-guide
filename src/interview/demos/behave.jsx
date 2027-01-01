import { useEffect, useState } from 'react';
import { Demo, Seg, Check, Btn, Stat } from '../../playbook/ui.jsx';
import { rich } from '../../playbook/Playbook.jsx';
import { Say, Box } from './kit.jsx';
import { starCheck } from '../logic/behave.js';
import { IV_LESSONS } from '../content/index.js';

/* 31 · STAR builder */
const KEY = 'scalelab.interview.star';
const EMPTY = { s: '', t: '', a: '', r: '' };
const SAMPLE = {
  s: 'Our search page took about six seconds to load, and the sales team had complained twice. A large campaign was planned for two weeks later.',
  t: 'I owned the search service, so it was my job to make it fast enough before the campaign started.',
  a: 'I measured first, because we had only guesses. I added timing to each step and found that 80% of the time went into one query that had no index. I thought about putting a cache in front, but decided against it, because prices change often and showing an old price would be worse than a slow page. Instead I added the index and tested it with a copy of the production data. I asked a colleague to check the plan, since building the index could block writes on a busy table. She suggested building it concurrently, so I did that in the evening and watched the error rate while it ran. Then I wrote down what we had learned for the rest of the team.',
  r: 'The page went from 6 seconds to 400 ms, and it stayed fast during the campaign. I also added an alert for slow queries, because we had only heard about the problem from sales. Today I would add that alert on the first day.',
};
const PARTS = [['s', 'Situation', 'What was going on? Two sentences.'], ['t', 'Task', 'What were you responsible for?'], ['a', 'Action', 'What did you do, step by step, and why?'], ['r', 'Result', 'What changed? What did you learn?']];
export function StarDemo() {
  const [p, setP] = useState(() => { try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return EMPTY; } });
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* ignore */ } }, [p]);
  const c = starCheck(p); const mine = Object.values(p).some(Boolean);
  return (
    <Demo
      stage={<>
        {PARTS.map(([k, l, h]) => <label key={k} className="iv-field">{l} <small>{h} {c.total > 0 && `· ${c.n[k]} words, ${Math.round((c.n[k] / c.total) * 100)}%`}</small><textarea rows={k === 'a' ? 7 : 3} value={p[k]} onChange={(e) => setP({ ...p, [k]: e.target.value })} /></label>)}
      </>}
      controls={<>
        <div className="pb-col">{!mine && <Btn tone="primary" onClick={() => setP(SAMPLE)}>Show an example</Btn>}<Btn onClick={() => { if (JSON.stringify(p) === JSON.stringify(SAMPLE) || window.confirm('Delete this story?')) setP(EMPTY); }} disabled={!mine}>Clear</Btn></div>
        <ul className="iv-ticks">{c.checks.map((x, i) => <li key={i} className={c.total ? (x.ok ? 'ok' : 'bad') : ''}>{c.total ? (x.ok ? '✅' : '◻️') : '◻️'} {i === 0 && !c.total ? '150 to 330 words in total' : x.t}</li>)}</ul>
        <p className="pb-hintline">Saved only in this browser. Nothing is sent anywhere.</p>
      </>}
      stats={<><Stat label="Speaking time" value={`${Math.floor(c.seconds / 60)}:${String(c.seconds % 60).padStart(2, '0')}`} sub="at 140 words a minute" tone={c.seconds > 150 ? 'bad' : c.seconds >= 60 ? 'ok' : ''} /><Stat label="Words" value={c.total} /></>}
      note="These checks count words; they cannot judge the story. Use them as a reminder, then tell it to a person."
    />
  );
}

/* 32 · Project drill */
const TECH = [
  { v: 'cache', l: 'A cache (Redis)', qs: ['How do you remove old data from it?', 'What happens if the cache is down?', 'Did you try an index first?'], to: 'lru-cache' },
  { v: 'sql', l: 'A relational database', qs: ['Show me the main tables. Why this way?', 'Which indexes did you add, and for which query?', 'Where do you need a transaction?'], to: 'normalization' },
  { v: 'nosql', l: 'A NoSQL database', qs: ['Which access pattern made you choose it?', 'What is the partition key, and can it get hot?', 'What did you give up?'], to: 'sql-vs-nosql' },
  { v: 'queue', l: 'A queue or background jobs', qs: ['What if a job runs twice?', 'What if a job always fails?', 'How do you notice that the queue is growing?'], to: 'notifications' },
  { v: 'micro', l: 'Microservices', qs: ['Why not one application?', 'How do you keep data consistent between services?', 'What happens when one service is slow?'], to: 'api-styles' },
  { v: 'pay', l: 'Payments or orders', qs: ['The user clicks twice. What happens?', 'The payment works, but your server crashes. What now?'], to: 'acid' },
  { v: 'live', l: 'Live updates (WebSocket)', qs: ['How do two servers reach the same user?', 'What does the client miss while it is offline?'], to: 'collab-editing' },
  { v: 'async', l: 'Concurrency or async code', qs: ['Which data is shared, and who protects it?', 'Tell me about a race condition you had.'], to: 'race-conditions' },
];
const ALWAYS = ['What was your own part?', 'What was the hardest decision, and what did it cost?', 'What breaks first with 10 times more users?', 'What would you do differently today?'];
export function ProjectDemo({ go }) {
  const [on, setOn] = useState({ sql: true }); const [ready, setReady] = useState({});
  const picked = TECH.filter((t) => on[t.v]); const all = [...ALWAYS, ...picked.flatMap((t) => t.qs)]; const n = all.filter((q) => ready[q]).length;
  const Q = ({ q }) => <li><Check label={q} checked={!!ready[q]} onChange={(v) => setReady({ ...ready, [q]: v })} /></li>;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Tick a question once you have answered it aloud in under a minute.</p>
        <Box title="They always ask"><ul className="iv-qs">{ALWAYS.map((q) => <Q key={q} q={q} />)}</ul></Box>
        {picked.map((t) => <Box key={t.v} title={t.l}><ul className="iv-qs">{t.qs.map((q) => <Q key={q} q={q} />)}</ul><small>Unsure? Read <button className="iv-link" onClick={() => go(t.to)}>{IV_LESSONS.find((l) => l.id === t.to).title}</button>.</small></Box>)}
      </>}
      controls={<><h4 className="pb-h4">My project uses</h4>{TECH.map((t) => <Check key={t.v} label={t.l} checked={!!on[t.v]} onChange={(v) => setOn({ ...on, [t.v]: v })} />)}</>}
      stats={<Stat label="Ready" value={`${n} / ${all.length}`} tone={n === all.length ? 'ok' : 'warn'} sub={n === all.length ? 'you can mention all of it' : 'do not mention what you cannot explain'} />}
    />
  );
}

/* 33 · Question bank */
const BANK = [
  { q: 'Tell me about a disagreement with a colleague.', test: 'Can you disagree without making it personal? Do you understand the other side?', weak: '“He never listened, so I went to our manager, and I was right in the end.”', strong: '“She wanted to ship; I was worried about the migration. We agreed on a test with real data first. It showed a problem, but a smaller one than I had feared, so we shipped a day later.”' },
  { q: 'Tell me about a time you failed.', test: 'Do you take responsibility, and did your behaviour change?', weak: '“I worked too hard on a project and got tired.”', strong: '“I ran a script on the wrong database and deleted test data that two teams needed. I told them at once and restored it in three hours. Since then, every script I write prints its target and asks for confirmation.”' },
  { q: 'Tell me about a time you had too much to do.', test: 'How do you choose, and do you speak up in time?', weak: '“I worked every weekend until it was finished.”', strong: '“I listed everything and asked my manager which two things mattered most. We moved one deadline. I finished the other two and told the third team on the same day.”' },
  { q: 'Tell me about feedback that was hard to hear.', test: 'Can you learn without becoming defensive?', weak: '“Somebody said that I am a perfectionist.”', strong: '“A reviewer said my pull requests were too big to read. I was annoyed, and then I looked: 900 lines. Now I keep them under 300, and reviews take a day instead of a week.”' },
  { q: 'Why do you want to work here?', test: 'Did you look at the company, or are you applying everywhere?', weak: '“It is a great company with a great culture.”', strong: '“I read your article about moving billing out of the old system. I did something similar on a smaller scale, and that is the kind of work I want to do more of.”' },
  { q: 'Why are you leaving your job?', test: 'Are you moving towards something? How will you talk about us one day?', weak: '“My manager is terrible.”', strong: '“I have learned a lot there. The product is stable now, and I would like to work on something that is still growing.”' },
  { q: 'Tell me about yourself.', test: 'Can you be clear and brief, and do you know why you are here?', weak: '“I was born in…” (five minutes)', strong: '“I am a backend engineer on a payments team. Before that I did support, which is why I care about clear error messages. I want to work closer to the customer again, and this role looks like that.”' },
];
export function QuestionDemo() {
  const [i, setI] = useState(0); const [show, setShow] = useState(0);
  const x = BANK[i]; const pick = (k) => { setI(k); setShow(0); };
  return (
    <Demo
      stage={<>
        <Box tone="on"><strong className="iv-qbig">“{x.q}”</strong><small>Question {i + 1} of {BANK.length}</small></Box>
        {show === 0 && <Say>Answer aloud first. Ninety seconds, using a real story.</Say>}
        {show >= 1 && <Say tone="warn">{`**What it tests:** ${x.test}`}</Say>}
        {show >= 2 && <div className="iv-tables"><Box title="✘ Weak" tone="bad"><p>{rich(x.weak)}</p></Box><Box title="✔ Strong" tone="ok"><p>{rich(x.strong)}</p></Box></div>}
        <div className="pb-row"><Btn tone="primary" disabled={show >= 2} onClick={() => setShow(show + 1)}>{show === 0 ? 'What are they testing?' : 'Compare two answers'}</Btn><Btn onClick={() => pick((i + 1) % BANK.length)}>Next question</Btn></div>
      </>}
      controls={<div className="pb-col">{BANK.map((b, k) => <Btn key={b.q} small tone={k === i ? 'primary' : ''} onClick={() => pick(k)}>{b.q}</Btn>)}</div>}
      note="The strong answers are invented, to show the shape. Use your own stories: a borrowed one breaks at the first follow-up."
    />
  );
}
