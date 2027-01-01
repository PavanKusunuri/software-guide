import { useState } from 'react';
import { Demo, Seg, Slider, Check, Btn, Stat, Meter, fmtMs } from '../../playbook/ui.jsx';
import { TcpDemo } from '../../labs/csB.jsx';
import { useNav } from '../../nav/NavContext.jsx';
import { rich } from '../../learn/parts.jsx';
import * as G from './logic.js';
import './gapFill.css';

const Say = ({ tone = '', children }) => <p className={`pb-flag ${tone}`} role="status">{rich(children)}</p>;
const num = (n) => Math.round(n).toLocaleString('en-US');

/* ---------- Java HashMap ---------- */
const NAMES = ['Maya', 'Sam', 'Lea', 'Ravi', 'Noor', 'Ivan', 'Zoe', 'Omar', 'Tara', 'Kim', 'Ben', 'Asha', 'Luis', 'Mei'];
export function HashMapLab() {
  const [bad, setBad] = useState(false); const [m, setM] = useState(G.emptyMap); const [say, setSay] = useState(null);
  const left = NAMES.filter((n) => !m.entries.some((e) => e.stored === n));
  const put = (keys) => { const r = keys.reduce((x, k) => G.mapPut(x, k, bad), m); setM(r); setSay(r.msg); };
  const reset = (b = bad) => { setBad(b); setM(G.emptyMap); setSay(null); };
  const find = (k) => {
    const r = G.mapGet(m, k, bad);
    setSay({ tone: r.found ? 'ok' : 'bad', text: r.found ? `Looked in bucket ${r.b} and compared ${r.steps} ${r.steps === 1 ? 'entry' : 'entries'}. Found “${k}”.` : `Looked in bucket ${r.b} and compared ${r.steps} ${r.steps === 1 ? 'entry' : 'entries'}. Result: **null**.` });
  };
  const change = () => { setM(G.mapMutate(m, 'Maya', 'Max')); setSay({ tone: 'warn', text: 'The name inside the key object is now “Max”, but the entry still sits in the bucket for “Maya”. Look for both names.' }); };
  const has = (k) => m.entries.some((e) => e.key === k);
  const longest = Math.max(0, ...Array.from({ length: m.cap }, (_, b) => m.entries.filter((e) => G.bucketOf(e.hash, m.cap) === b).length));
  return (
    <Demo
      stage={<>
        <div className="gf-buckets">{Array.from({ length: m.cap }, (_, b) => {
          const es = m.entries.filter((e) => G.bucketOf(e.hash, m.cap) === b);
          return <div key={b} className={es.length > 1 ? 'many' : es.length ? 'one' : ''}><small>{b}</small>{es.map((e) => <span key={e.stored}>{e.key}</span>)}</div>;
        })}</div>
        <Say tone={say?.tone}>{say?.text || 'Each box is a bucket. Put some names in and see where they land.'}</Say>
      </>}
      controls={<>
        <Seg label="hashCode()" value={bad ? 'bad' : 'good'} onChange={(v) => reset(v === 'bad')} options={[{ v: 'good', l: 'String.hashCode()' }, { v: 'bad', l: 'return 1' }]} />
        <div className="pb-row"><Btn tone="primary" disabled={!left.length} onClick={() => put([left[0]])}>{left.length ? `Put ${left[0]}` : 'All names are in'}</Btn><Btn disabled={left.length < 4} onClick={() => put(left.slice(0, 4))}>Put 4 more</Btn></div>
        <div className="pb-row"><Btn small disabled={!m.entries.length} onClick={() => find('Maya')}>get Maya</Btn><Btn small disabled={!m.entries.length} onClick={() => find(m.entries.at(-1).key)}>get the last one</Btn></div>
        <div className="pb-row"><Btn small tone="danger" disabled={!has('Maya')} onClick={change}>Change Maya to Max inside the key</Btn><Btn small disabled={!has('Max')} onClick={() => find('Max')}>get Max</Btn></div>
        <Btn small onClick={() => reset()}>↺ Reset</Btn>
      </>}
      stats={<><Stat label="Entries / buckets" value={`${m.entries.length} / ${m.cap}`} sub={`grows after ${m.cap * 0.75}`} /><Stat label="Longest bucket" value={longest} tone={longest > 4 ? 'bad' : longest > 2 ? 'warn' : 'ok'} sub="comparisons in the worst case" /></>}
      note="The buckets are calculated exactly as Java does it. With “return 1” every key lands in one bucket; the map still works, only slowly. Turning long buckets into trees is not shown."
    />
  );
}

/* ---------- threads or processes ---------- */
export function WorkersLab() {
  const [kind, setKind] = useState('thread'); const [n, setN] = useState(8); const [cores, setCores] = useState(4); const [io, setIo] = useState(false); const [crash, setCrash] = useState(false);
  const r = G.workers({ kind, n, cores, io }); const thread = kind === 'thread';
  const alive = !crash ? n : thread ? 0 : n - 1; const reset = (f) => (v) => { f(v); setCrash(false); };
  return (
    <Demo
      stage={<>
        <div className={`gf-workers ${thread ? 'shared' : ''}`}>
          {thread && <b>One process, one shared heap</b>}
          {Array.from({ length: n }, (_, i) => { const dead = crash && (thread || i === 1); return <span key={i} className={dead ? 'bad' : ''}>{dead ? '💀' : '⚙️'} {thread ? 'T' : 'P'}{i + 1}</span>; })}
        </div>
        <div className="pb-row"><Btn tone="danger" disabled={crash} onClick={() => setCrash(true)}>💥 Crash worker 2</Btn><Btn disabled={!crash} onClick={() => setCrash(false)}>Restart</Btn></div>
        <Say tone={crash ? (thread ? 'bad' : 'ok') : ''}>{!crash ? 'Crash a worker, then do the same with separate processes.' : thread ? 'A memory fault in one thread ends the **whole process**, with all its threads.' : `Only that process is gone. The other ${n - 1} have their own memory and carry on.`}</Say>
        <Meter label="CPU in use" right={`${Math.round(r.cpu * 100)}%`} value={r.cpu} tone="ok" />
      </>}
      controls={<>
        <Seg label="Workers are" value={kind} onChange={reset(setKind)} options={[{ v: 'thread', l: 'Threads' }, { v: 'proc', l: 'Processes' }]} />
        <Seg label="The work" value={io ? 'io' : 'cpu'} onChange={(v) => setIo(v === 'io')} options={[{ v: 'cpu', l: 'Calculates' }, { v: 'io', l: 'Waits 90%' }]} />
        <Slider label="Workers" value={n} min={2} max={32} onChange={reset(setN)} />
        <Slider label="CPU cores" value={cores} min={1} max={16} onChange={setCores} />
      </>}
      stats={<>
        <Stat label="Speed, against one worker" value={`${+r.speed.toFixed(1)}×`} tone={r.speed >= n ? 'ok' : 'warn'} sub={r.speed < n ? 'more workers than the cores can serve' : 'every worker helps'} />
        <Stat label="Memory" value={`${r.mem} MB`} sub={thread ? 'the heap is shared' : 'each has its own copy'} />
        <Stat label="Still running" value={`${alive} of ${n}`} tone={alive === n ? 'ok' : alive ? 'warn' : 'bad'} />
      </>}
      note="Teaching numbers: 40 MB for a process and 2 MB for a thread. An ordinary exception usually ends only its own thread; a memory fault, or running out of memory, ends the process."
    />
  );
}

/* ---------- TCP or UDP ---------- */
function LiveCall() {
  const [proto, setProto] = useState('tcp'); const [lost, setLost] = useState([3]); const [rtt, setRtt] = useState(100);
  const tcp = proto === 'tcp'; const rows = G.packets(lost, rtt); const max = Math.max(...rows.map((r) => r.tcp)) * 1.04;
  const flip = (n) => setLost(lost.includes(n) ? lost.filter((x) => x !== n) : [...lost, n]);
  const end = (r) => (tcp ? r.tcp : r.udp); const held = rows.filter((r) => !r.lost && r.tcp > r.arrive + 0.1).length;
  const worst = Math.max(0, ...rows.filter((r) => end(r) !== null).map((r) => end(r) - r.sent));
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Press a packet to lose it. Each bar runs from sending until your program gets the data.</p>
        <div className="gf-packets">{rows.map((r) => {
          const e = end(r); const tone = r.lost ? 'bad' : tcp && r.tcp > r.arrive + 0.1 ? 'warn' : 'ok';
          return <div key={r.n}><Btn small tone={r.lost ? 'danger' : ''} title={`Packet ${r.n}: ${r.lost ? 'lost' : 'arrives'}`} onClick={() => flip(r.n)}>{r.lost ? '✘' : '📦'} {r.n}</Btn><div className="gf-track">{e !== null && <i className={tone} style={{ left: `${(r.sent / max) * 100}%`, width: `${((e - r.sent) / max) * 100}%` }} />}</div><span>{e === null ? 'lost' : fmtMs(e)}</span></div>;
        })}</div>
        <p className="pb-hintline">🟢 straight through · 🟡 arrived, but held back to keep the order · 🔴 had to be sent again</p>
        <Say tone={!lost.length ? 'ok' : 'warn'}>{!lost.length ? 'Nothing is lost, so both behave the same.' : tcp ? held ? `${held} packet${held > 1 ? 's' : ''} arrived in time but had to **wait behind the gap**. In the end nothing is missing.` : 'The lost data was sent again, and nothing else had to wait.' : `${lost.length} packet${lost.length > 1 ? 's are' : ' is'} gone for good, and the others were **not delayed at all**. A call hides a gap of 20 ms.`}</Say>
      </>}
      controls={<>
        <Seg label="Protocol" value={proto} onChange={setProto} options={[{ v: 'tcp', l: 'TCP' }, { v: 'udp', l: 'UDP' }]} />
        <Slider label="Round trip" value={rtt} min={20} max={300} step={20} fmt={(v) => `${v} ms`} onChange={setRtt} />
        <Btn small disabled={!lost.length} onClick={() => setLost([])}>Lose nothing</Btn>
      </>}
      stats={<><Stat label="Longest wait" value={fmtMs(worst)} tone={worst > 150 ? 'bad' : 'ok'} sub="a call feels slow above about 150 ms" /><Stat label="Missing in the end" value={tcp ? 0 : lost.length} tone={!tcp && lost.length ? 'warn' : 'ok'} /><Stat label="Before the first packet" value={tcp ? fmtMs(rtt) : '0 ms'} sub={tcp ? 'one round trip of handshake' : 'no handshake'} /></>}
      note="One packet every 20 ms, as in a voice call. TCP sends a lost packet again after three later ones were confirmed, otherwise after a timeout."
    />
  );
}
export function TcpUdpLab() {
  const [tab, setTab] = useState('live');
  return <><Seg value={tab} onChange={setTab} options={[{ v: 'live', l: 'A voice call: TCP or UDP?' }, { v: 'file', l: 'A file over TCP' }]} />{tab === 'live' ? <LiveCall /> : <TcpDemo />}</>;
}

/* ---------- normal forms ---------- */
export function NormalFormsLab() {
  const [i, setI] = useState(0); const [act, setAct] = useState('');
  const f = G.FORMS[i]; const cities = G.count(f, 'Delhi'); const after = G.withoutOrder(f, '102'); const kept = G.knowsPrice(after, '400');
  const gone = (t, r) => act === 'del' && t.head[0] === 'order' && r[0] === '102';
  return (
    <Demo
      stage={<>
        <Seg value={i} onChange={(v) => { setI(v); setAct(''); }} options={G.FORMS.map((x, v) => ({ v, l: x.l }))} />
        <Say>{f.say}</Say>
        <div className="gf-tables">{f.tables.map((t) => (
          <div key={t.name} className="pb-card slim"><b>{t.name}</b><div className="ln-tablewrap"><table className="ln-table"><thead><tr>{t.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{t.rows.map((r, k) => <tr key={k} className={gone(t, r) ? 'gf-gone' : ''}>{r.map((c, j) => <td key={j}>{act === 'move' && c === 'Delhi' ? <mark className="gf-mark">Pune</mark> : c}</td>)}</tr>)}</tbody></table></div></div>
        ))}</div>
        {act === 'move' && <Say tone={cities === 1 ? 'ok' : 'bad'}>{cities === 1 ? 'One row changed, so it cannot contradict itself.' : `${cities} rows must change. Forget one, and Maya lives in two cities. That is an **update anomaly**.`}</Say>}
        {act === 'del' && <Say tone={kept ? 'ok' : 'bad'}>{kept ? 'The order is gone, and the lamp with its price is still in `products`.' : 'With the order, the only record of the lamp’s price has gone. That is a **delete anomaly**.'}</Say>}
      </>}
      controls={<>
        <Btn tone="primary" onClick={() => setAct('move')}>🏠 Maya moves to Pune</Btn>
        <Btn tone="danger" onClick={() => setAct('del')}>🗑️ Delete order 102</Btn>
        <Btn small disabled={!act} onClick={() => setAct('')}>↺ Undo</Btn>
      </>}
      stats={<><Stat label="Rows to change when Maya moves" value={cities} tone={cities === 1 ? 'ok' : 'bad'} /><Stat label="Tables to read for a full order" value={f.tables.length} sub="the price of having each fact once" /></>}
      note="A real shop also copies the price into the order line, because an old order must keep its old price. That is a fact of its own, not a duplicate."
    />
  );
}

/* ---------- context window ---------- */
const PLAN = { all: 'Send everything', last: `Last ${G.KEEP} turns`, summary: 'Summary + last turns' };
export function ContextLab() {
  const [turns, setTurns] = useState(10); const [docs, setDocs] = useState(1000); const [win, setWin] = useState(32000); const [plan, setPlan] = useState('all');
  const now = G.inputTokens(turns, docs, plan); const total = G.chatTotal(turns, docs, plan); const all = G.chatTotal(turns, docs, 'all'); const hist = now - G.SYSTEM - docs - G.QUESTION;
  return (
    <Demo
      stage={<>
        <Meter label={`Input of turn ${turns}`} right={`${num(now)} of ${num(win)} tokens`} value={now} max={win} />
        <Meter label="Instructions" right={num(G.SYSTEM)} value={G.SYSTEM} max={win} tone="ok" />
        <Meter label="Documents from the search" right={num(docs)} value={docs} max={win} tone="ok" />
        <Meter label="Earlier conversation" right={num(hist)} value={hist} max={win} tone={hist > now / 2 ? 'warn' : 'ok'} />
        <Say tone={now > win ? 'bad' : plan === 'all' ? '' : 'ok'}>{now > win ? 'This does not fit. The request fails, or something important must be left out.' : plan === 'all' ? `Everything said so far is sent again with each question. Of this request, **${Math.round((hist / now) * 100)}%** is old conversation.` : `All turns together need **${Math.round((1 - total / all) * 100)}%** fewer input tokens than sending everything.${plan === 'last' && turns > G.KEEP + 1 ? ' But the model no longer knows how the conversation began.' : ''}`}</Say>
      </>}
      controls={<>
        <Seg label="Earlier messages" value={plan} onChange={setPlan} options={Object.entries(PLAN).map(([v, l]) => ({ v, l }))} />
        <Slider label="Turn" value={turns} min={1} max={60} onChange={setTurns} />
        <Slider label="Documents per question" value={docs} min={0} max={20000} step={1000} fmt={(v) => `${num(v)} tokens`} onChange={setDocs} />
        <Seg label="Context window" value={win} onChange={setWin} options={[{ v: 32000, l: '32,000' }, { v: 128000, l: '128,000' }]} />
      </>}
      stats={<><Stat label="Input tokens in this turn" value={num(now)} tone={now > win ? 'bad' : ''} /><Stat label="Input tokens, all turns together" value={num(total)} sub="this is what you pay for" /></>}
      note={`Assumed: ${num(G.SYSTEM)} tokens of instructions, ${G.TURN} for each earlier question with its answer, and ${G.SUMMARY} for the summary. Creating the summary costs a little extra and is not counted.`}
    />
  );
}

/* ---------- review a pull request ---------- */
export function BugHuntLab() {
  const [found, setFound] = useState([]); const [miss, setMiss] = useState([]); const [all, setAll] = useState(false); const [say, setSay] = useState(null);
  const click = (n) => {
    const f = G.findingAt(n);
    if (!f) { if (!miss.includes(n)) setMiss([...miss, n]); setSay({ tone: '', text: `Line ${n} is fine. In a real review this would be noise.` }); return; }
    if (!found.includes(f.id)) setFound([...found, f.id]);
    setSay({ tone: f.level === 'nit' ? 'warn' : 'ok', text: `Found: **${f.t}** (${G.LEVELS[f.level].toLowerCase()}).` });
  };
  const shown = all ? G.FINDINGS : G.FINDINGS.filter((f) => found.includes(f.id)); const must = G.FINDINGS.filter((f) => f.level === 'must');
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">A colleague asks for your review. Press every line on which you would leave a comment.</p>
        <div className="gf-diff">{G.DIFF.map((t, i) => { const f = G.findingAt(i + 1); const on = f && (all || found.includes(f.id)); return <button key={i} className={on ? f.level : miss.includes(i + 1) ? 'miss' : ''} onClick={() => click(i + 1)}><small>{i + 1}</small><code>{t}</code></button>; })}</div>
        {say && <Say tone={say.tone}>{say.text}</Say>}
        {shown.length > 0 && <div className="gf-found">{Object.entries(G.LEVELS).map(([lv, l]) => shown.filter((f) => f.level === lv).map((f) => <p key={f.id} className={lv}><b>{l} · {f.t}</b> <span>{rich(f.d)}</span></p>))}</div>}
      </>}
      controls={<>
        <Btn disabled={all} onClick={() => setAll(true)}>Show all findings</Btn>
        <Btn small onClick={() => { setFound([]); setMiss([]); setAll(false); setSay(null); }}>↺ Start again</Btn>
        <p className="pb-hintline">Also worth asking: where are the tests, and what does the user see when the order does not exist?</p>
      </>}
      stats={<><Stat label="Found" value={`${found.length} of ${G.FINDINGS.length}`} tone={found.length === G.FINDINGS.length ? 'ok' : ''} /><Stat label="“Must fix” found" value={`${must.filter((f) => found.includes(f.id)).length} of ${must.length}`} tone={must.every((f) => found.includes(f.id)) ? 'ok' : 'warn'} sub="these block the merge" /><Stat label="Comments without a reason" value={miss.length} tone={miss.length > 2 ? 'warn' : ''} /></>}
    />
  );
}

/* ---------- questions about your own project ---------- */
const KEY = 'scalelab.projectdrill';
const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); return { on: d.on || ['sql'], ok: d.ok || [] }; } catch { return { on: ['sql'], ok: [] }; } };
const flip = (list, x) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
export function ProjectDrill() {
  const nav = useNav(); const [d, setD] = useState(load);
  const save = (n) => { setD(n); try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* ignore */ } };
  const tech = G.TECH.filter((t) => d.on.includes(t.id)); const qs = [...G.ALWAYS, ...tech.flatMap((t) => t.q)]; const ready = qs.filter((q) => d.ok.includes(q)).length;
  const list = (items) => items.map((q) => <Check key={q} label={q} checked={d.ok.includes(q)} onChange={() => save({ ...d, ok: flip(d.ok, q) })} />);
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Tick a question once you have answered it aloud in less than a minute.</p>
        <div className="pb-card slim"><b>Always asked</b>{list(G.ALWAYS)}</div>
        {tech.map((t) => <div key={t.id} className="pb-card slim"><b>{t.l}</b>{list(t.q)}<p className="ln-related">Not sure? <button className="link" onClick={() => nav.go(t.to[0], t.to[1])}>{t.to[2]}</button></p></div>)}
      </>}
      controls={<><b>My project uses</b>{G.TECH.map((t) => <Check key={t.id} label={t.l} checked={d.on.includes(t.id)} onChange={() => save({ ...d, on: flip(d.on, t.id) })} />)}</>}
      stats={<Stat label="Ready" value={`${ready} of ${qs.length}`} tone={ready === qs.length ? 'ok' : 'warn'} sub={ready === qs.length ? 'you can mention all of it' : 'do not mention what you cannot explain'} />}
      note="Saved in this browser only."
    />
  );
}

export const GAP_WIDGETS = { hashmap: HashMapLab, workers: WorkersLab, tcp: TcpUdpLab, normalforms: NormalFormsLab, llmcontext: ContextLab, bughunt: BugHuntLab, projectdrill: ProjectDrill };
