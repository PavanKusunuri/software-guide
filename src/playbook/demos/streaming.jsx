import { useMemo, useRef, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, Log, LineChart, Legend, useTick, fmtN } from '../ui.jsx';
import * as M from './models.js';

let uid = 0; const line = (text, tone = '') => ({ id: (uid += 1), text, tone });
const COL = ['#4cc9f0', '#ff7a59', '#3ddc84', '#b57bff', '#f5c542', '#ff6fae'];

/* 67 */
const KEYS = ['order A', 'order B', 'order C', 'order D', 'order E'];
const emptyLog = (p) => ({ parts: Array.from({ length: p }, () => []), off: Array(p).fill(0) });
export function KafkaDemo() {
  const [P, setP] = useState(3); const [C, setC] = useState(3); const [slow, setS] = useState(false); const [auto, setA] = useState(false); const [st, setSt] = useState(() => emptyLog(3)); const [done, setD] = useState(0); const n = useRef(0); const t = useRef(0);
  const put = (key) => { n.current += 1; const e = { k: key, n: n.current }; const p = M.hash32(`order-${'ABCDE'[key]}-2`) % P; setSt((s) => ({ ...s, parts: s.parts.map((x, i) => (i === p ? [...x, e] : x)) })); };
  useTick(() => { t.current += 1; if (auto) { put(Math.floor(Math.random() * 5)); put(Math.floor(Math.random() * 5)); } setSt((s) => { const busy = slow && t.current % 4; const off = s.off.map((o, i) => (o < s.parts[i].length && !busy && C > 0 ? o + (C > 1 || t.current % P === i ? 1 : 0) : o)); const d = off.reduce((a, b) => a + b, 0) - s.off.reduce((a, b) => a + b, 0); if (d) setD((x) => x + d); return d ? { ...s, off } : s; }); }, 500);
  const lag = st.parts.reduce((a, p, i) => a + p.length - st.off[i], 0); const owner = (i) => (C ? (i % C) + 1 : null);
  const size = (p) => { setP(p); setSt(emptyLog(p)); setD(0); n.current = 0; };
  return (
    <Demo
      stage={<>
        {st.parts.map((p, i) => <div key={i} className="pb-card slim"><div className="pb-meter-head"><span>Partition {i} → consumer {owner(i) || '—'}</span><span>offset {st.off[i]} of {p.length}</span></div><div className="pb-row tight" style={{ minHeight: 28, flexWrap: 'nowrap', overflow: 'hidden' }}>{p.slice(-14).map((e, k) => { const idx = Math.max(0, p.length - 14) + k; return <span key={e.n} style={{ flex: 'none', padding: '2px 7px', borderRadius: 6, fontSize: 12, fontWeight: 700, color: '#0a0c16', background: COL[e.k], opacity: idx < st.off[i] ? 0.35 : 1 }}>{'ABCDE'[e.k]}{e.n}</span>; })}</div></div>)}
        <p className="pb-dim small">Faded = already read, but still stored.</p>
        <div className="pb-row">{KEYS.map((k, i) => <Btn small key={k} onClick={() => put(i)}>+ {k}</Btn>)}<Btn small tone="primary" onClick={() => setA(!auto)}>{auto ? 'Stop traffic' : 'Start traffic'}</Btn></div>
      </>}
      controls={<>
        <Seg label="Partitions" value={P} onChange={size} options={[1, 2, 3, 4].map((v) => ({ v, l: v }))} />
        <Slider label="Consumers in the group" value={C} min={1} max={5} onChange={setC} />
        <Check label="Slow consumers" checked={slow} onChange={setS} />
        <Btn onClick={() => setSt({ ...st, off: st.off.map(() => 0) })}>⏪ Replay from the start</Btn>
        <Btn small onClick={() => { setA(false); size(P); }}>Clear</Btn>
      </>}
      stats={<><Stat label="Lag" value={lag} tone={lag > 12 ? 'bad' : lag > 4 ? 'warn' : 'ok'} sub="records not read yet" /><Stat label="Idle consumers" value={Math.max(0, C - P)} tone={C > P ? 'warn' : 'ok'} /><Stat label="Records processed" value={done} sub="replay counts again" /></>}
      note="Follow one letter: its numbers always rise inside its partition. Between partitions there is no order at all."
    />
  );
}

/* 68 */
export function DeliveryDemo() {
  const [mode, setM] = useState('work'); const [dedup, setD] = useState(false); const [crash, setC] = useState(30); const [poison, setP] = useState(false); const [dlq, setQ] = useState(false); const [res, setR] = useState(null);
  const run = () => { const out = []; let blocked = false; for (let i = 1; i <= 24; i += 1) { if (blocked) { out.push('wait'); continue; } if (poison && i === 9) { if (dlq) out.push('dlq'); else { out.push('stuck'); blocked = true; } continue; } if (mode === 'ack') { out.push(Math.random() * 100 < crash ? 0 : 1); continue; } let n = 1; while (Math.random() * 100 < crash && n < 6) n += 1; out.push(dedup ? 1 : n); } setR(out); };
  const cnt = (f) => (res ? res.filter(f).length : 0); const lost = cnt((x) => x === 0); const dup = cnt((x) => x > 1); const wait = cnt((x) => x === 'wait' || x === 'stuck');
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">24 orders. The worker sometimes crashes <b>between</b> charging and confirming.</p>
        <div className="pb-cons" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(62px, 1fr))', gap: 6 }}>{(res || Array(24).fill(null)).map((x, i) => <div key={i} className="pb-region" style={{ padding: 6, borderColor: x === null ? undefined : x === 1 ? '#2ecc71' : x === 'wait' ? '#8c95aa' : x === 'dlq' ? '#b57bff' : '#ff3b4e' }}><small>#{i + 1}</small><b>{x === null ? '·' : x === 'wait' ? '⏳' : x === 'stuck' ? '☠️' : x === 'dlq' ? '📥' : x === 0 ? 'lost' : `${x}×`}</b></div>)}</div>
        <Btn tone="primary" onClick={run}>Process 24 orders</Btn>
        {res && <p className={`pb-verdict ${lost || dup || wait ? 'bad' : 'ok'}`}>{wait ? `Order 9 fails every time and blocks ${wait - 1} others behind it.` : lost ? `${lost} customers were never charged. Nobody will notice.` : dup ? `${dup} customers were charged more than once.` : `Every good order was charged exactly once.${poison ? ' The bad one is parked for a human.' : ''}`}</p>}
      </>}
      controls={<>
        <Seg label="Order of steps" value={mode} onChange={(v) => { setM(v); setR(null); }} options={[{ v: 'ack', l: 'Confirm first' }, { v: 'work', l: 'Work first' }]} />
        <Check label="Remember message IDs" checked={dedup} onChange={(v) => { setD(v); setR(null); }} hint="Saved in the same transaction as the charge." />
        <Slider label="Crash chance" value={crash} min={0} max={60} step={5} onChange={setC} fmt={(v) => `${v}%`} />
        <Check label="Order 9 is broken (poison)" checked={poison} onChange={(v) => { setP(v); setR(null); }} />
        <Check label="Dead-letter queue" checked={dlq} onChange={(v) => { setQ(v); setR(null); }} />
      </>}
      stats={<><Stat label="Guarantee" value={mode === 'ack' ? 'at most once' : dedup ? 'effect once' : 'at least once'} tone={mode === 'work' && dedup ? 'ok' : 'warn'} /><Stat label="Never charged" value={lost} tone={lost ? 'bad' : 'ok'} /><Stat label="Charged twice or more" value={dup} tone={dup ? 'bad' : 'ok'} /></>}
      note="You cannot remove the gap between working and confirming. You can only make repeating harmless."
    />
  );
}

/* 69 */
export function BackpressureDemo() {
  const [rate, setR] = useState(1300); const [lim, setL] = useState(false); const [prio, setP] = useState(false); const [calm, setC] = useState(false); const cap = 1000;
  const d = useMemo(() => M.overload({ rate, cap, limit: lim ? 1000 : 0, calm: calm ? 30 : 0 }), [rate, lim, calm]); const end = d[calm ? 29 : 59]; const good = d.reduce((a, x) => a + x.good, 0) / 60; const over = Math.max(0, rate - cap); const recover = calm ? d.findIndex((x, i) => i >= 30 && x.wait <= 1.01) - 30 : null;
  const pay = rate * 0.3; const search = rate * 0.4; const jobs = rate * 0.3; const okAll = lim ? Math.min(1, cap / rate) : good / rate; const share = prio && lim ? [1, Math.min(1, (cap - pay) / search), Math.max(0, Math.min(1, (cap - pay - search) / jobs))] : [okAll, okAll, okAll].map((x) => Math.min(1, x));
  return (
    <Demo
      stage={<>
        <LineChart series={[{ label: 'Useful answers', data: d.map((x) => x.good), color: '#3ddc84', area: true }, { label: 'Arriving', data: d.map((x) => (calm && x.t >= 30 ? 800 : rate)), color: '#ff7a59', dash: '5 4' }]} yMax={2200} xLabel="60 seconds" hlines={[{ y: cap, label: 'capacity', color: '#4cc9f0' }]} />
        <Legend items={[{ label: 'useful answers per second', color: '#3ddc84' }, { label: 'arriving per second', color: '#ff7a59' }]} />
        <h4 className="pb-h4">Who gets served{calm ? ' (during the overload)' : ''}?</h4>
        {[['💳 Payments', 0], ['🔎 Searches', 1], ['🧹 Background jobs', 2]].map(([l, i]) => <Meter key={l} label={l} right={`${Math.round(share[i] * 100)}%`} value={share[i]} tone={share[i] > 0.95 ? 'ok' : share[i] > 0.5 ? 'warn' : 'bad'} />)}
      </>}
      controls={<>
        <Slider label="Arriving per second" value={rate} min={600} max={2000} step={50} onChange={setR} />
        <Check label="Limit the queue (1 s of work)" checked={lim} onChange={setL} hint="Everything above gets a quick 503." />
        <Check label="Drop unimportant work first" checked={prio} onChange={setP} hint="Only has an effect with a limited queue." />
        <Check label="Traffic calms down after 30 s" checked={calm} onChange={setC} hint="Back to 800 per second." />
      </>}
      stats={<><Stat label="Waiting time" value={`${end.wait.toFixed(1)} s`} sub={calm ? 'at the peak' : 'after one minute'} tone={end.wait > 10 ? 'bad' : end.wait > 4 ? 'warn' : 'ok'} /><Stat label="Useful answers" value={`${Math.round(good)}/s`} sub="average; users leave after 10 s" tone={good < 800 && rate >= 1000 ? 'bad' : 'ok'} /><Stat label="Rejected quickly" value={lim ? `${over}/s` : '0/s'} />{calm && <Stat label="Back to normal after" value={recover < 0 ? 'more than 30 s' : `${recover} s`} tone={recover < 0 ? 'bad' : 'ok'} />}</>}
      note="Without a limit the server is 100% busy the whole time, and almost all of its work is thrown away. That is the difference between throughput and goodput."
    />
  );
}

/* 70 */
export function OutboxDemo() {
  const [mode, setM] = useState('save'); const [s, setS] = useState({ o: 0, e: 0, box: 0 }); const [log, setL] = useState([]); const say = (t, c) => setL((l) => [line(t, c), ...l]); const reset = (m) => { setM(m); setS({ o: 0, e: 0, box: 0 }); setL([]); };
  const go = (crash) => {
    if (mode === 'outbox') { setS({ ...s, o: s.o + 1, box: s.box + 1 }); say(crash ? 'Order and outbox row saved together. The server crashed right after: no harm done.' : 'Order and outbox row saved in one transaction.', 'ok'); return; }
    if (mode === 'save') { setS({ ...s, o: s.o + 1, e: s.e + (crash ? 0 : 1) }); say(crash ? 'Order saved… 💥 crash. The event was never sent.' : 'Order saved, event sent.', crash ? 'bad' : 'ok'); } else { setS({ ...s, o: s.o + (crash ? 0 : 1), e: s.e + 1 }); say(crash ? 'Event sent… 💥 crash. The order was never saved.' : 'Event sent, order saved.', crash ? 'bad' : 'ok'); }
  };
  const relay = (crash) => { if (!s.box) return; setS({ ...s, e: s.e + s.box, box: crash ? s.box : 0 }); say(crash ? `Relay sent ${s.box}, then crashed before marking them. They will be sent again (consumers skip repeats).` : `Relay sent ${s.box} event${s.box > 1 ? 's' : ''} and marked them.`, crash ? 'warn' : 'ok'); };
  const unique = mode === 'outbox' ? s.o - (s.box && s.e < s.o ? s.box : 0) : s.e; const diff = mode === 'outbox' ? 0 : s.o - s.e;
  return (
    <Demo
      stage={<>
        <div className="pb-cap"><div className="pb-card slim"><b>🗄️ Database</b><small>{s.o} orders</small>{mode === 'outbox' && <small>{s.box} events waiting in the outbox</small>}</div><div className="pb-link">{mode === 'outbox' ? 'relay →' : '→'}</div><div className={`pb-card slim ${diff ? 'danger' : ''}`}><b>📢 Broker → warehouse</b><small>{s.e} events delivered</small></div></div>
        <div className="pb-row"><Btn tone="primary" onClick={() => go(false)}>New order</Btn><Btn tone="danger" onClick={() => go(true)}>New order + crash 💥</Btn>{mode === 'outbox' && <><Btn onClick={() => relay(false)} disabled={!s.box}>Relay runs</Btn><Btn tone="danger" onClick={() => relay(true)} disabled={!s.box}>Relay runs + crash 💥</Btn></>}</div>
        <Log items={log} />
      </>}
      controls={<Seg label="How to publish" value={mode} onChange={reset} options={[{ v: 'save', l: 'Save, then publish' }, { v: 'pub', l: 'Publish, then save' }, { v: 'outbox', l: 'Outbox' }]} />}
      stats={<><Stat label="Orders without an event" value={mode === 'outbox' ? 0 : Math.max(0, diff)} tone={diff > 0 ? 'bad' : 'ok'} sub={mode === 'outbox' && s.box ? `${s.box} still on the way` : 'lost for ever'} /><Stat label="Events without an order" value={Math.max(0, -diff)} tone={diff < 0 ? 'bad' : 'ok'} /><Stat label="Repeated events" value={mode === 'outbox' ? Math.max(0, s.e - unique) : 0} tone={mode === 'outbox' && s.e > unique ? 'warn' : 'ok'} sub="harmless if recognised" /></>}
      note="The outbox turns “maybe lost for ever” into “maybe a little late, maybe twice”. Both of those can be handled."
    />
  );
}

/* 71 */
export function StreamDemo() {
  const [by, setB] = useState('proc'); const [late, setL] = useState(30); const [wait, setW] = useState(0); const [fix, setF] = useState(false); const evs = useMemo(() => M.lateEvents(late), [late]); const w = M.windows(evs, { by, wait, fix }); const drop = w.reduce((a, x) => a + x.dropped, 0); const wrong = w.filter((x) => x.n + x.fixed !== x.truth).length;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Orders per minute. Exactly the same number really happened in every minute. Dashed line = <b>truth</b>.</p>
        <svg className="pb-svg" viewBox="0 0 560 190" role="img" aria-label="Orders per window compared with the true number">
          {w.map((x, i) => <g key={i}><rect x={20 + i * 66} y={160 - x.n * 8} width="46" height={x.n * 8} rx="4" fill={x.n === x.truth ? '#3ddc84' : '#f5c542'} /><rect x={20 + i * 66} y={160 - (x.n + x.fixed) * 8} width="46" height={x.fixed * 8} rx="4" fill="#b57bff" /><line x1={14 + i * 66} x2={72 + i * 66} y1={160 - x.truth * 8} y2={160 - x.truth * 8} stroke="#fff" strokeDasharray="4 3" /><text x={43 + i * 66} y="178" textAnchor="middle" className="cdn-s">12:0{i}</text><text x={43 + i * 66} y={152 - (x.n + x.fixed) * 8} textAnchor="middle" className="cdn-t">{x.n + x.fixed}</text></g>)}
        </svg>
        <Legend items={[{ label: 'correct', color: '#3ddc84' }, { label: 'wrong', color: '#f5c542' }, ...(fix ? [{ label: 'added later as a correction', color: '#b57bff' }] : [])]} />
      </>}
      controls={<>
        <Seg label="Count by" value={by} onChange={setB} options={[{ v: 'proc', l: 'Arrival time' }, { v: 'event', l: 'Event time' }]} />
        <Slider label="Events that arrive late" value={late} min={0} max={60} step={5} onChange={setL} fmt={(v) => `${v}%`} hint="Up to two minutes late." />
        <Slider label="Wait for stragglers" value={wait} min={0} max={120} step={10} onChange={setW} fmt={(v) => `${v} s`} disabled={by === 'proc'} />
        {by === 'event' && <Check label="Publish early, correct later" checked={fix} onChange={setF} />}
      </>}
      stats={<><Stat label="Wrong minutes" value={`${wrong} of 8`} tone={wrong ? 'bad' : 'ok'} /><Stat label="Events dropped" value={drop} tone={drop ? 'bad' : 'ok'} /><Stat label="First result after" value={by === 'proc' ? 'at once' : `${wait} s`} sub="after the minute has ended" tone={wait > 60 ? 'warn' : 'ok'} /></>}
      note="The late events belong to the minute in which they happened. Counting them when they arrive moves them into the wrong bar."
    />
  );
}

/* 72 */
export function MapReduceDemo() {
  const [kind, setK] = useState('even'); const [comb, setC] = useState(false); const [step, setS] = useState(0); const [dead, setD] = useState(false); const r = M.mapReduce(kind, comb); const raw = M.mapReduce(kind, false).sent; const max = Math.max(...r.load);
  const pills = (a, i) => a.map(([w, n], k) => <span key={`${i}${k}`} style={{ background: COL[M.hash32(w) % 3], color: '#0a0c16', borderRadius: 6, padding: '1px 7px', fontSize: 12, fontWeight: 700 }}>{w}:{n}</span>);
  return (
    <Demo
      stage={<>
        <div className="pb-stages">{['1 Split', '2 Map', '3 Shuffle', '4 Reduce'].map((x, i) => <span key={x} className={i <= step ? 'lit' : 'off'}>{x}</span>)}</div>
        <div className="pb-servers three">{r.maps.map((m, i) => <div key={i} className={`pb-server ${dead && i === 1 ? 'dead' : ''}`}><b>Mapper {i + 1}{dead && i === 1 ? ' 💥' : ''}</b><small className="pb-dim">“{M.TEXTS[kind][i]}”</small>{step >= 1 && !(dead && i === 1) && <div className="pb-row tight">{pills(m, i)}</div>}</div>)}</div>
        {dead && <p className="pb-flag warn">Mapper 2 died. Only its piece of the text is given to another machine; mappers 1 and 3 keep their results. <Btn small onClick={() => setD(false)}>Run its piece elsewhere</Btn></p>}
        {step >= 2 && !dead && <p className="pb-hintline">The colour shows which reducer receives the word. <b>{r.sent}</b> pairs cross the network.</p>}
        {step >= 2 && !dead && <div className="pb-servers three">{r.red.map((x, i) => <div key={i} className={`pb-server ${r.load[i] === max && max > r.sent / 2 ? 'hot' : ''}`}><b style={{ color: COL[i] }}>Reducer {i + 1}</b><small>{r.load[i]} pairs received</small>{step >= 3 && <div className="pb-kv">{Object.entries(x).map(([w, n]) => [<span key={w}>{w}</span>, <b key={`${w}n`}>{n}</b>])}</div>}</div>)}</div>}
      </>}
      controls={<>
        <Btn tone="primary" onClick={() => setS(Math.min(3, step + 1))} disabled={step === 3 || dead}>Next step</Btn><Btn small onClick={() => { setS(0); setD(false); }}>Start again</Btn>
        <Check label="Combiner: add up locally first" checked={comb} onChange={setC} />
        <Seg label="Text" value={kind} onChange={setK} options={[{ v: 'even', l: 'Normal' }, { v: 'skew', l: 'Skewed' }]} />
        <Btn tone="danger" onClick={() => setD(true)} disabled={step < 1 || dead}>💥 Kill mapper 2</Btn>
      </>}
      stats={<><Stat label="Pairs over the network" value={r.sent} sub={comb ? `instead of ${raw}` : 'try the combiner'} tone={comb ? 'ok' : ''} /><Stat label="Busiest reducer" value={`${Math.round((max / r.sent) * 100)}%`} sub="of all pairs (33% is fair)" tone={max / r.sent > 0.6 ? 'bad' : 'ok'} /></>}
      note="A combiner also softens skew, because a million times “go” becomes one pair per mapper. It works for sums and counts, but not directly for averages."
    />
  );
}

/* 73 */
const plays = M.songPlays();
export function SketchDemo() {
  const [tab, setT] = useState('hll'); const h = useRef(M.hllNew()); const [v, setV] = useState({ real: 0, est: 0, adds: 0 }); const [w, setW] = useState(64);
  const add = (from, n) => { for (let i = 0; i < n; i += 1) M.hllAdd(h.current, `visitor-${from + i}`); setV((x) => ({ real: Math.max(x.real, from + n), est: Math.round(M.hllCount(h.current)), adds: x.adds + n })); };
  const { top, err } = useMemo(() => { const real = {}; plays.forEach((x) => { real[x] = (real[x] || 0) + 1; }); const q = M.countMin(plays, w); const rows = Object.entries(real).map(([k, n]) => ({ k, n, e: q(k) })); const best = new Set([...rows].sort((a, b) => b.n - a.n).slice(0, 5).map((x) => x.k)); const guess = [...rows].sort((a, b) => b.e - a.e).slice(0, 5).map((x) => ({ ...x, ok: best.has(x.k) })); const rare = [...rows].sort((a, b) => a.n - b.n).slice(0, 100); return { top: guess, err: rare.reduce((a, x) => a + (x.e - x.n), 0) / 100 }; }, [w]);
  const tabs = <Seg label="Sketch" value={tab} onChange={setT} options={[{ v: 'hll', l: 'HyperLogLog' }, { v: 'cms', l: 'Count-Min / Top-K' }]} />;
  if (tab === 'hll') return <Demo
    stage={<><p className="pb-hintline">1,024 tiny counters. Brighter = a longer run of zeros was seen.</p><div className="pb-dots" style={{ gridTemplateColumns: 'repeat(32, 1fr)', gap: 2 }}>{Array.from(h.current.m.slice(0, 256)).map((x, i) => <i key={i} style={{ background: `rgba(76,201,240,${0.08 + x / 16})` }} />)}</div><p className="pb-dim small">The first 256 of 1,024 are shown.</p><div className="pb-row"><Btn onClick={() => add(v.real, 1000)}>+1,000 new visitors</Btn><Btn tone="primary" onClick={() => add(v.real, 100000)}>+100,000 new</Btn><Btn onClick={() => add(0, v.real)} disabled={!v.real}>The same visitors again</Btn><Btn small onClick={() => { h.current = M.hllNew(); setV({ real: 0, est: 0, adds: 0 }); }}>Reset</Btn></div></>}
    controls={tabs}
    stats={<><Stat label="Really different" value={v.real.toLocaleString('en-US')} /><Stat label="Estimate" value={v.est.toLocaleString('en-US')} tone="ok" sub={v.real ? `error ${(Math.abs(v.est / v.real - 1) * 100).toFixed(1)}%` : ''} /><Stat label="Visits recorded" value={fmtN(v.adds)} /><Stat label="Memory" value="under 1 KB" tone="ok" sub={`exact: about ${fmtN(v.real * 16)} bytes`} /></>}
    note="With 1,024 counters the usual error is about 3%. Redis uses 16,384 counters, which gives about 0.8%." />;
  return <Demo
    stage={<><p className="pb-hintline">20,000 plays of 500 songs. The sketch’s idea of the top 5:</p><table className="pb-table"><thead><tr><th>song</th><th>estimate</th><th>truth</th><th /></tr></thead><tbody>{top.map((x) => <tr key={x.k}><td>{x.k}</td><td>{x.e}</td><td>{x.n}</td><td className={x.ok ? 'ok' : 'bad'}>{x.ok ? '✓ in the real top 5' : '✗ wrong'}</td></tr>)}</tbody></table></>}
    controls={<>{tabs}<Seg label="Cells per row (4 rows)" value={w} onChange={setW} options={[8, 16, 64, 256, 1024].map((x) => ({ v: x, l: x }))} /></>}
    stats={<><Stat label="Top 5 correct" value={`${top.filter((x) => x.ok).length} of 5`} tone={top.every((x) => x.ok) ? 'ok' : 'bad'} /><Stat label="Rare songs counted too high by" value={Math.round(err)} tone={err > 50 ? 'bad' : err > 5 ? 'warn' : 'ok'} sub="plays, on average" /><Stat label="Memory" value={`${fmtN(w * 4 * 4)} bytes`} /></>}
    note="Collisions hurt rare items most, because a few extra counts are a lot for them. The big hits are found even with a small table." />;
}

/* 74 */
const COLS = ['id', 'date', 'country', 'amount', 'name', 'address', 'items', 'notes'];
export function OlapDemo() {
  const [store, setS] = useState('row'); const [q, setQ] = useState('sum'); const [zip, setZ] = useState(false); const need = q === 'sum' ? [2, 3] : COLS.map((_, i) => i); const rows = 8;
  const touched = (r, c) => (store === 'row' ? (q === 'sum' ? true : r === 3) : q === 'sum' ? need.includes(c) : r === 3); const useful = (r, c) => (q === 'sum' ? need.includes(c) : r === 3);
  const gb = q === 'sum' ? (store === 'row' ? 80 / (zip ? 2 : 1) : 20 / (zip ? 8 : 1)) : null; const places = q === 'one' ? (store === 'row' ? 1 : 8) : null;
  return (
    <Demo
      stage={<>
        <pre className="pb-code sql">{q === 'sum' ? 'SELECT country, sum(amount) FROM orders GROUP BY country;' : 'SELECT * FROM orders WHERE id = 4;'}</pre>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(8, minmax(0,1fr))`, gap: store === 'row' ? '8px 1px' : '1px 8px' }}>{COLS.map((c) => <small key={c} className="pb-dim" style={{ fontSize: 10.5, overflow: 'hidden' }}>{c}</small>)}{Array.from({ length: rows * 8 }, (_, i) => { const r = Math.floor(i / 8); const c = i % 8; return <i key={i} style={{ height: 16, borderRadius: 3, background: touched(r, c) ? (useful(r, c) ? '#3ddc84' : '#ff7a59') : 'rgba(255,255,255,.09)' }} />; })}</div>
        <Legend items={[{ label: 'read and needed', color: '#3ddc84' }, { label: 'read for nothing', color: '#ff7a59' }, { label: 'not touched', color: '#444b60' }]} />
      </>}
      controls={<>
        <Seg label="Layout on disk" value={store} onChange={setS} options={[{ v: 'row', l: 'Row store' }, { v: 'col', l: 'Column store' }]} />
        <Seg label="Question" value={q} onChange={setQ} options={[{ v: 'sum', l: 'Revenue per country' }, { v: 'one', l: 'Show one whole order' }]} />
        <Check label="Compression" checked={zip} onChange={setZ} hint="Similar values next to each other shrink more." />
      </>}
      stats={q === 'sum' ? <><Stat label="Read from disk" value={`${gb} GB`} tone={gb > 30 ? 'bad' : 'ok'} sub="of an 80 GB table" /><Stat label="Time at 1 GB/s" value={`${gb} s`} tone={gb > 30 ? 'bad' : 'ok'} /></> : <><Stat label="Separate places to read" value={places} tone={places > 1 ? 'warn' : 'ok'} sub={places > 1 ? 'one per column' : 'everything together'} /><Stat label="Better for this question" value="Row store" /></>}
      note="Assumed compression: 2× for mixed rows, 8× for single columns. Your numbers depend on your data, but the direction is always the same."
    />
  );
}

/* 75 */
export function EventSourcingDemo() {
  const [evs, setE] = useState([{ t: 'Opened', d: 0 }, { t: 'Deposited 500', d: 500 }, { t: 'Withdrew 160', d: -160 }]); const [at, setAt] = useState(3); const [snap, setSn] = useState(false); const [ask, setAsk] = useState(false);
  const add = (t, d) => { if (evs.length > 23) return; setE([...evs, { t, d }]); setAt(evs.length + 1); }; const bal = M.replay(evs); const cut = Math.floor(at / 5) * 5; const played = snap ? at - cut : at; const out = evs.filter((e) => e.t.startsWith('Withdrew')); let low = 0; evs.reduce((b, e) => { const x = b + e.d; if (evs.indexOf(e) > 0) low = low === 0 ? x : Math.min(low, x); return x; }, 0);
  return (
    <Demo
      stage={<>
        <div className="pb-ledger" style={{ maxHeight: 250, overflow: 'auto' }}>{evs.map((e, i) => <span key={i} style={{ opacity: i < at ? 1 : 0.3 }}>{i + 1}. {e.t}{snap && (i + 1) % 5 === 0 ? ` 📸 snapshot: ${M.replay(evs.slice(0, i + 1))}` : ''}</span>)}</div>
        <Slider label="Travel in time" value={at} min={1} max={evs.length} onChange={setAt} fmt={(v) => (v === evs.length ? 'now' : `after event ${v}`)} />
        {ask && <p className="pb-flag">📊 “How often was money taken out, and what was the lowest balance?” → <b>{out.length} times, lowest {low}</b>. Nobody planned this report, but the facts were there.</p>}
      </>}
      controls={<>
        <Btn onClick={() => add('Deposited 100', 100)}>Deposit 100</Btn><Btn onClick={() => add('Withdrew 50', -50)} disabled={bal < 50}>Withdraw 50</Btn>
        <Btn onClick={() => { const l = [...evs].reverse().find((e) => e.d !== 0 && !e.t.startsWith('Correction')); if (l) add(`Correction of “${l.t}”: ${l.d > 0 ? '−' : '+'}${Math.abs(l.d)}`, -l.d); }}>Correct the last mistake</Btn>
        <Btn onClick={() => setAsk(!ask)}>🔎 New question</Btn>
        <Check label="Snapshot after every 5 events" checked={snap} onChange={setSn} />
      </>}
      stats={<><Stat label={at === evs.length ? 'Balance now' : `Balance after event ${at}`} value={M.replay(evs.slice(0, at))} tone="ok" /><Stat label="Events replayed" value={played} sub={snap && cut ? `starting from snapshot ${cut}` : 'from the beginning'} /><Stat label="Events changed or deleted" value="0" tone="ok" /></>}
      note="The balance is not stored anywhere. It is calculated from the facts each time you move the slider."
    />
  );
}
