import { useMemo, useState } from 'react';
import { Demo, Slider, Seg, Btn, Stat, Meter, Check, LineChart, Legend, fmtMs, fmtN, rng } from '../ui.jsx';
import { newRaft, elect, clientWrite, setUp, setSplit, leaders, gossipRound, MIG_STEPS, migrate } from './adv.js';

const useMsgs = () => { const [m, setM] = useState([]); return [m, (text, tone) => setM((x) => [{ id: Date.now() + Math.random(), text, tone }, ...x].slice(0, 5)), () => setM([])]; };
const Msgs = ({ items }) => <ul className="pb-log" aria-live="polite">{items.map((l) => <li key={l.id} className={l.tone}>{l.text}</li>)}{!items.length && <li className="dim">Nothing yet. Use the buttons.</li>}</ul>;

/* 45 · Raft ============================================================ */
export function RaftDemo() {
  const [r, setR] = useState(() => elect(newRaft(), 0).r);
  const [msgs, add, clear] = useMsgs();
  const L = leaders(r);
  const run = (id) => { const e = elect(r, id); setR(e.r); add(e.won ? `🗳️ S${id + 1} won term ${e.r.nodes[id].term} with ${e.votes} votes.` : `🗳️ S${id + 1} got ${e.votes} of the 3 votes it needs. No leader.`, e.won ? 'ok' : 'bad'); };
  const write = (id) => { const w = clientWrite(r, id); setR(w.r); const v = w.r.nodes[id].log.at(-1)?.v; add(w.ok ? `✅ ${v} is on a majority: committed.` : `⏳ S${id + 1} stored ${v} but cannot reach a majority. It is NOT committed and the client gets no success.`, w.ok ? 'ok' : 'bad'); };
  const up = r.nodes.filter((n) => n.up).length;
  return (
    <Demo
      stage={<>
        <div className={`adv-raft ${r.split ? 'split' : ''}`}>
          {r.nodes.map((n) => (
            <div key={n.id} className={`pb-server ${n.up ? '' : 'dead'} ${n.role === 'leader' && n.up ? 'flash' : ''}`}>
              <b>{!n.up ? '☠️' : n.role === 'leader' ? '👑' : '🖥️'} S{n.id + 1}</b>
              <small className="pb-dim">term {n.term} · {n.up ? n.role : 'down'}</small>
              <div className="adv-entries">{n.log.map((e, i) => <i key={i} className={i < n.commit ? 'c' : ''} title={i < n.commit ? 'committed' : 'not committed'}>{e.v}<sub>t{e.term}</sub></i>)}{!n.log.length && <span className="pb-dim small">empty log</span>}</div>
              <div className="pb-col">
                {n.up && n.role === 'leader' && <Btn small tone="primary" onClick={() => write(n.id)}>Write</Btn>}
                {n.up && n.role !== 'leader' && <Btn small onClick={() => run(n.id)}>Time out → elect</Btn>}
                <Btn small tone={n.up ? 'danger' : ''} onClick={() => { setR(setUp(r, n.id, !n.up)); add(n.up ? `☠️ S${n.id + 1} crashed.` : `🔌 S${n.id + 1} is back.`, n.up ? 'bad' : 'ok'); }}>{n.up ? 'Kill' : 'Restart'}</Btn>
              </div>
            </div>
          ))}
        </div>
        <Msgs items={msgs} />
      </>}
      controls={<>
        <Check label="Split the network" checked={r.split} onChange={(v) => { setR(setSplit(r, v)); add(v ? '✂️ S1 and S2 can no longer reach S3, S4 and S5.' : '🩹 Network healed. The higher term wins and logs are repaired.', v ? 'warn' : 'ok'); }} hint="S1, S2 on one side. S3, S4, S5 on the other." />
        <Btn small onClick={() => { setR(elect(newRaft(), 0).r); clear(); }}>↺ Reset</Btn>
        <p className="pb-dim small">Green entries are committed. Dashed ones are stored but not yet on a majority.</p>
      </>}
      stats={<>
        <Stat label="Leaders" value={L.length ? L.map((n) => `S${n.id + 1}`).join(', ') : 'none'} tone={L.length === 1 ? 'ok' : L.length ? 'warn' : 'bad'} sub={L.length > 1 ? 'the stale one cannot commit' : ''} />
        <Stat label="Nodes up" value={`${up} / 5`} tone={up >= 3 ? 'ok' : 'bad'} sub={up >= 3 ? 'a majority exists' : 'no majority: writes stop'} />
        <Stat label="Committed entries" value={Math.max(...r.nodes.map((n) => n.commit))} />
      </>}
      note="You play the clock: an election starts when you click “Time out”. A node with an old log cannot win, because voters refuse candidates that are behind them."
    />
  );
}

/* 46 · Gossip ========================================================== */
export function GossipDemo() {
  const [n, setN] = useState(40);
  const [fan, setFan] = useState(2);
  const [loss, setLoss] = useState(0);
  const [seed, setSeed] = useState(1);
  const [round, setRound] = useState(0);
  const hist = useMemo(() => {
    const rand = rng(seed * 97 + n); const out = [{ s: Array.from({ length: n }, (_, i) => i === 0), m: 0 }];
    while (out.length < 40 && !out.at(-1).s.every(Boolean)) { const g = gossipRound(out.at(-1).s, fan, loss / 100, rand); out.push({ s: g.next, m: g.msgs }); }
    return out;
  }, [n, fan, loss, seed]);
  const r = Math.min(round, hist.length - 1); const cur = hist[r].s; const know = cur.filter(Boolean).length;
  const set = (f) => (v) => { f(v); setRound(0); };
  return (
    <Demo
      stage={<>
        <div className="adv-dots">{cur.map((k, i) => <i key={i} className={k ? (hist[r - 1] && !hist[r - 1].s[i] ? 'new' : 'on') : ''} />)}</div>
        <LineChart h={130} yMax={n} series={[{ label: 'knows', color: '#3ddc84', data: hist.map((h) => h.s.filter(Boolean).length), area: true }]} vlines={[{ x: r, label: `round ${r}` }]} />
        <Legend items={[{ label: 'Nodes that know the news, by round', color: '#3ddc84' }]} />
        <div className="pb-row"><Btn tone="primary" disabled={r >= hist.length - 1} onClick={() => setRound(r + 1)}>Next round ▶</Btn><Btn onClick={() => setRound(hist.length - 1)}>⏭ Finish</Btn><Btn onClick={() => { setSeed(seed + 1); setRound(0); }}>🎲 Try again</Btn></div>
      </>}
      controls={<>
        <Slider label="Nodes" value={n} min={10} max={200} step={10} onChange={set(setN)} />
        <Slider label="Fan-out" value={fan} min={1} max={5} onChange={set(setFan)} hint="Peers each node contacts per round." />
        <Slider label="Messages lost" value={loss} min={0} max={80} step={5} onChange={set(setLoss)} fmt={(v) => `${v}%`} />
      </>}
      stats={<>
        <Stat label="Informed" value={`${know} / ${n}`} tone={know === n ? 'ok' : 'warn'} />
        <Stat label="Rounds to reach all" value={hist.length - 1} sub="in this random run" />
        <Stat label="All-to-all pings instead" value={fmtN(n * (n - 1))} tone="bad" sub="messages every round" />
        <Stat label="Gossip load per node" value={`${fan}/round`} tone="ok" sub="whatever the size" />
      </>}
      note="Going from 40 to 200 nodes adds only a couple of rounds. That is the logarithm at work."
    />
  );
}

/* 47 · SLO ============================================================= */
export function SloDemo() {
  const OPTS = [99, 99.5, 99.9, 99.95, 99.99];
  const [slo, setSlo] = useState(99.9);
  const [err, setErr] = useState(0.05);
  const [out, setOut] = useState(0);
  const [day, setDay] = useState(10);
  const allow = 100 - slo; const burn = err / allow;
  const total = 30 * 24 * 60 * (allow / 100);
  // budget left after d days, in percent; the outage (100% errors) happens on `day`
  const left = Array.from({ length: 31 }, (_, d) => 100 - (d / 30) * burn * 100 - (d > day ? (out / total) * 100 : 0));
  const dead = left.findIndex((v) => v <= 0);
  return (
    <Demo
      stage={<>
        <LineChart h={190} yMax={100} yFmt={(v) => `${Math.round(v)}%`} xLabel="day of the 30-day window" series={[{ label: 'budget', color: left[30] > 0 ? '#3ddc84' : '#ff7d89', data: left.map((v) => Math.max(0, v)), area: true }]} vlines={out ? [{ x: day, label: 'outage', color: '#f5c542' }] : []} />
        <Legend items={[{ label: 'Error budget left', color: left[30] > 0 ? '#3ddc84' : '#ff7d89' }]} />
        <p className={`pb-flag ${dead > 0 ? 'bad' : left[30] < 25 ? 'warn' : ''}`}>{dead > 0 ? `🛑 Budget spent on day ${dead}. Pause risky releases and fix reliability first.` : left[30] < 25 ? '⚠️ Close to the limit. Ship small and carefully.' : '🚀 Plenty of budget. Ship faster, or take a planned risk.'}</p>
      </>}
      controls={<>
        <Seg label="SLO over 30 days" value={slo} onChange={setSlo} options={OPTS.map((v) => ({ v, l: `${v}%` }))} />
        <Slider label="Normal error rate" value={err} min={0} max={1} step={0.01} onChange={setErr} fmt={(v) => `${v.toFixed(2)}%`} />
        <Slider label="Full outage" value={out} min={0} max={240} step={5} onChange={setOut} fmt={(v) => (v ? `${v} min` : 'none')} />
        <Slider label="Outage on day" value={day} min={1} max={29} onChange={setDay} disabled={!out} />
      </>}
      stats={<>
        <Stat label="Allowed downtime" value={total >= 60 ? `${(total / 60).toFixed(1)} h` : `${total.toFixed(1)} min`} sub="if everything failed at once" />
        <Stat label="Burn rate" value={`${burn.toFixed(2)}×`} tone={burn > 1 ? 'bad' : burn > 0.7 ? 'warn' : 'ok'} sub="1× spends it in exactly 30 days" />
        <Stat label="Left at day 30" value={`${Math.max(0, left[30]).toFixed(0)}%`} tone={left[30] <= 0 ? 'bad' : left[30] < 25 ? 'warn' : 'ok'} />
      </>}
      note="Assumes even traffic through the month, so minutes and requests are interchangeable."
    />
  );
}

/* 48 · Migration ======================================================= */
export function MigrationDemo() {
  const [done, setDone] = useState([]);
  const [log, setLog] = useState([]);
  const step = (s) => { const r = migrate(done, s); setDone([...done, s]); setLog([...log, { s, ...r }]); };
  const errs = log.filter((l) => !l.ok).length;
  const has = (s) => done.includes(s);
  const rows = [['Asha', 'old row'], ['Ravi', 'old row'], ['Mei', 'new sign-up']];
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Rename <code>name</code> to <code>full_name</code> on a live table. <b>Click the steps in the order you would run them.</b></p>
        <div className="pb-row">{['drop', 'readNew', 'add', 'stopOld', 'backfill', 'dual'].map((s) => <Btn key={s} small disabled={has(s)} onClick={() => step(s)}>{MIG_STEPS[s]}</Btn>)}</div>
        <ol className="adv-mig">{log.map((l) => <li key={l.s} className={l.ok ? 'ok' : 'bad'}><b>{MIG_STEPS[l.s]}</b><span>{l.ok ? '✅' : '💥'} {l.msg}</span></li>)}{!log.length && <li className="dim">No steps yet.</li>}</ol>
        <table className="pb-table"><thead><tr><th>row</th><th>name</th><th>full_name</th></tr></thead><tbody>
          {rows.map(([v, k]) => {
            const isNew = k === 'new sign-up';
            const filled = has('add') && (isNew ? has('dual') : has('backfill') && !(has('drop') && log.findIndex((l) => l.s === 'backfill') > log.findIndex((l) => l.s === 'drop')));
            return <tr key={v}><td>{k}</td><td>{has('drop') ? '— gone' : v}</td><td>{!has('add') ? '—' : filled ? v : 'NULL'}</td></tr>;
          })}
        </tbody></table>
      </>}
      controls={<><Btn onClick={() => { setDone([]); setLog([]); }}>↺ Start over</Btn><p className="pb-dim small">Every deploy is rolling, so old and new code run together for a while.</p></>}
      stats={<>
        <Stat label="Steps done" value={`${done.length} / 6`} />
        <Stat label="Steps that hurt users" value={errs} tone={errs ? 'bad' : 'ok'} />
        <Stat label="Result" value={done.length < 6 ? 'in progress' : errs ? 'incident report due' : 'perfect'} tone={done.length < 6 ? '' : errs ? 'bad' : 'ok'} />
      </>}
      note="Six careful steps for a rename looks like a lot. Many teams ask first whether the rename is worth it."
    />
  );
}

/* 49 · Recommendation funnel =========================================== */
export function RecsysDemo() {
  const [cat, setCat] = useState(7);
  const [cand, setCand] = useState(500);
  const [funnel, setFunnel] = useState(true);
  const [gpus, setGpus] = useState(1);
  const [explore, setExplore] = useState(true);
  const items = 10 ** cat; const PER_ITEM = 0.05; // ms per item on one worker
  const scored = funnel ? Math.min(cand, items) : items;
  const annMs = funnel ? 4 + Math.log2(items) * 0.5 : 0;
  const rankMs = (scored * PER_ITEM) / gpus;
  const total = 10 + annMs + rankMs + 5;
  const quality = funnel ? 100 * (1 - Math.exp(-cand / 350)) * 0.98 : 100;
  const stages = funnel
    ? [['Catalogue', items, 100], ['Candidates (ANN)', cand, 62], ['Ranked', cand, 62], ['Shown', 10, 26]]
    : [['Catalogue', items, 100], ['Ranked', items, 100], ['Shown', 10, 26]];
  return (
    <Demo
      stage={<>
        <div className="adv-funnel">{stages.map(([l, v, w]) => <div key={l} style={{ width: `${w}%` }}><b>{fmtN(v)}</b><span>{l}</span></div>)}</div>
        <Meter value={total} max={200} tone={total > 200 ? 'bad' : total > 140 ? 'warn' : 'ok'} label="Latency against a 200 ms budget" right={fmtMs(total)} />
        <div className="pb-kv"><span>Fetch user features</span><b>10 ms</b><span>Vector search</span><b>{funnel ? fmtMs(annMs) : 'skipped'}</b><span>Ranking model</span><b>{fmtMs(rankMs)}</b><span>Rules and variety</span><b>5 ms</b></div>
        {!explore && <p className="pb-flag warn">Without exploration the system only learns about items it already shows. New creators never get a chance, and quality slowly drops.</p>}
      </>}
      controls={<>
        <Slider label="Catalogue size" value={cat} min={3} max={8} onChange={setCat} fmt={(v) => `${fmtN(10 ** v)} items`} />
        <Check label="Use the funnel" checked={funnel} onChange={setFunnel} hint="Cheap retrieval before the heavy model." />
        <Slider label="Candidates kept" value={cand} min={100} max={5000} step={100} onChange={setCand} disabled={!funnel} />
        <Slider label="Ranking workers per request" value={gpus} min={1} max={8} onChange={setGpus} />
        <Check label="Keep 5% exploration" checked={explore} onChange={setExplore} />
      </>}
      stats={<>
        <Stat label="Latency" value={fmtMs(total)} tone={total > 200 ? 'bad' : total > 140 ? 'warn' : 'ok'} />
        <Stat label="Best items found" value={`${quality.toFixed(0)}%`} tone={quality > 70 ? 'ok' : 'warn'} sub="compared with scoring everything" />
        <Stat label="Model scores per request" value={fmtN(scored)} sub="this is what you pay for" />
      </>}
      note="Illustrative model: 0.05 ms per item, and a made-up curve for quality. The shape is what matters: quality flattens while cost keeps rising in a straight line."
    />
  );
}

/* 50 · RAG ============================================================= */
const DOCS = [
  { t: 'Refunds', x: 'Refund policy: customers can request a refund within 14 days of purchase. Money returns to the original card in 5 working days.' },
  { t: 'Shipping', x: 'Shipping takes 2 to 4 days inside India. International shipping takes 7 to 12 days and customs fees are paid by the customer.' },
  { t: 'Password', x: 'To reset your password open the login page, choose forgot password and follow the link sent by email. The link expires in 30 minutes.' },
  { t: 'Warranty', x: 'Every device has a 1 year warranty that covers manufacturing defects. Water damage is not covered by the warranty.' },
  { t: 'Cancel', x: 'You can cancel an order before it ships from the orders page. After shipping, wait for delivery and request a refund.' },
  { t: 'Salary bands (HR only)', x: 'Salary bands for engineers: level 4 starts at 30 lakh and level 5 starts at 50 lakh.', hr: true },
];
const STOP = new Set('a an the is are to of in for from on by and or can i my you your it does do how what when long much be with at that this have has we get'.split(' '));
const toks = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w && !STOP.has(w)).map((w) => (w.length > 4 ? w.replace(/(ing|s|ed)$/, '') : w));
const IDF = (() => { const d = {}; DOCS.forEach((x) => new Set(toks(`${x.t} ${x.x}`)).forEach((w) => { d[w] = (d[w] || 0) + 1; })); return (w) => (d[w] ? Math.log(1 + DOCS.length / d[w]) : 0); })();
const vec = (s) => { const v = {}; toks(s).forEach((w) => { v[w] = (v[w] || 0) + IDF(w); }); return v; };
const cos = (a, b) => { let d = 0; let x = 0; let y = 0; for (const k in a) { d += a[k] * (b[k] || 0); x += a[k] ** 2; } for (const k in b) y += b[k] ** 2; return d ? d / Math.sqrt(x * y) : 0; };
const ASK = [
  { q: 'How long do I have to request a refund?', gold: 0, made: 'You can get a refund within 60 days, no questions asked.' },
  { q: 'Does the warranty cover water damage?', gold: 3, made: 'Yes, all accidental damage is covered for two years.' },
  { q: 'What are the salary bands for engineers?', gold: 5, made: 'I would guess that engineers earn around 25 lakh.' },
  { q: 'Do you have a student discount?', gold: -1, made: 'Yes! Students get 20% off with a valid ID.' },
];
export function RagDemo() {
  const [qi, setQi] = useState(0);
  const [rag, setRag] = useState(false);
  const [k, setK] = useState(2);
  const [hr, setHr] = useState(false);
  const A = ASK[qi];
  const ranked = useMemo(() => { const v = vec(A.q); return DOCS.map((d, i) => ({ i, d, s: cos(v, vec(`${d.t} ${d.x}`)) })).filter((x) => !x.d.hr || hr).sort((a, b) => b.s - a.s); }, [A, hr]);
  const hits = rag ? ranked.slice(0, k).filter((x) => x.s > 0.08) : [];
  const found = hits.find((h) => h.i === A.gold);
  const tokens = Math.round((rag ? 60 : 20) + A.q.length / 4 + hits.reduce((a, h) => a + h.d.x.length / 4, 0));
  return (
    <Demo
      stage={<>
        <div className="pb-row">{ASK.map((a, i) => <Btn key={a.q} small tone={i === qi ? 'primary' : ''} onClick={() => setQi(i)}>{a.q}</Btn>)}</div>
        <h4 className="pb-h4">Document chunks, by similarity to the question</h4>
        <div className="pb-col">{ranked.map((x) => <Meter key={x.i} value={x.s} max={0.8} tone={hits.includes(x) ? 'ok' : 'info'} label={`${hits.includes(x) ? '📎 ' : ''}${x.d.t}`} right={x.s.toFixed(2)} />)}</div>
        <div className={`pb-card ${rag ? '' : 'danger'}`}>
          <b>🤖 {rag ? 'Grounded answer' : 'Answer from memory'}</b>
          <p>{!rag ? `“${A.made}”` : found ? `“${found.d.x}” [${hits.indexOf(found) + 1}]` : '“I could not find this in our documents. Would you like to talk to a person?”'}</p>
          <small className={rag ? 'ok' : 'bad'}>{!rag ? 'Confident and invented. Nothing checks it.' : found ? `Source: ${found.d.t}` : A.gold === 5 && !hr ? 'The HR document was filtered out before retrieval, so it cannot leak.' : 'No source supports an answer, so it refuses.'}</small>
        </div>
      </>}
      controls={<>
        <Check label="Retrieve documents first" checked={rag} onChange={setRag} />
        <Slider label="Chunks in the prompt (top-k)" value={k} min={1} max={6} onChange={setK} disabled={!rag} />
        <Seg label="Who is asking?" value={hr} onChange={setHr} options={[{ v: false, l: 'Guest' }, { v: true, l: 'HR staff' }]} />
      </>}
      stats={<>
        <Stat label="Prompt size" value={`~${tokens} tokens`} sub="about 4 characters each" />
        <Stat label="Chunks used" value={hits.length} />
        <Stat label="Answer" value={!rag ? 'invented' : found ? 'grounded' : 'refused'} tone={!rag ? 'bad' : found ? 'ok' : 'warn'} />
      </>}
      note="The scores are real, computed in your browser by weighting shared words. Real systems use learned embeddings, which also match different words with the same meaning. The answers are scripted, not from a live model."
    />
  );
}
