import { useMemo, useRef, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, useTick, fmtN } from '../playbook/ui.jsx';
import * as L from './logic.js';

/* ---------- URL shortener ---------- */
export function UrlLab() {
  const [how, setHow] = useState('count'); const [len, setLen] = useState(3); const [rows, setRows] = useState([]); const [n, setN] = useState(0); const [hits, setHits] = useState(0); const seen = useRef(new Set());
  const reset = () => { seen.current = new Set(); setN(0); setHits(0); setRows([]); };
  const add = (k) => { let c = 0; const out = []; for (let i = 0; i < k; i++) { const id = n + i; let code = how === 'count' ? L.base62(id, len) : how === 'mix' ? L.scramble(id, len) : L.randomCode(len, Math.random); let bump = false; if (how === 'rand') while (seen.current.has(code)) { c++; bump = true; code = L.randomCode(len, Math.random); } seen.current.add(code); if (i >= k - 6) out.unshift({ id, code, bump }); } setN(n + k); setHits(hits + c); setRows([...out, ...rows].slice(0, 6)); };
  const N = L.space(len); const free = N - n;
  return (
    <Demo
      stage={<><div className="ca-codes">{rows.map((r) => <div key={r.id}><small>link #{fmtN(r.id + 1)}</small><code>sho.rt/<b>{r.code}</b></code>{r.bump && <em>collided, tried again</em>}</div>)}{!rows.length && <p className="pb-dim">Create some links.</p>}</div><Meter value={n} max={N} tone={n / N > 0.5 ? 'bad' : 'ok'} label="Codes used" right={`${fmtN(n)} of ${fmtN(N)}`} />
        <p className="pb-flag">{how === 'count' ? 'Unique without checking, but look at the codes: whoever has one can guess the next.' : how === 'mix' ? 'The same counter, sent through a reversible function. Still unique without checking, and no visible order.' : 'Each code must be checked, because two random codes can be the same. The fuller the space, the more often.'}</p></>}
      controls={<><Seg label="How are codes made?" value={how} onChange={(v) => { setHow(v); reset(); }} options={[{ v: 'count', l: 'Counter' }, { v: 'rand', l: 'Random' }, { v: 'mix', l: 'Scrambled counter' }]} /><Slider label="Code length" value={len} min={2} max={7} onChange={(v) => { setLen(v); reset(); }} /><div className="pb-row"><Btn tone="primary" disabled={free < 1} onClick={() => add(1)}>+1</Btn><Btn disabled={free < 100} onClick={() => add(100)}>+100</Btn><Btn disabled={free < 2000 || n > 60000} onClick={() => add(1000)}>+1,000</Btn></div><Btn small onClick={reset}>↺ Reset</Btn></>}
      stats={<><Stat label="Collisions" value={fmtN(hits)} tone={hits ? 'warn' : 'ok'} sub={how === 'rand' ? 'each one costs another try' : 'impossible by design'} /><Stat label="Possible codes" value={fmtN(N)} sub={`62^${len}`} /><Stat label="Chance that the next collides" value={how === 'rand' ? `${(n / N * 100).toFixed(n / N < 0.01 ? 3 : 1)}%` : '0%'} /></>}
      note="Choose Random with length 2 and add 100 links a few times. Then use length 7: with thousands of links you will probably not see a single collision."
    />
  );
}

/* ---------- Google Docs ---------- */
export function DocsLab() {
  const BASE = 'The meeting is on Monday'; const [base, setBase] = useState(BASE); const [a, setA] = useState(BASE); const [b, setB] = useState(BASE); const [ot, setOt] = useState(false); const [res, setRes] = useState(null);
  const A = L.diffOps(base, a); const B = L.diffOps(base, b);
  const sync = () => { const [a2, b2] = L.transformLists(A, B); const x = L.applyAll(a, ot ? b2 : B); const y = L.applyAll(b, ot ? a2 : A); setRes({ same: x === y, from: base, A, B, a2, b2, ot, x, y }); setA(x); setB(y); if (x === y) setBase(x); };
  const reset = (x = BASE, y = BASE) => { setBase(BASE); setA(x); setB(y); setRes(null); };
  const show = (o) => (!o ? 'nothing' : o.t === 'i' ? `insert “${o.c}” at ${o.p}` : `delete at ${o.p}`); const broken = res && !res.same;
  const edit = (set) => (e) => { if (broken) return; setRes(null); set(e.target.value); };
  return (
    <Demo
      stage={<><div className="pb-two">{[['👩🏽 Asha’s screen', a, setA, A], ['👨🏽 Ravi’s screen', b, setB, B]].map(([l, v, set, ops]) => <label key={l} className={`ca-doc ${broken ? 'bad' : res ? 'ok' : ''}`}><b>{l}</b><textarea rows={3} value={v} onChange={edit(set)} maxLength={120} /><small>{broken ? 'out of sync' : ops.length ? `${ops.length} change${ops.length > 1 ? 's' : ''} not sent yet` : 'up to date'}</small></label>)}</div>
        {res && <p className={`pb-flag ${res.same ? '' : 'bad'}`}>{res.same ? (res.A.length && res.B.length ? '✅ Both screens show the same text, and both intentions survived.' : '✅ Only one side had changes, so there was nothing to transform.') : '💥 The two screens now show different texts. Nobody gets an error message, and it gets worse with every change.'}</p>}
        {res && res.A.length > 0 && res.B.length > 0 && <div className="ca-ops"><b>What Ravi’s screen received from Asha</b>{res.A.slice(0, 5).map((o, i) => <span key={i}>{show(o)}{res.ot && <> → <em>{show(res.a2[i])}</em></>}</span>)}{res.A.length > 5 && <span>… and {res.A.length - 5} more</span>}</div>}</>}
      controls={<><Seg label="Changes from the other side" value={ot} onChange={(v) => { setOt(v); if (broken) reset('The big meeting is on Monday', 'The meeting is on Tuesday'); }} options={[{ v: false, l: 'Apply as it is' }, { v: true, l: 'Transform first' }]} /><Btn onClick={() => reset('The big meeting is on Monday', 'The meeting is on Tuesday')}>Example: both edit</Btn><Btn tone="primary" disabled={broken || (!A.length && !B.length)} onClick={sync}>🔄 Sync both sides</Btn><Btn small onClick={() => reset()}>↺ Reset</Btn></>}
      stats={<><Stat label="Asha’s changes" value={broken ? '—' : A.length} /><Stat label="Ravi’s changes" value={broken ? '—' : B.length} /><Stat label="Screens equal" value={a === b ? 'yes' : 'no'} tone={a === b ? 'ok' : broken ? 'bad' : 'warn'} /></>}
      note="Load the example and sync with “Apply as it is”. Then transform. You can also type in both boxes yourself. They are offline until you press Sync."
    />
  );
}

/* ---------- Crawler ---------- */
export function CrawlLab() {
  const [s, setS] = useState(L.crawlNew); const [run, setRun] = useState(false); const [workers, setW] = useState(8); const [polite, setP] = useState(false); const [dedupe, setD] = useState(false); const [cap, setCap] = useState(false);
  useTick(() => setS((x) => L.crawlStep(x, { workers, polite, dedupe, cap: cap ? 100 : 0 })), 400, run);
  const reset = () => { setS(L.crawlNew()); setRun(false); };
  return (
    <Demo
      stage={<><div className="pb-two">{L.SITES.map((x) => { const now = s.now[x.h] || 0; const down = now > 3; const n = s.done[x.h] || 0; return <div key={x.h} className={`ca-site ${down ? 'bad' : ''}`}><b>{x.h}</b><Meter value={now} max={8} tone={down ? 'bad' : now > 1 ? 'warn' : 'ok'} label="Requests this second" right={String(now)} /><Meter value={n} max={x.pages === Infinity ? 100 : x.pages} tone="info" label="Pages found" right={`${n} / ${x.pages === Infinity ? '∞' : x.pages}`} /><small>{down ? '🔥 overloaded, visitors see errors' : x.pages === Infinity ? 'every page has a “next month” link' : n >= x.pages ? '✓ complete' : ''}</small></div>; })}</div>
        <Meter value={s.front.length} max={400} tone={s.front.length > 250 ? 'bad' : 'ok'} label="URLs waiting in the frontier" right={fmtN(s.front.length)} /></>}
      controls={<><div className="pb-row"><Btn tone="primary" onClick={() => setRun(!run)}>{run ? '⏸ Pause' : '▶ Crawl'}</Btn><Btn onClick={reset}>↺ Reset</Btn></div><Slider label="Fetchers" value={workers} min={1} max={16} onChange={setW} /><Check label="Polite: 1 request per site and second" value={polite} onChange={setP} /><Check label="Skip URLs we already know" value={dedupe} onChange={setD} /><Check label="At most 100 pages per site" value={cap} onChange={setCap} /></>}
      stats={<><Stat label="Downloads" value={fmtN(s.fetched)} sub={`${s.t} s`} /><Stat label="Wasted on repeats" value={s.fetched ? `${Math.round(s.wasted / s.fetched * 100)}%` : '0%'} tone={s.wasted ? 'bad' : 'ok'} /><Stat label="Seconds of overload caused" value={Object.values(s.down).reduce((x, y) => x + y, 0)} tone={Object.keys(s.down).length ? 'bad' : 'ok'} /></>}
      note="Start with everything off. Then switch the three rules on one after the other. With politeness, 16 fetchers are not faster than 4, because there are only four sites."
    />
  );
}

/* ---------- Typeahead ---------- */
const WORDS = [['new york', 980], ['new york weather', 640], ['new year', 410], ['news today', 890], ['news', 1200], ['netflix', 1500], ['nearest metro', 230], ['nepal', 310], ['neural network', 180], ['iphone', 1100], ['india vs australia', 940], ['indian recipes', 420], ['ipl score', 1300], ['instagram', 1600], ['island hopping', 90], ['java tutorial', 380], ['javascript', 720], ['jaipur', 260], ['jazz music', 150], ['weather', 1700], ['weather tomorrow', 860], ['web design', 240], ['wedding ideas', 330], ['whatsapp web', 1450], ['what is my ip', 510], ['world cup', 780], ['system design', 570], ['system design interview', 460], ['swimming near me', 120], ['spotify', 990], ['speed test', 830], ['stock market', 610]];
export function TypeLab() {
  const [words, setWords] = useState(WORDS); const [q, setQ] = useState('ne'); const [live, setLive] = useState(WORDS); const trie = useMemo(() => L.buildTrie(live), [live]);
  const p = q.toLowerCase().trimStart(); const r = L.lookup(trie, p); const fresh = L.scan(words, p); const stale = JSON.stringify(words) !== JSON.stringify(live);
  const search = (w) => { const x = w.trim().toLowerCase(); if (!x) return; const old = words.find((y) => y[0] === x); setWords(old ? words.map((y) => (y[0] === x ? [x, y[1] + 500] : y)) : [...words, [x, 500]]); };
  return (
    <Demo
      stage={<><label className="ca-search">🔍<input value={q} onChange={(e) => setQ(e.target.value)} maxLength={40} aria-label="Search" placeholder="Type: n, sys, wea…" /></label>
        <div className="ca-sugs">{r.top.map(([w, n]) => <button key={w} onClick={() => setQ(w)}><span><b>{w.slice(0, p.length)}</b>{w.slice(p.length)}</span><small>{fmtN(n)}</small></button>)}{!r.top.length && <p className="pb-dim">No suggestion in the current snapshot.</p>}</div>
        <div className="ca-path"><span>root</span>{[...p].slice(0, r.steps).map((c, i) => <span key={i}>{c === ' ' ? '␣' : c}</span>)}<em>{r.top.length ? '→ read the stored list' : '→ no such path'}</em></div></>}
      controls={<><Btn tone="primary" onClick={() => search(q)}>500 people search “{p.trim() || '…'}”</Btn><Btn disabled={!stale} onClick={() => setLive(words)}>🔨 Build new snapshot</Btn><Btn small onClick={() => { setWords(WORDS); setLive(WORDS); setQ('ne'); }}>↺ Reset</Btn>{stale && <p className="pb-dim small">The counts have changed, but the servers still use the old snapshot.{JSON.stringify(fresh) !== JSON.stringify(r.top) ? ' You can see the difference for this prefix after the build.' : ''}</p>}</>}
      stats={<><Stat label="Steps in the trie" value={r.steps} tone="ok" sub="one per letter" /><Stat label="Rows a scan would read" value={live.length} tone="warn" sub="grows with the data" /><Stat label="Trie nodes" value={fmtN(trie.nodes)} sub="the price: memory" /></>}
      note="Type “sys”. Then type a phrase of your own, let 500 people search it, and build a snapshot. The number of steps depends only on the letters you typed."
    />
  );
}

/* ---------- Notifications ---------- */
export function NotifyLab() {
  const [s, setS] = useState(L.notifyNew); const [split, setSplit] = useState(false); const [down, setDown] = useState(false); const [lost, setLost] = useState(0); const [dedupe, setDe] = useState(false); const [rate, setRate] = useState(20);
  useTick(() => setS((x) => (x.hi.length + x.lo.length + x.retry.length ? L.notifyStep(x, { rate, down, lost: lost / 100, dedupe }, Math.random) : x)), 300);
  const q = (l) => ({ otp: l.filter((m) => m.kind === 'otp').length, promo: l.filter((m) => m.kind !== 'otp').length }); const h = q(s.hi); const l = q(s.lo); const last = s.otpWait.at(-1); const waiting = [...s.hi, ...s.lo, ...s.retry].filter((m) => m.kind === 'otp');
  const oldest = waiting.length ? s.t - Math.min(...waiting.map((m) => m.born)) : 0;
  return (
    <Demo
      stage={<>
        {split && <Meter value={s.hi.length} max={50} tone="info" label="⚡ Urgent queue" right={`${h.otp} code${h.otp === 1 ? '' : 's'}`} />}
        <Meter value={s.lo.length} max={1000} tone={s.lo.length > 500 ? 'bad' : 'warn'} label={split ? '📣 Bulk queue' : '📥 One queue for everything'} right={`${l.promo} ads${l.otp ? `, ${l.otp} code${l.otp > 1 ? 's' : ''}` : ''}`} />
        <Meter value={s.retry.length} max={300} tone="warn" label="⏳ Waiting to retry (2, 4, 8 s + random)" right={String(s.retry.length)} />
        <Meter value={s.dlq.length} max={300} tone="bad" label="☠️ Dead letters after 4 tries" right={String(s.dlq.length)} />
        <p className={`pb-flag ${oldest > 5 ? 'bad' : ''}`}>{oldest > 5 ? `🔑 A login code has been waiting for ${oldest} s. The user has pressed “send again” twice.` : waiting.length ? '🔑 The login code is on its way.' : last !== undefined ? `🔑 The last login code took ${last} s.` : '🔑 Start a campaign, then send a login code.'}</p></>}
      controls={<><Btn onClick={() => setS((x) => L.enqueue(x, 'promo', 500, split))}>📣 Campaign: 500 ads</Btn><Btn tone="primary" onClick={() => setS((x) => L.enqueue(x, 'otp', 1, split))}>🔑 Send a login code</Btn><Check label="Separate urgent queue" value={split} onChange={(v) => { setSplit(v); setS((x) => { const all = [...x.hi, ...x.lo]; return { ...x, hi: v ? all.filter((m) => m.kind === 'otp') : [], lo: v ? all.filter((m) => m.kind !== 'otp') : all }; }); }} /><Check label="Provider is down" value={down} onChange={setDown} /><Slider label="Provider’s answer gets lost" value={lost} min={0} max={50} step={10} onChange={setLost} fmt={(v) => `${v}%`} /><Check label="Provider recognises repeats (idempotency key)" value={dedupe} onChange={setDe} /><Slider label="Provider rate" value={rate} min={5} max={50} step={5} onChange={setRate} fmt={(v) => `${v}/s`} /><Btn small onClick={() => setS(L.notifyNew())}>↺ Reset</Btn></>}
      stats={<><Stat label="Users reached" value={fmtN(s.delivered.size)} tone="ok" /><Stat label="Messages received twice or more" value={s.dupes} tone={s.dupes ? 'bad' : 'ok'} /><Stat label="Last login code" value={last === undefined ? '—' : `${last} s`} tone={last > 5 ? 'bad' : last === undefined ? '' : 'ok'} /></>}
      note="First: campaign, then a login code. Repeat with the urgent queue. Second: let 30% of the answers get lost and watch the duplicates, then turn on the idempotency key."
    />
  );
}

/* ---------- Dropbox ---------- */
const DOC = 'Meeting notes, Monday. Asha opened with the numbers for the quarter: sign-ups grew, but fewer people came back after the first week. Ravi showed three recordings of new users who could not find the invite button. We agreed to move it to the first screen. Mei asked whether the mobile team has time, and we decided to do the web version first. Next step: Ravi draws two options until Wednesday, Asha checks the numbers again after one week, and we meet on Friday to decide together.';
export function ChunkLab() {
  const [old, setOld] = useState(DOC); const [text, setText] = useState(DOC);
  const row = (cut) => { const c = cut(text); return { c, ...L.upload(cut(old), c) }; }; const f = row(L.chunkFixed); const d = row(L.chunkByContent);
  const Row = ({ t, r }) => <div className="pb-card slim"><div className="pb-ctl-head"><span><b>{t}</b></span><b className={r.bytes > text.length / 2 ? 'bad' : r.bytes ? 'warn' : 'ok'}>{r.bytes ? `upload ${r.bytes} of ${text.length} bytes` : 'nothing to upload'}</b></div><div className="ca-chunks">{r.c.map((x, i) => <span key={i} className={r.marks[i] ? 'new' : ''} title={`${L.hash(x)} · ${x.length} bytes`}>{x}</span>)}</div></div>;
  return (
    <Demo
      stage={<><label className="ca-doc"><b>notes.txt (edit me)</b><textarea rows={5} value={text} maxLength={900} onChange={(e) => setText(e.target.value)} /></label><Row t="✂️ Fixed: cut every 32 bytes" r={f} /><Row t="🧠 By content: cut where the hash says so" r={d} /></>}
      controls={<><Btn tone="primary" onClick={() => setText(`Draft! ${text}`)}>Insert at the start</Btn><Btn onClick={() => setText(text.replace('three', 'eleven'))} disabled={!text.includes('three')}>Change a word</Btn><Btn onClick={() => setText(`${text} Thanks!`)}>Add at the end</Btn><Btn onClick={() => setOld(text)} disabled={old === text}>☁️ Sync now</Btn><Btn small onClick={() => { setOld(DOC); setText(DOC); }}>↺ Reset</Btn><p className="pb-dim small">Orange chunks are new and must be uploaded. Real chunks are kilobytes to megabytes, not 32 bytes.</p></>}
      stats={<><Stat label="Fixed" value={`${Math.round(f.bytes / Math.max(1, text.length) * 100)}%`} tone={f.bytes > d.bytes ? 'bad' : ''} sub="of the file uploaded" /><Stat label="By content" value={`${Math.round(d.bytes / Math.max(1, text.length) * 100)}%`} tone="ok" sub="of the file uploaded" /></>}
      note="Insert at the start: with fixed cuts every border moves. Add at the end: now both are similar, because nothing moved."
    />
  );
}
export const LABS = { urlshort: ['Make codes', UrlLab], gdocs: ['Two people, one sentence', DocsLab], crawler: ['Crawl four websites', CrawlLab], typeahead: ['Type something', TypeLab], notify: ['Ads against login codes', NotifyLab], dropbox: ['Change a file', ChunkLab] };
