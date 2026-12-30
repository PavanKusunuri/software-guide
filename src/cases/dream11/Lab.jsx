import { useState } from 'react';
import { Badge, Chapter, Slider } from '../../casekit/ui.jsx';
import { fmt, ms } from '../../casekit/sim.js';

const TEAMS = [
  { who: 'You', c: 'Rohan', p: ['Rohan', 'Isha', 'Kabir'] }, { who: 'Asha', c: 'Isha', p: ['Isha', 'Tara', 'Rohan'] }, { who: 'Biju', c: 'Kabir', p: ['Kabir', 'Rohan', 'Tara'] },
  { who: 'Chitra', c: 'Tara', p: ['Tara', 'Isha', 'Kabir'] }, { who: 'Dinesh', c: 'Rohan', p: ['Rohan', 'Tara', 'Isha'] },
];
const EVENTS = [['💥 Rohan hits a six', 'Rohan', 8], ['🏏 Isha hits a four', 'Isha', 5], ['🎯 Kabir takes a wicket', 'Kabir', 25], ['🧤 Tara takes a catch', 'Tara', 8]];
const ZERO = { Rohan: 0, Isha: 0, Kabir: 0, Tara: 0 };
const score = (t, pts) => t.p.reduce((s, x) => s + pts[x] * (t.c === x ? 2 : 1), 0);

const OPS = 50e6; // simple steps one processor core can do in a second (teaching number)
const VIEWS = 0.05; // share of players who look each second
const SPREAD = 3000; // possible different scores
const METHODS = {
  sort: { name: 'Sort for every view', how: 'Each time somebody looks, sort all players.', work: (n) => n * VIEWS * n * Math.log2(n), wait: (n) => n * Math.log2(n) },
  once: { name: 'Sort once per ball', how: 'Sort after each ball, every 30 seconds, and keep the list.', work: (n) => (n * Math.log2(n)) / 30 + n * VIEWS, wait: () => 20 },
  count: { name: 'Count the scores', how: 'Keep how many players have each score. Your rank is everybody above you, plus one.', work: (n) => n / 30 + n * VIEWS + SPREAD, wait: () => 20 },
};

export default function Lab() {
  const [pts, setPts] = useState(ZERO);
  const [last, setLast] = useState('Press an event and watch the order change.');
  const [pos, setPos] = useState(6);
  const [how, setHow] = useState('sort');
  const table = TEAMS.map((t) => ({ ...t, s: score(t, pts) })).sort((a, b) => b.s - a.s);
  // Equal points share a rank, like in the real thing.
  const rank = (s) => table.filter((x) => x.s > s).length + 1;
  const best = Math.max(1, table[0].s);
  const n = Math.round(10 ** pos);
  const cores = METHODS[how].work(n) / OPS;
  const wait = (METHODS[how].wait(n) / OPS) * 1000;
  const max = Math.log10(METHODS.sort.work(5e7) / OPS);
  const play = ([label, who, add]) => {
    const next = { ...pts, [who]: pts[who] + add };
    const touched = TEAMS.filter((t) => t.p.includes(who)).length;
    setPts(next); setLast(`${label.slice(label.indexOf(' ') + 1)}: +${add} points, double for a captain. ${touched} of ${TEAMS.length} teams changed.`);
  };
  return (
    <Chapter id="lab" eyebrow="🏆 Leaderboard lab" title="What is my rank among ten million?" lead="Five teams are easy. Play a few balls, then make the contest bigger and choose how to find everybody’s rank.">
      <div className="ck-two">
        <div className="panel">
          <h3 className="ck-h3">A very small contest</h3>
          <div className="ck-lab-row">{EVENTS.map((e) => <button key={e[1]} className="chip" onClick={() => play(e)}>{e[0]}</button>)}<button className="chip" onClick={() => { setPts(ZERO); setLast('New match.'); }}>↺</button></div>
          <div className="ck-bars">
            {table.map((t) => <div key={t.who} className="ck-bar"><span><b>{rank(t.s)}. {t.who}</b> · captain {t.c}</span><i><b style={{ width: `${(t.s / best) * 100}%`, background: t.who === 'You' ? '#f5c542' : undefined }} /></i><em>{t.s}</em></div>)}
          </div>
          <p className="ctl-hint" aria-live="polite">{last}</p>
        </div>
        <div className="panel">
          <Slider label="Players in the contest" min={3} max={7.7} step={0.1} value={pos} text={fmt(n)} onChange={setPos} />
          <div className="ck-lab-row" role="group" aria-label="Method">{Object.entries(METHODS).map(([k, m]) => <button key={k} className={`chip ${how === k ? 'on' : ''}`} aria-pressed={how === k} onClick={() => setHow(k)}>{m.name}</button>)}</div>
          <p className="ctl-hint">{METHODS[how].how}</p>
          <div className="ck-bars">
            {Object.entries(METHODS).map(([k, m]) => {
              const x = m.work(n) / OPS;
              return <div key={k} className="ck-bar"><span>{m.name}</span><i><b style={{ width: `${Math.min(100, Math.max(2, ((Math.log10(x) + 4) / (max + 4)) * 100))}%` }} /></i><em>{x < 1 ? '< 1 core' : `${fmt(x)} ${Math.round(x) === 1 ? 'core' : 'cores'}`}</em></div>;
            })}
          </div>
          <p className="ctl-hint" style={{ margin: '12px 0' }}>The bars use a logarithmic scale. Each step to the right is many times more work.</p>
          <Badge level="model" />
        </div>
      </div>
      <p className={`ck-verdict ${cores > 1000 ? 'bad' : cores > 8 ? 'warn' : 'good'}`} aria-live="polite">
        {how === 'sort' ? <><b>{cores < 8 ? 'Fine for a small contest.' : `This needs ${fmt(cores)} processor cores.`}</b> One view takes about {wait < 1 ? 'less than 1 ms' : ms(wait)}, and the same list is sorted again for the next person.</>
          : how === 'once' ? <><b>Do the work once, and let everybody read the result.</b> It needs {cores < 1 ? 'less than one core' : `about ${fmt(cores)} cores`}. The rank is up to one ball old, and nobody minds.</>
            : <><b>No sorting at all.</b> A match has only a few thousand different scores, so add up how many people are above yours. Players with equal points share a rank, which is what the rules say anyway.</>}
      </p>
    </Chapter>
  );
}
