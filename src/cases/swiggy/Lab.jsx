import { useMemo, useState } from 'react';
import { Badge, Chapter, Sources } from '../../casekit/ui.jsx';

const N = 4;
const FOOD = ['🍛', '🍕', '🍔', '🍜'];
const CELL = 36;

/** Small repeatable random numbers, so that round 1 is the same for everyone. */
const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const permutations = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
const PERMS = permutations([...Array(N).keys()]);

function makeRound(seed) {
  const rnd = seeded(seed * 7919 + 13);
  const used = new Set();
  const spot = () => {
    for (;;) {
      const p = { x: Math.floor(rnd() * 10), y: Math.floor(rnd() * 7) };
      if (!used.has(`${p.x},${p.y}`)) { used.add(`${p.x},${p.y}`); return p; }
    }
  };
  const orders = Array.from({ length: N }, spot);
  const riders = Array.from({ length: N }, spot);
  const time = (o, r) => (Math.abs(orders[o].x - riders[r].x) + Math.abs(orders[o].y - riders[r].y)) * 2;
  const total = (p) => p.reduce((sum, r, o) => sum + time(o, r), 0);
  const best = PERMS.reduce((a, p) => (total(p) < total(a) ? p : a));
  const free = new Set(riders.keys());
  const greedy = orders.map((_, o) => {
    const r = [...free].reduce((a, x) => (time(o, x) < time(o, a) ? x : a));
    free.delete(r);
    return r;
  });
  return { orders, riders, time, total, best, greedy, gap: total(greedy) - total(best) };
}

// Rounds in which "nearest rider first" is clearly worse, because those are the ones worth looking at.
const ROUNDS = Array.from({ length: 200 }, (_, i) => makeRound(i + 1)).filter((r) => r.gap >= 6).slice(0, 12);

export default function Lab() {
  const [n, setN] = useState(0);
  const [mine, setMine] = useState({});
  const [order, setOrder] = useState(0);
  const [show, setShow] = useState('mine');
  const round = ROUNDS[n % ROUNDS.length];
  const done = Object.keys(mine).length === N;
  const plan = show === 'mine' ? mine : round[show];
  const myTotal = useMemo(() => (done ? round.total(Object.values(mine)) : null), [done, mine, round]);

  const give = (r) => {
    const next = Object.fromEntries(Object.entries(mine).filter(([o, x]) => x !== r && +o !== order));
    next[order] = r;
    setMine(next); setShow('mine');
    const open = round.orders.findIndex((_, o) => next[o] === undefined);
    if (open >= 0) setOrder(open);
  };
  const again = () => { setN(n + 1); setMine({}); setOrder(0); setShow('mine'); };
  const at = (p) => ({ x: p.x * CELL + CELL / 2, y: p.y * CELL + CELL / 2 });
  const best = round.total(round.best);
  return (
    <Chapter id="lab" eyebrow="🧩 Dispatch lab" title="Can you beat “nearest rider first”?" lead="Four orders, four riders, and streets in a grid. Choose an order, then choose its rider. Try to make the total riding time as small as possible.">
      <div className="ck-two">
        <div className="panel">
          <svg viewBox={`0 0 ${10 * CELL} ${7 * CELL}`} style={{ width: '100%', display: 'block' }} role="img" aria-label="Map with four restaurants and four riders">
            {Array.from({ length: 11 }, (_, i) => <line key={`v${i}`} x1={i * CELL} x2={i * CELL} y1="0" y2={7 * CELL} stroke="rgba(255,255,255,.08)" />)}
            {Array.from({ length: 8 }, (_, i) => <line key={`h${i}`} y1={i * CELL} y2={i * CELL} x1="0" x2={10 * CELL} stroke="rgba(255,255,255,.08)" />)}
            {round.orders.map((o, i) => {
              if (plan[i] === undefined) return null;
              const a = at(o); const b = at(round.riders[plan[i]]);
              return <path key={i} d={`M${b.x},${b.y} H${a.x} V${a.y}`} fill="none" stroke="#fc8019" strokeWidth="3" strokeLinejoin="round" opacity="0.8" />;
            })}
            {round.orders.map((o, i) => <g key={i}><circle cx={at(o).x} cy={at(o).y} r="15" fill="#0a0c16" stroke={i === order && show === 'mine' ? '#ffffff' : '#fc8019'} strokeWidth="2.5" /><text x={at(o).x} y={at(o).y + 6} textAnchor="middle" fontSize="16">{FOOD[i]}</text></g>)}
            {round.riders.map((r, i) => <g key={i}><rect x={at(r).x - 15} y={at(r).y - 15} width="30" height="30" rx="8" fill="#0a0c16" stroke="#4cc9f0" strokeWidth="2.5" /><text x={at(r).x} y={at(r).y + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill="#4cc9f0">{'ABCD'[i]}</text></g>)}
          </svg>
          <p className="ctl-hint">Round pictures are restaurants with food to collect. Squares A to D are riders. One square on the map takes 2 minutes.</p>
        </div>
        <div className="panel">
          <div className="ck-lab-row" role="group" aria-label="Order"><span>Order</span>{round.orders.map((_, i) => <button key={i} className={`chip ${order === i ? 'on' : ''}`} aria-pressed={order === i} aria-label={`Order ${i + 1}`} onClick={() => { setOrder(i); setShow('mine'); }}>{FOOD[i]}{mine[i] !== undefined ? ` ${'ABCD'[mine[i]]}` : ''}</button>)}</div>
          <div className="ck-lab-row" role="group" aria-label="Rider"><span>Rider</span>{round.riders.map((_, r) => <button key={r} className={`chip ${mine[order] === r ? 'on' : ''}`} aria-pressed={mine[order] === r} onClick={() => give(r)}>{'ABCD'[r]} · {round.time(order, r)} min</button>)}</div>
          <div className="ck-stats">
            <div><span>Your plan</span><b>{done ? `${myTotal} min` : '…'}</b></div><div><span>Nearest rider first</span><b>{round.total(round.greedy)} min</b></div><div><span>Best possible</span><b>{done ? `${best} min` : '?'}</b></div>
          </div>
          <div className="btn-row">
            {[['mine', 'My plan'], ['greedy', 'Show nearest first'], ['best', 'Show the best']].map(([k, label]) => <button key={k} className={`chip ${show === k ? 'on' : ''}`} aria-pressed={show === k} disabled={k === 'best' && !done} onClick={() => setShow(k)}>{label}</button>)}
            <button className="btn ghost" onClick={again}>🎲 New map</button>
          </div>
          <Badge level="model" /><Sources keys={['match']} />
        </div>
      </div>
      <p className={`ck-verdict ${!done ? '' : myTotal === best ? 'good' : myTotal < round.total(round.greedy) ? 'warn' : 'bad'}`} aria-live="polite">
        {!done ? 'Give every order a rider to see how you did.'
          : myTotal === best ? <><b>Perfect.</b> You may have given one order a rider who is not the nearest, so that another order did not get a terrible one.</>
            : myTotal < round.total(round.greedy) ? <><b>Better than nearest first.</b> There is still a plan that is {myTotal - best} minutes shorter.</>
              : <><b>{myTotal === round.total(round.greedy) ? 'Same as nearest first.' : 'Nearest first was quicker.'}</b> Look for an order that has only one good rider, and serve it first.</>}
        {' '}With 4 orders there are 24 plans. With 20 there are more than two million million million, which is why real systems use matching algorithms and not trial and error.
      </p>
    </Chapter>
  );
}
