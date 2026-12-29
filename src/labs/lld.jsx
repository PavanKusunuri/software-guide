import { useRef, useState } from 'react';
import { Demo, Slider, Seg, Btn, Stat, Meter, useTick } from '../playbook/ui.jsx';
import './labs.css';
import { elevatorNew, goTo, pickUp, stepElevator, cost, stops, splitEqual, simplify, change } from './lldLogic.js';

function useLines(max = 5) { const [l, setL] = useState([]); const id = useRef(0); return [l, (text, tone) => setL((x) => [{ id: id.current++, text, tone }, ...x].slice(0, max)), () => setL([])]; }
const Lines = ({ items }) => <ul className="pb-log" aria-live="polite">{items.map((l) => <li key={l.id} className={l.tone}>{l.text}</li>)}{!items.length && <li className="dim">Nothing yet. Use the buttons.</li>}</ul>;

export function LruSim() {
  const [cap, setCap] = useState(3); const [list, setList] = useState([]); const [k, setK] = useState('A'); const [log, add, clear] = useLines(); const n = useRef(0); const [st, setSt] = useState([0, 0]);
  const get = () => { const f = list.find((x) => x.k === k); setSt(([h, m]) => (f ? [h + 1, m] : [h, m + 1])); if (f) { setList([f, ...list.filter((x) => x.k !== k)]); add(`get(${k}) = ${f.v}. Moved to the front.`, 'ok'); } else add(`get(${k}) = null. A miss.`, 'warn'); };
  const put = () => { n.current += 1; const v = n.current; const rest = list.filter((x) => x.k !== k); if (rest.length === list.length && list.length === cap) { add(`put(${k}, ${v}). Full, so ${list.at(-1).k} is evicted from the tail.`, 'bad'); rest.pop(); } else add(`put(${k}, ${v}).${rest.length < list.length ? ' Updated and moved to the front.' : ''}`, 'ok'); setList([{ k, v }, ...rest]); };
  return (
    <Demo
      stage={<>
        <div className="lbo-chain"><span className="lbo-sent">head</span>{list.map((x, i) => <span key={x.k} className={`lbo-node ${i === list.length - 1 && list.length === cap ? 'old' : ''}`}><b>{x.k}</b><small>{x.v}</small></span>)}{Array.from({ length: cap - list.length }, (_, i) => <span key={i} className="lbo-node empty">·</span>)}<span className="lbo-sent">tail</span></div>
        <p className="pb-hintline">Left is most recent, right is next to go. <b>Map:</b> {list.length ? list.map((x) => x.k).sort().join(', ') : 'empty'}</p>
        <Lines items={log} />
      </>}
      controls={<>
        <Seg label="Key" value={k} onChange={setK} options={'ABCDE'.split('').map((v) => ({ v, l: v }))} />
        <div className="pb-row"><Btn tone="primary" onClick={put}>put({k})</Btn><Btn onClick={get}>get({k})</Btn></div>
        <Slider label="Capacity" value={cap} min={1} max={5} onChange={(v) => { setCap(v); setList(list.slice(0, v)); }} />
        <Btn small onClick={() => { setList([]); clear(); setSt([0, 0]); }}>↺ Clear</Btn>
      </>}
      stats={<><Stat label="Hits" value={st[0]} tone="ok" /><Stat label="Misses" value={st[1]} /><Stat label="Next to be evicted" value={list.length === cap ? list.at(-1).k : 'nobody'} /></>}
      note="Fill it with A, B, C. Read A. Now put D: B leaves, not A."
    />
  );
}

const SPOTS = [['0-1', 0, 0], ['0-2', 0, 0], ['0-3', 0, 1], ['0-4', 0, 1], ['1-1', 1, 1], ['1-2', 1, 1], ['1-3', 1, 2], ['1-4', 1, 2]]; const VT = [['🏍️', 'Bike', 20], ['🚗', 'Car', 50], ['🚚', 'Truck', 100]];
export function ParkingSim() {
  const [p, setP] = useState({}); const [hour, setHour] = useState(0); const [log, add, clear] = useLines(); const [earned, setEarned] = useState(0);
  const find = (t, used) => SPOTS.filter(([id, , s]) => !used[id] && s >= t).sort((a, b) => a[2] - b[2] || a[1] - b[1])[0];
  const enter = (t) => { const s = find(t, p); if (!s) { add(`${VT[t][1]}: no spot is large enough. Lot is full for this type.`, 'bad'); return; } setP({ ...p, [s[0]]: { t, h: hour } }); add(`${VT[t][1]} takes ${s[0]} (${VT[s[2]][1].toLowerCase()} size).`, 'ok'); };
  const exit = (id) => { const c = p[id]; const h = Math.max(1, Math.ceil(hour - c.h)); const fee = h * VT[c.t][2]; const q = { ...p }; delete q[id]; setP(q); setEarned(earned + fee); add(`${VT[c.t][1]} leaves ${id}: ${h} h × ₹${VT[c.t][2]} = ₹${fee}.`, 'ok'); };
  const race = (atomic) => { const s = find(1, p); if (!s) { add('No free spot to race for.', 'warn'); return; } if (atomic) { const q = { ...p, [s[0]]: { t: 1, h: hour } }; const s2 = find(1, q); add(`Two gates want ${s[0]}. compareAndSet lets one win. ${s2 ? `The other goes to ${s2[0]}.` : 'The other hears “full”.'}`, 'ok'); setP(s2 ? { ...q, [s2[0]]: { t: 1, h: hour } } : q); } else { add(`💥 Both gates saw ${s[0]} as free, and both printed a ticket for it. Two cars, one spot.`, 'bad'); setP({ ...p, [s[0]]: { t: 1, h: hour } }); } };
  return (
    <Demo
      stage={<>{[1, 0].map((f) => <div key={f}><small className="pb-dim">Floor {f}</small><div className="lbo-lot">{SPOTS.filter((s) => s[1] === f).map(([id, , s]) => <button key={id} disabled={!p[id]} onClick={() => exit(id)} className={p[id] ? 'full' : ''} title={p[id] ? 'Click to leave' : ''}><small>{id} · {VT[s][1]}</small><b>{p[id] ? VT[p[id].t][0] : '—'}</b></button>)}</div></div>)}<Lines items={log} /></>}
      controls={<>
        <h4 className="pb-h4">Arriving</h4><div className="pb-row">{VT.map((v, i) => <Btn key={v[1]} small onClick={() => enter(i)}>{v[0]} {v[1]}</Btn>)}</div>
        <Slider label="Time" value={hour} min={0} max={24} step={0.5} onChange={(v) => setHour(Math.max(hour, v))} fmt={(v) => `${v} h`} hint="Then click a parked vehicle to let it leave." />
        <h4 className="pb-h4">Two gates at the same moment</h4><Btn small tone="danger" onClick={() => race(false)}>Check, then set</Btn><Btn small onClick={() => race(true)}>compareAndSet</Btn>
        <Btn small onClick={() => { setP({}); setHour(0); setEarned(0); clear(); }}>↺ Reset</Btn>
      </>}
      stats={<><Stat label="Free spots" value={`${8 - Object.keys(p).length} / 8`} /><Stat label="Earned" value={`₹${earned}`} tone="ok" /></>}
      note="Send three bikes: the third takes a car spot, because there are only two bike spots. That is the strategy “smallest that fits, then lowest floor”."
    />
  );
}

export function ElevatorSim() {
  const F = 9; const [es, setEs] = useState([elevatorNew(0), { ...elevatorNew(1), floor: 6 }]); const [log, add] = useLines(4); const [run, setRun] = useState(true);
  useTick(() => setEs((x) => x.map(stepElevator)), 600, run);
  const call = (f, d) => { const c = es.map((e) => cost(e, f, d)); const w = c[1] < c[0] ? 1 : 0; setEs(es.map((e) => (e.id === w ? pickUp(e, f, d) : e))); add(`Floor ${f} ${d > 0 ? '▲' : '▼'}: costs are A ${c[0]}, B ${c[1]}. Sent ${'AB'[w]}.`, 'ok'); };
  return (
    <Demo
      stage={<><div className="lbo-build">{Array.from({ length: F }, (_, i) => F - 1 - i).map((f) => (
        <div key={f} className="lbo-floor"><b>{f}</b>
          <span className="lbo-call"><button disabled={f === F - 1} aria-label={`Call up from floor ${f}`} onClick={() => call(f, 1)}>▲</button><button disabled={f === 0} aria-label={`Call down from floor ${f}`} onClick={() => call(f, -1)}>▼</button></span>
          {es.map((e) => <span key={e.id} className={`lbo-shaft ${e.floor === f ? (e.open ? 'car open' : 'car') : ''}`}>{e.floor === f ? `${'AB'[e.id]} ${e.open ? '🚪' : e.dir > 0 ? '▲' : e.dir < 0 ? '▼' : '·'}` : `${e.up.includes(f) ? '↑' : ''}${e.down.includes(f) ? '↓' : ''}`}</span>)}</div>))}</div><Lines items={log} /></>}
      controls={<>
        {es.map((e) => <div key={e.id} className="pb-ctl"><div className="pb-ctl-head"><span>Buttons inside {'AB'[e.id]}</span><b>floor {e.floor}</b></div><div className="pb-seg">{Array.from({ length: F }, (_, f) => <button key={f} className={stops(e).includes(f) ? 'on' : ''} onClick={() => setEs(es.map((x) => (x.id === e.id ? goTo(x, f) : x)))}>{f}</button>)}</div></div>)}
        <Btn small onClick={() => setRun(!run)}>{run ? '⏸ Pause' : '▶ Run'}</Btn>
      </>}
      stats={<><Stat label="A" value={es[0].dir > 0 ? 'going up' : es[0].dir < 0 ? 'going down' : 'idle'} sub={`${stops(es[0]).length} stops`} /><Stat label="B" value={es[1].dir > 0 ? 'going up' : es[1].dir < 0 ? 'going down' : 'idle'} sub={`${stops(es[1]).length} stops`} /></>}
      note="Press 8 inside A, wait until it moves, then press ▼ on floor 4. A would have to reach 8 and come back, so its cost is high and B is sent, even if A is just below."
    />
  );
}

export function LimiterSim() {
  const CAP = 5; const RATE = 1; const [, force] = useState(0); const S = useRef({ tok: CAP, last: Date.now(), log: [], hist: [], id: 0 }).current; const [send, setSend] = useState(0);
  const one = () => { const now = Date.now(); S.tok = Math.min(CAP, S.tok + ((now - S.last) / 1000) * RATE); S.last = now; const tb = S.tok >= 1; if (tb) S.tok -= 1; S.log = S.log.filter((t) => now - t < 5000); const sw = S.log.length < CAP; if (sw) S.log.push(now); S.hist = [{ id: S.id++, t: now, tb, sw }, ...S.hist].slice(0, 80); };
  useTick(() => { const now = Date.now(); S.tok = Math.min(CAP, S.tok + ((now - S.last) / 1000) * RATE); S.last = now; S.log = S.log.filter((t) => now - t < 5000); if (send && Math.random() < send * 0.1) one(); force((x) => x + 1); }, 100);
  const now = Date.now(); const recent = S.hist.filter((h) => now - h.t < 10000);
  const Row = ({ k }) => <div className="lbo-time">{recent.map((h) => <i key={h.id} className={h[k] ? 'ok' : 'no'} style={{ left: `${100 - (now - h.t) / 100}%` }} />)}</div>;
  return (
    <Demo
      stage={<>
        <div className="pb-card slim"><b>🪣 Token bucket (5 tokens, 1 per second)</b><Meter value={S.tok} max={CAP} tone={S.tok < 1 ? 'bad' : 'ok'} label="Tokens" right={S.tok.toFixed(1)} /><Row k="tb" /></div>
        <div className="pb-card slim"><b>🪟 Sliding window log (5 per 5 seconds)</b><Meter value={S.log.length} max={CAP} tone={S.log.length >= CAP ? 'bad' : 'ok'} label="Requests in the last 5 s" right={`${S.log.length} / 5`} /><Row k="sw" /></div>
        <p className="pb-hintline">Last 10 seconds. Green was allowed, red got <b>429</b>.</p>
      </>}
      controls={<><Btn tone="primary" onClick={one}>Send 1 request</Btn><Btn onClick={() => { for (let i = 0; i < 10; i++) one(); }}>Burst of 10</Btn><Slider label="Steady traffic" value={send} min={0} max={5} step={0.5} onChange={setSend} fmt={(v) => (v ? `~${v}/s` : 'off')} /></>}
      stats={<><Stat label="Bucket allowed (10 s)" value={`${recent.filter((h) => h.tb).length} / ${recent.length}`} /><Stat label="Window allowed (10 s)" value={`${recent.filter((h) => h.sw).length} / ${recent.length}`} /><Stat label="Memory per client" value="2 vs 5" sub="numbers stored: bucket vs log" /></>}
      note="Send a burst, wait 2 seconds and send another. The bucket has saved 2 tokens. The window still remembers the first burst and refuses everything."
    />
  );
}

const PPL = ['Asha', 'Ravi', 'Mei', 'Sam']; const rs = (p) => `₹${(p / 100).toFixed(2)}`;
export function SplitSim() {
  const [net, setNet] = useState({ Asha: 0, Ravi: 0, Mei: 0, Sam: 0 }); const [by, setBy] = useState('Asha'); const [amt, setAmt] = useState(1000); const [who, setWho] = useState(PPL); const [log, add, clear] = useLines(4);
  const parts = splitEqual(amt * 100, who); const ts = simplify(net);
  const pay = () => { const n = { ...net }; n[by] += amt * 100; who.forEach((p) => { n[p] -= parts[p]; }); setNet(n); add(`${by} paid ₹${amt} for ${who.join(', ')}.`, 'ok'); };
  const total = Object.values(net).reduce((a, b) => a + b, 0);
  return (
    <Demo
      stage={<>
        <div className="pb-servers">{PPL.map((p) => <div key={p} className={`pb-server ${net[p] < 0 ? 'hot' : ''}`}><b>{p}</b><span className={net[p] < 0 ? 'bad' : net[p] > 0 ? 'ok' : 'pb-dim'}>{net[p] < 0 ? `owes ${rs(-net[p])}` : net[p] > 0 ? `gets ${rs(net[p])}` : 'settled'}</span></div>)}</div>
        <h4 className="pb-h4">Settle with {ts.length} payment{ts.length === 1 ? '' : 's'}</h4>
        <ul className="pb-log">{ts.map((t) => <li key={t.from + t.to} className="warn">{t.from} → {t.to}: {rs(t.v)} <Btn small onClick={() => { setNet({ ...net, [t.from]: net[t.from] + t.v, [t.to]: net[t.to] - t.v }); add(`${t.from} paid ${t.to} ${rs(t.v)}.`, 'ok'); }}>Paid</Btn></li>)}{!ts.length && <li className="dim">Everyone is even.</li>}</ul>
        <Lines items={log} />
      </>}
      controls={<>
        <Seg label="Who paid?" value={by} onChange={setBy} options={PPL.map((v) => ({ v, l: v }))} />
        <Slider label="Amount" value={amt} min={100} max={5000} step={50} onChange={setAmt} fmt={(v) => `₹${v}`} />
        <div className="pb-ctl"><div className="pb-ctl-head"><span>Split equally between</span></div><div className="pb-seg">{PPL.map((p) => <button key={p} className={who.includes(p) ? 'on' : ''} onClick={() => setWho(who.includes(p) ? (who.length > 1 ? who.filter((x) => x !== p) : who) : PPL.filter((x) => who.includes(x) || x === p))}>{p}</button>)}</div><small>{who.map((p) => rs(parts[p])).join(' + ')}</small></div>
        <Btn tone="primary" onClick={pay}>Add expense</Btn><Btn small onClick={() => { setNet({ Asha: 0, Ravi: 0, Mei: 0, Sam: 0 }); clear(); }}>↺ Reset</Btn>
      </>}
      stats={<><Stat label="Sum of all balances" value={rs(total)} tone={total === 0 ? 'ok' : 'bad'} sub="must always be zero" /><Stat label="Payments needed" value={ts.length} sub="never more than people − 1" /></>}
      note="Split ₹1,000 between three people and look at the parts: one of them is a paisa larger, so nothing is lost."
    />
  );
}

const GOODS = [['A1', '🍟 Chips', 25], ['B1', '💧 Water', 20], ['C1', '🍫 Chocolate', 40]];
export function VendingSim() {
  const START = { 50: 0, 20: 2, 10: 1, 5: 0 }; const [st, setSt] = useState('Idle'); const [credit, setCredit] = useState(0); const [coins, setCoins] = useState(START); const [stock, setStock] = useState({ A1: 2, B1: 1, C1: 2 }); const [log, add, clear] = useLines();
  const insert = (c) => { if (st === 'OutOfService') { add('Refused: out of service.', 'bad'); return; } setCredit(credit + c); setCoins({ ...coins, [c]: coins[c] + 1 }); if (st === 'Idle') { setSt('HasMoney'); add(`+${c}. State: Idle → HasMoney.`, 'ok'); } else add(`+${c}. Credit ${credit + c}.`, 'ok'); };
  const give = (list) => { const n = { ...coins }; list.forEach((c) => { n[c] -= 1; }); setCoins(n); setCredit(0); setSt('Idle'); };
  const select = ([code, name, price]) => {
    if (st !== 'HasMoney') { add(st === 'Idle' ? 'Refused by Idle: insert money first.' : 'Refused: out of service.', 'bad'); return; }
    if (!stock[code]) { add('Sold out. Your credit is kept.', 'bad'); return; }
    if (credit < price) { add(`Needs ${price - credit} more.`, 'warn'); return; }
    const ch = change(credit - price, coins); if (!ch) { add(`Cannot give ${credit - price} in change. Nothing is sold, and the credit stays.`, 'bad'); return; }
    setStock({ ...stock, [code]: stock[code] - 1 }); give(ch); add(`${name} delivered. Change: ${ch.length ? ch.join(' + ') : 'none'}. HasMoney → Idle.`, 'ok');
  };
  const cancel = () => { if (st !== 'HasMoney') { add('Nothing to cancel.', ''); return; } const c = change(credit, coins); give(c); add(`Refund: ${c.join(' + ')}. HasMoney → Idle.`, 'ok'); };
  return (
    <Demo
      stage={<>
        <div className="lbo-states">{['Idle', 'HasMoney', 'OutOfService'].map((s) => <span key={s} className={st === s ? 'on' : ''}>{s}</span>)}</div>
        <div className="pb-servers three">{GOODS.map((g) => <button key={g[0]} className="pb-server lbo-good" onClick={() => select(g)}><b>{g[1]}</b><span>{g[2]}</span><small className="pb-dim">{stock[g[0]] ? `${stock[g[0]]} left` : 'sold out'}</small></button>)}</div>
        <Lines items={log} />
      </>}
      controls={<>
        <h4 className="pb-h4">Insert a coin</h4><div className="pb-row">{[5, 10, 20, 50].map((c) => <Btn key={c} small onClick={() => insert(c)}>{c}</Btn>)}</div>
        <Btn onClick={cancel}>Cancel and refund</Btn>
        <Btn small tone="danger" onClick={() => { if (st === 'HasMoney') cancel(); setSt(st === 'OutOfService' ? 'Idle' : 'OutOfService'); }}>{st === 'OutOfService' ? 'Switch on' : 'Switch off'}</Btn>
        <Btn small onClick={() => { setSt('Idle'); setCredit(0); setCoins(START); setStock({ A1: 2, B1: 1, C1: 2 }); clear(); }}>↺ Reset</Btn>
        <p className="pb-dim small">Coins inside: {[50, 20, 10, 5].map((c) => `${coins[c]}×${c}`).join(', ')}</p>
      </>}
      stats={<><Stat label="State" value={st} tone={st === 'HasMoney' ? 'ok' : ''} /><Stat label="Credit" value={credit} /></>}
      note="Insert 50 and choose Chips (25). The machine has no 5, so it cannot return 25 and refuses the sale. Insert a 5 and try again."
    />
  );
}

export function SchedulerSim() {
  const [, force] = useState(0); const S = useRef({ now: 0, q: [], done: [], id: 0 }).current; const [poll, setPoll] = useState(false); const [log, add] = useLines(5);
  useTick(() => {
    S.now += 0.1; const check = !poll || Math.round(S.now * 10) % 20 === 0;
    if (check) for (;;) { S.q.sort((a, b) => a.at - b.at || a.id - b.id); const j = S.q[0]; if (!j || j.at > S.now + 1e-9) break; S.q.shift(); if (j.off) continue; const late = S.now - j.at; add(`▶ ${j.name} ran at ${S.now.toFixed(1)} s${late > 0.15 ? `, ${late.toFixed(1)} s late` : ''}`, late > 0.15 ? 'warn' : 'ok'); if (j.every) S.q.push({ ...j, id: S.id++, at: S.now + j.every }); }
    force((x) => x + 1);
  }, 100);
  const put = (name, d, every) => { S.q.push({ id: S.id++, name, at: S.now + d, every }); S.q.sort((a, b) => a.at - b.at); force((x) => x + 1); };
  const next = S.q[0];
  return (
    <Demo
      stage={<>
        <div className="pb-ctl-head"><span>Clock</span><b>{S.now.toFixed(1)} s</b></div>
        <p className="pb-flag">{poll ? '🔁 The timer wakes every 2 s to look, even when there is nothing to do.' : next ? `😴 The timer sleeps exactly ${Math.max(0, next.at - S.now).toFixed(1)} s, until “${next.name}”.` : '😴 The queue is empty. The timer sleeps until someone signals.'}</p>
        <div className="pb-col">{S.q.map((j, i) => <div key={j.id} className={`lbo-job ${j.off ? 'off' : ''}`}><b>{i === 0 ? '⏭ ' : ''}{j.name}</b><Meter value={Math.max(0, j.at - S.now)} max={10} tone="info" label={j.off ? 'cancelled, removed later' : `due at ${j.at.toFixed(1)} s`} right={j.every ? `every ${j.every} s` : 'once'} /><Btn small disabled={j.off} onClick={() => { j.off = true; force((x) => x + 1); }}>Cancel</Btn></div>)}{!S.q.length && <p className="pb-dim small">No jobs waiting.</p>}</div>
        <Lines items={log} />
      </>}
      controls={<>
        <Btn onClick={() => put('Report', 8)}>Once, in 8 s</Btn><Btn onClick={() => put('Reminder', 1.5)}>Once, in 1.5 s</Btn><Btn onClick={() => put('Heartbeat', 3, 3)}>Every 3 s</Btn>
        <Seg label="How the timer waits" value={poll} onChange={setPoll} options={[{ v: false, l: 'Condition' }, { v: true, l: 'Poll every 2 s' }]} />
        <Btn small onClick={() => { S.q = []; force((x) => x + 1); }}>↺ Clear jobs</Btn>
      </>}
      stats={<><Stat label="Jobs in the heap" value={S.q.length} /><Stat label="Next due" value={next ? `${Math.max(0, next.at - S.now).toFixed(1)} s` : '—'} /></>}
      note="Add the 8 s job, then the 1.5 s job. With a condition, the timer is woken and changes its plan at once. With polling, jobs run late."
    />
  );
}

/* machine-coding problem id -> simulator */
export const LLD_LABS = { 'lru-cache': LruSim, 'parking-lot': ParkingSim, elevator: ElevatorSim, 'rate-limiter-lld': LimiterSim, splitwise: SplitSim, 'vending-machine': VendingSim };
