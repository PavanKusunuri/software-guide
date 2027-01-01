import { useMemo, useState } from 'react';
import { Demo, Seg, Check, Btn, Stat, Slider, Meter, fmtN } from '../../playbook/ui.jsx';
import { Say, Pre, Scroll, Box, Chips } from './kit.jsx';
import * as L from '../logic/sys.js';

/* 22 · Estimation */
const PRE = {
  photo: { l: 'Photo app', dau: 1e7, writes: 0.2, reads: 50, kb: 1000, viewKb: 200, years: 5 },
  chat: { l: 'Chat', dau: 5e7, writes: 40, reads: 40, kb: 1, viewKb: 1, years: 5 },
  metrics: { l: 'Metrics', dau: 1e6, writes: 2000, reads: 5, kb: 0.1, viewKb: 20, years: 1 },
};
export function EstimateDemo() {
  const [s, setS] = useState(PRE.photo);
  const up = (k) => (v) => setS((x) => ({ ...x, [k]: v }));
  const e = L.estimate(s);
  const n = (x) => (x < 10 ? +x.toFixed(1) : fmtN(x));
  return (
    <Demo
      stage={<>
        <div className="pb-row">{Object.values(PRE).map((p) => <Btn key={p.l} small onClick={() => setS(p)}>{p.l}</Btn>)}<Btn small onClick={() => setS({ ...PRE.photo, dau: 5e4 })}>Small start-up</Btn></div>
        <Scroll><table className="pb-table"><thead><tr><th>Question</th><th>Calculation</th><th>Answer</th></tr></thead><tbody>
          <tr><td>Writes per second</td><td>{fmtN(s.dau)} × {s.writes} ÷ 100,000</td><td><b>{n(e.w)}</b>, peak {n(e.wPeak)}</td></tr>
          <tr><td>Reads per second</td><td>{fmtN(s.dau)} × {s.reads} ÷ 100,000</td><td><b>{n(e.r)}</b>, peak {n(e.rPeak)}</td></tr>
          <tr><td>New data per day</td><td>{fmtN(s.dau * s.writes)} × {L.bytes(s.kb * 1e3)}</td><td><b>{L.bytes(e.dayBytes)}</b></td></tr>
          <tr><td>After {s.years} year{s.years > 1 ? 's' : ''}, 3 copies</td><td>× 365 × {s.years} × 3</td><td><b>{L.bytes(e.total)}</b></td></tr>
          <tr><td>Download at peak</td><td>{n(e.rPeak)} × {L.bytes(s.viewKb * 1e3)}</td><td><b>{L.bytes(e.egress)}/s</b></td></tr>
          <tr><td>App servers</td><td>peak ÷ 1,000 ÷ 0.6</td><td><b>{fmtN(e.servers)}</b></td></tr>
        </tbody></table></Scroll>
        <h4 className="pb-h4">So what does the design need?</h4>
        {L.advice(e, s).map(([tone, t]) => <Say key={t} tone={tone}>{t}</Say>)}
      </>}
      controls={<>
        <Seg label="Daily active users" value={s.dau} onChange={up('dau')} options={[5e4, 1e6, 1e7, 5e7, 5e8].map((v) => ({ v, l: fmtN(v) }))} />
        <Seg label="Writes per user per day" value={s.writes} onChange={up('writes')} options={[0.2, 2, 40, 2000].map((v) => ({ v, l: String(v) }))} />
        <Seg label="Reads per user per day" value={s.reads} onChange={up('reads')} options={[5, 40, 50, 300].map((v) => ({ v, l: String(v) }))} />
        <Seg label="Size of one write" value={s.kb} onChange={up('kb')} options={[0.1, 1, 1000, 50000].map((v) => ({ v, l: L.bytes(v * 1e3) }))} />
        <Seg label="Size of one read" value={s.viewKb} onChange={up('viewKb')} options={[1, 20, 200, 5000].map((v) => ({ v, l: L.bytes(v * 1e3) }))} />
        <Slider label="Keep for" value={s.years} min={1} max={10} fmt={(v) => `${v} y`} onChange={up('years')} />
      </>}
      note="Peak = 3 × average, and 1 day = 100,000 seconds, the same shortcuts as in the lesson. Three copies are counted for everything."
    />
  );
}

/* 23 · URL shortener */
export function ShortUrlDemo() {
  const [url, setUrl] = useState('https://example.com/a/very/long/path?with=things');
  const [next, setNext] = useState(1_000_000);
  const [mix, setMix] = useState(false);
  const [len, setLen] = useState(7);
  const [list, setList] = useState([]);
  const code = (id) => L.encode(mix ? L.scramble(id) : id);
  const months = L.space(len) / 1e8; const col = L.expectedCollisions(len, 1e6);
  return (
    <Demo
      stage={<>
        <label className="iv-field">Long URL<input value={url} onChange={(e) => setUrl(e.target.value)} spellCheck={false} /></label>
        <div className="pb-row"><Btn tone="primary" disabled={!url.trim()} onClick={() => { setList([{ id: next, url }, ...list].slice(0, 5)); setNext(next + 1); }}>Shorten</Btn><span className="pb-hintline">next number: {next.toLocaleString('en-US')}</span></div>
        <Scroll><table className="pb-table"><thead><tr><th>Number</th><th>Short link</th><th>Goes to</th></tr></thead><tbody>{list.length ? list.map((x) => <tr key={x.id}><td>{x.id.toLocaleString('en-US')}</td><td><b>sho.rt/{code(x.id)}</b></td><td className="iv-clip">{x.url}</td></tr>) : <tr><td colSpan={3}>Press Shorten a few times.</td></tr>}</tbody></table></Scroll>
        {list.length > 1 && <Say tone={mix ? 'ok' : 'warn'}>{mix ? 'Each number still has its own code, but the next one cannot be guessed at a glance.' : 'The codes follow one another. Anyone can count up and read other people’s links.'}</Say>}
      </>}
      controls={<>
        <Check label="Scramble the number first" checked={mix} onChange={setMix} hint="Reversible: multiply, modulo 62⁷" />
        <Slider label="Code length" value={len} min={4} max={8} onChange={setLen} />
        <p className="pb-hintline">The length slider feeds the numbers below. It assumes 100 million new links each month.</p>
      </>}
      stats={<>
        <Stat label="Possible codes" value={L.space(len) >= 1e12 ? `${(L.space(len) / 1e12).toFixed(1)} trillion` : fmtN(L.space(len))} />
        <Stat label="Used up after" value={months < 1 ? `${Math.max(1, Math.round(months * 30))} days` : months < 24 ? `${Math.round(months)} months` : `${Math.round(months / 12).toLocaleString('en-US')} years`} tone={months < 24 ? 'bad' : months < 240 ? 'warn' : 'ok'} />
        <Stat label="Random codes: collisions in 1 M links" value={col >= 10 ? `≈ ${Math.round(col).toLocaleString('en-US')}` : `≈ ${+col.toPrecision(2)}`} tone={col > 1 ? 'bad' : 'ok'} sub="expected number (birthday problem)" />
      </>}
      note="Scrambling stops casual guessing. It is not encryption, so never rely on a short link to keep something secret."
    />
  );
}

/* 24 · Consistent hashing */
const NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const COL = { A: '#ff7a59', B: '#4cc9f0', C: '#3ddc84', D: '#f5c542', E: '#b57bff', F: '#ff5fa2', G: '#7ee0d0', H: '#9aa4b8' };
const pt = (a, r) => [150 + r * Math.sin(a), 150 - r * Math.cos(a)];
export function RingDemo() {
  const [srv, setSrv] = useState(['A', 'B', 'C', 'D']);
  const [v, setV] = useState(1);
  const [msg, setMsg] = useState(null);
  const own = useMemo(() => L.owners(srv, v), [srv, v]);
  const nodes = useMemo(() => L.ring(srv, v), [srv, v]);
  const count = Object.fromEntries(srv.map((s) => [s, own.filter((o) => o === s).length]));
  const avg = 1000 / srv.length; const worst = Math.max(...Object.values(count)) / avg;
  const change = (to, what) => {
    const after = L.owners(to, v); const gain = {};
    own.forEach((o, i) => { if (o !== after[i]) gain[after[i]] = (gain[after[i]] || 0) + 1; });
    setMsg({ what, ring: L.movedPct(own, after), mod: L.movedPct(L.ownersMod(srv), L.ownersMod(to)), to: Object.entries(gain).sort((a, b) => b[1] - a[1]) });
    setSrv(to);
  };
  const spare = NAMES.find((n) => !srv.includes(n));
  const ang = (p) => (p / 2 ** 32) * 2 * Math.PI;
  return (
    <Demo
      stage={<>
        <div className="iv-two iv-ringwrap">
          <svg className="iv-graph" viewBox="0 0 300 300" role="img" aria-label="Hash ring, coloured by owner">
            {nodes.map((n, i) => {
              const from = ang(nodes[(i - 1 + nodes.length) % nodes.length].p) - (i === 0 ? 2 * Math.PI : 0); const to = ang(n.p);
              if (nodes.length === 1) return <circle key={i} cx="150" cy="150" r="112" fill="none" stroke={COL[n.s]} strokeWidth="18" />;
              const [x1, y1] = pt(from, 112); const [x2, y2] = pt(to, 112);
              return <path key={i} d={`M${x1} ${y1}A112 112 0 ${to - from > Math.PI ? 1 : 0} 1 ${x2} ${y2}`} fill="none" stroke={COL[n.s]} strokeWidth="18" />;
            })}
            {nodes.length <= 40 && nodes.map((n, i) => { const [x, y] = pt(ang(n.p), 112); return <circle key={i} cx={x} cy={y} r={nodes.length > 16 ? 4 : 11} fill="#07080f" stroke={COL[n.s]} strokeWidth="2.5" />; })}
            {nodes.length <= 16 && nodes.map((n, i) => { const [x, y] = pt(ang(n.p), 112); return <text key={i} x={x} y={y} style={{ fontSize: 11 }}>{n.s}</text>; })}
            <text x="150" y="142">{nodes.length} points</text><text className="dim" x="150" y="162">a key goes to the next one ↻</text>
          </svg>
          <div className="pb-col">{srv.map((s) => <Meter key={s} label={<b style={{ color: COL[s] }}>Server {s}</b>} right={`${count[s]} keys`} value={count[s]} max={avg * 2.4} tone={count[s] > avg * 1.5 ? 'bad' : count[s] > avg * 1.2 ? 'warn' : 'ok'} />)}</div>
        </div>
        {msg && <Say tone="ok">{`${msg.what} On the ring **${Math.round(msg.ring)}%** of the keys moved. With \`hash % N\` it would have been **${Math.round(msg.mod)}%**. New owners: ${msg.to.map(([s, n]) => `${s} (${n})`).join(', ')}.`}</Say>}
      </>}
      controls={<>
        <Slider label="Virtual nodes per server" value={v} min={1} max={100} onChange={(x) => { setV(x); setMsg(null); }} />
        <div className="pb-col"><Btn tone="primary" disabled={!spare} onClick={() => change([...srv, spare].sort(), `Server ${spare} joined.`)}>➕ Add a server</Btn></div>
        <h4 className="pb-h4">Remove a server</h4>
        <div className="pb-row">{srv.map((s) => <Btn key={s} small tone="danger" disabled={srv.length <= 2} title={`Remove server ${s}`} onClick={() => change(srv.filter((x) => x !== s), `Server ${s} left.`)}>{s} ✕</Btn>)}</div>
      </>}
      stats={<><Stat label="Busiest server" value={`${worst.toFixed(2)}× average`} tone={worst > 1.5 ? 'bad' : worst > 1.2 ? 'warn' : 'ok'} /><Stat label="Servers" value={srv.length} /><Stat label="Keys" value="1,000" /></>}
    />
  );
}

/* 25 · Notifications */
const onoff = { push: true, email: true, sms: true };
export function NotifyDemo() {
  const [prefs, setPrefs] = useState(onoff); const [down, setDown] = useState({});
  const [seen, setSeen] = useState([]); const [rows, setRows] = useState(null); const [order, setOrder] = useState(991);
  const [shared, setShared] = useState(true); const [camp, setCamp] = useState(false);
  const send = (o) => { const r = L.notify({ prefs, down, seen, event: `order-${o}:shipped` }); setSeen(r.seen); setRows(r.rows); };
  const d = L.codeDelay(shared);
  return (
    <Demo
      stage={<>
        <div className="pb-row"><Btn tone="primary" onClick={() => send(order)}>📦 Send “order-{order} shipped”</Btn><Btn onClick={() => { setOrder(order + 1); setRows(null); }}>New order</Btn></div>
        <div className="iv-three">{L.CHANNELS.map((c) => { const r = rows?.find((x) => x.id === c.id); return <Box key={c.id} title={`${c.icon} ${c.l}`} tone={r?.tone || ''}><b>{r ? r.status : 'waiting'}</b><small>{r?.why || 'Its own queue and its own workers.'}</small></Box>; })}</div>
        <Say>{rows ? 'Each channel has its own result. A broken provider never stops the others.' : 'Press send, then press it again to play a duplicate event.'}</Say>
        <h4 className="pb-h4">The campaign problem</h4>
        <div className="pb-row"><Btn onClick={() => setCamp(true)} disabled={camp}>📣 Send 5 million marketing emails</Btn><Seg value={shared ? 's' : 'o'} onChange={(v) => setShared(v === 's')} options={[{ v: 's', l: 'One shared queue' }, { v: 'o', l: 'Login codes have their own' }]} /></div>
        {camp && <Say tone={shared ? 'bad' : 'ok'}>{shared ? `A login code sent now waits behind the campaign: about **${Math.round(d / 60)} minutes**. Nobody can log in.` : 'The login code has its own queue and arrives in **under a second**. The campaign runs on without hurting anyone.'}</Say>}
      </>}
      controls={<>
        <h4 className="pb-h4">User preferences</h4>
        {L.CHANNELS.map((c) => <Check key={c.id} label={`${c.l} allowed`} checked={prefs[c.id]} onChange={(v) => setPrefs({ ...prefs, [c.id]: v })} />)}
        <h4 className="pb-h4">Provider outage</h4>
        {L.CHANNELS.map((c) => <Check key={c.id} label={`${c.l} provider is down`} checked={!!down[c.id]} onChange={(v) => setDown({ ...down, [c.id]: v })} />)}
      </>}
      stats={<><Stat label="Saved keys" value={seen.length} sub="this is how repeats are recognised" /><Stat label="Email speed" value="2,000 / s" sub="assumed limit of the provider" /></>}
    />
  );
}

/* 26 · Autocomplete */
export function TypeaheadDemo() {
  const [q, setQ] = useState('ca'); const [stored, setStored] = useState(true); const [news, setNews] = useState(false);
  const trie = useMemo(() => L.buildTrie(news ? { ...L.PHRASES, 'cyclone warning': 120 } : L.PHRASES), [news]);
  const p = q.toLowerCase(); const fast = L.suggest(trie, p, true); const slow = L.suggest(trie, p, false); const r = stored ? fast : slow;
  return (
    <Demo
      stage={<>
        <label className="iv-field">Search<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Try c, ca, car, we, dog…" autoComplete="off" /></label>
        {p ? r.list.length ? <ul className="iv-sugg">{r.list.map(([t, n]) => <li key={t}><span><b>{t.slice(0, p.length)}</b>{t.slice(p.length)}</span><small>{n}k searches</small></li>)}</ul> : <Say>Nothing starts with “{q}” in this small example.</Say> : <Say>Type something.</Say>}
        {p && r.list.length > 0 && <Say tone={stored ? 'ok' : 'warn'}>{stored ? `Walked ${fast.visited} step${fast.visited > 1 ? 's' : ''} and read the ready-made list.` : `Walked ${p.length} and then searched everything below: ${slow.visited} nodes, for the same answer.`}</Say>}
      </>}
      controls={<>
        <Check label="Store the top 5 in each node" checked={stored} onChange={setStored} />
        <div className="pb-col"><Btn onClick={() => { setNews(true); setQ('c'); }} disabled={news}>🌀 Breaking news</Btn><Btn onClick={() => setNews(false)} disabled={!news}>Undo</Btn></div>
        {news && <Say>“cyclone warning” was merged in from the **trending** list. The big trie was not rebuilt live.</Say>}
      </>}
      stats={<><Stat label="Nodes visited, with top 5" value={p ? fast.visited : 0} tone="ok" /><Stat label="Nodes visited, without" value={p ? slow.visited : 0} tone="warn" sub="with 24 phrases. Imagine a billion." /></>}
    />
  );
}

/* 27 · Crawler */
export function CrawlerDemo() {
  const [o, setO] = useState({ polite: true, dedupe: true, limit: true });
  const [s, setS] = useState(() => L.crawlStart({ polite: true, dedupe: true, limit: true }));
  const up = (k) => (v) => { const x = { ...o, [k]: v }; setO(x); setS(L.crawlStart(x)); };
  const run = (n) => setS((x) => { let y = x; for (let i = 0; i < n && y.frontier.length; i += 1) y = L.crawl(y); return y; });
  const uniq = new Set(s.fetched).size; const trap = s.fetched.filter((u) => u.startsWith('cal.org')).length;
  const hosts = {}; s.frontier.forEach((f) => { const h = f.u.split('/')[0]; (hosts[h] ??= []).push(f.u); });
  const end = !s.frontier.length;
  return (
    <Demo
      stage={<>
        <div className="pb-row"><Btn tone="primary" onClick={() => run(1)} disabled={end}>One tick</Btn><Btn onClick={() => run(10)} disabled={end}>10 ticks</Btn><Btn onClick={() => setS(L.crawlStart(o))}>Restart</Btn><span className="pb-hintline">tick {s.tick}, 6 workers</span></div>
        <Box title="Fetched in the last tick"><Chips items={s.last.map((t, i) => ({ k: `${t}${i}`, t, tone: 'on' }))} empty="nothing yet" /></Box>
        <div className="iv-tables">{Object.entries(hosts).map(([h, q]) => <Box key={h} title={`${h}: ${q.length} waiting`}><Chips items={q.slice(0, 5).map((t, i) => ({ k: i, t: `/${t.split('/')[1]}` }))} />{q.length > 5 && <small>… and {q.length - 5} more</small>}</Box>)}</div>
        {end ? <Say tone="ok">{`Finished: ${uniq} different pages, ${s.fetched.length} downloads, ${s.dropped} links dropped by the depth limit.`}</Say>
          : s.fetched.length > uniq + 10 ? <Say tone="bad">{`${s.fetched.length} downloads for only ${uniq} different pages. Without memory the crawler goes round in circles.`}</Say>
            : !o.limit && trap > 12 ? <Say tone="bad">{`The calendar has produced ${trap} pages, and there is always a “next month”. This is a **crawler trap**.`}</Say>
              : <Say>The frontier holds one queue for each host.</Say>}
      </>}
      controls={<>
        <Check label="Politeness" checked={o.polite} onChange={up('polite')} hint="One request per host per tick" />
        <Check label="Remember seen URLs" checked={o.dedupe} onChange={up('dedupe')} />
        <Check label="Depth limit (6)" checked={o.limit} onChange={up('limit')} hint="Protects against endless sites" />
      </>}
      stats={<><Stat label="Different pages" value={uniq} /><Stat label="Repeated downloads" value={s.fetched.length - uniq} tone={s.fetched.length > uniq ? 'bad' : 'ok'} /><Stat label="Most requests to one host in a tick" value={s.worst} tone={s.worst > 1 ? 'bad' : 'ok'} /></>}
    />
  );
}

/* 28 · File sync */
const DOC = 'The quick plan: ship the search page first, then measure it. Maya owns the index, Sam owns the page, and Lea writes the tests. We meet every Tuesday at ten and keep the notes short. If the numbers look good after two weeks, we open it to everyone. If not, we go back, find the slow part and fix that before adding anything new.';
export function SyncDemo() {
  const [mode, setMode] = useState('fixed'); const [text, setText] = useState(DOC);
  const have = useMemo(() => new Set(L.chunk(DOC, mode).map((c) => c.h)), [mode]);
  const cs = L.chunk(text, mode); const fresh = cs.filter((c) => !have.has(c.h)); const up = fresh.reduce((a, c) => a + c.t.length, 0);
  const other = L.chunk(text, mode === 'fixed' ? 'cdc' : 'fixed'); const ohave = new Set(L.chunk(DOC, mode === 'fixed' ? 'cdc' : 'fixed').map((c) => c.h));
  return (
    <Demo
      stage={<>
        <label className="iv-field">The file (edit it as you like)<textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} /></label>
        <div className="iv-chunks">{cs.map((c, i) => <div key={i} className={have.has(c.h) ? '' : 'new'}><small>{c.h}{have.has(c.h) ? '' : ' ⬆ upload'}</small>{c.t}</div>)}</div>
        <Say tone={!fresh.length ? '' : fresh.length <= 2 ? 'ok' : 'bad'}>{!fresh.length ? 'The server already has every piece. Change something!' : `${fresh.length} of ${cs.length} chunks must be uploaded. ${mode === 'fixed' ? 'Content-defined' : 'Fixed-size'} chunks would need ${other.filter((c) => !ohave.has(c.h)).length} of ${other.length}.`}</Say>
      </>}
      controls={<>
        <Seg label="Where to cut" value={mode} onChange={setMode} options={[{ v: 'fixed', l: 'Every 32 characters' }, { v: 'cdc', l: 'Content-defined' }]} />
        <div className="pb-col"><Btn tone="primary" onClick={() => setText(DOC.replace('Tuesday', 'Monday'))}>Change a word in the middle</Btn><Btn tone="primary" onClick={() => setText(`DRAFT ${DOC}`)}>Add a word at the beginning</Btn><Btn onClick={() => setText(DOC)}>Undo</Btn></div>
      </>}
      stats={<><Stat label="Chunks to upload" value={`${fresh.length} / ${cs.length}`} tone={fresh.length > 2 ? 'bad' : 'ok'} /><Stat label="Characters sent" value={`${up} of ${text.length}`} /></>}
      note="“Monday” is one letter shorter than “Tuesday”, so with fixed sizes everything after it shifts too. Real chunks are around 4 MB; these are tiny so that you can read them. The hashes are real SHA-256, shortened."
    />
  );
}

/* 29 · LSM store */
export function LsmDemo() {
  const [s, setS] = useState(L.lsmStart); const [bloom, setBloom] = useState(true); const [get, setGet] = useState(null);
  const put = (k, del) => { setS((x) => L.lsmPut({ ...x, n: x.n + 1 }, k, del ? L.DEL : `v${x.n + 1}`)); setGet(null); };
  const r = get && L.lsmGet(s, get, bloom);
  const items = (o) => Object.entries(o).map(([k, v]) => ({ k, t: `${k} = ${v}`, tone: v === L.DEL ? 'bad' : '' }));
  const keys = ['a', 'b', 'c', 'd', 'e'];
  return (
    <Demo
      stage={<>
        <div className="pb-row">{keys.map((k) => <Btn key={k} small tone="primary" onClick={() => put(k)}>put {k}</Btn>)}<Btn small tone="danger" onClick={() => put('a', true)}>delete a</Btn></div>
        <div className="pb-row">{['a', 'b', 'e'].map((k) => <Btn key={k} small onClick={() => setGet(k)}>get {k}</Btn>)}<Btn small onClick={() => setGet('z')}>get z (never written)</Btn></div>
        <Box title={`Memtable, in memory (${Object.keys(s.mem).length} of 4)`} tone="on"><Chips items={items(s.mem)} /></Box>
        {s.files.map((f, i) => <Box key={f.id} title={`Sorted file ${f.id} on disk${i === 0 ? ' (newest)' : ''}`}><Chips items={items(f.data)} /></Box>)}
        {r ? <><Box title={`get ${get}: the path it took`}><Chips items={r.path.map((p, i) => ({ ...p, k: i }))} /></Box><Say tone={r.value ? 'ok' : 'warn'}>{`${r.value ? `Result: **${r.value}**` : r.tomb ? 'Result: **not found**. The tombstone hides the older values.' : 'Result: **not found**'}, after ${r.disk} file read${r.disk === 1 ? '' : 's'}.`}</Say></> : <Say>{s.note}</Say>}
      </>}
      controls={<>
        <Check label="Bloom filter for each file" checked={bloom} onChange={setBloom} hint="Skips files that cannot contain the key" />
        <div className="pb-col"><Btn tone="primary" onClick={() => { setS(L.lsmCompact); setGet(null); }} disabled={!s.files.length}>🗜️ Compact all files</Btn><Btn onClick={() => { setS(L.lsmStart()); setGet(null); }}>Reset</Btn></div>
      </>}
      stats={<><Stat label="Files on disk" value={s.files.length} tone={s.files.length > 3 ? 'warn' : 'ok'} sub="more files, slower reads" /><Stat label="Entries on disk" value={s.files.reduce((a, f) => a + Object.keys(f.data).length, 0)} /></>}
      note="Here the Bloom filter is always right. A real one sometimes says “maybe” for a key that is not there, and costs one useless read. It never says “no” for a key that is."
    />
  );
}

/* 30 · Collaborative editing */
export function CollabDemo() {
  const [a, setA] = useState(3); const [b, setB] = useState(0); const [ot, setOt] = useState(false); const [step, setStep] = useState(0);
  const T = 'CAT'; const A = { pos: a, ch: 'S', user: 1 }; const B = { pos: b, ch: 'X', user: 2 };
  const r = L.collab(T, A, B, ot); const same = r.a2 === r.b2; const set = (f) => (v) => { f(v); setStep(0); };
  return (
    <Demo
      stage={<>
        <div className="iv-two">
          <Box title="👩 Maya’s screen" tone={step === 2 ? (same ? 'ok' : 'bad') : ''}><strong className="iv-big">{[T, r.a1, r.a2][step]}</strong><small>{step === 0 ? 'wants to insert S at ' + a : step === 1 ? `her own edit: insert S at ${a}` : `received: insert X at ${r.bForA.pos}${r.bForA.pos !== b ? ` (moved from ${b})` : ''}`}</small></Box>
          <Box title="👨 Sam’s screen" tone={step === 2 ? (same ? 'ok' : 'bad') : ''}><strong className="iv-big">{[T, r.b1, r.b2][step]}</strong><small>{step === 0 ? 'wants to insert X at ' + b : step === 1 ? `his own edit: insert X at ${b}` : `received: insert S at ${r.aForB.pos}${r.aForB.pos !== a ? ` (moved from ${a})` : ''}`}</small></Box>
        </div>
        <div className="pb-row"><Btn tone="primary" disabled={step !== 0} onClick={() => setStep(1)}>1. Both type</Btn><Btn tone="primary" disabled={step !== 1} onClick={() => setStep(2)}>2. Deliver the operations</Btn><Btn onClick={() => setStep(0)}>Restart</Btn></div>
        {step === 2 && <Say tone={same ? 'ok' : 'bad'}>{same ? `Both screens show **${r.a2}**.${ot && a === b ? ' Same position: the lower user id goes first, on both sides.' : !ot ? ' You were lucky: these positions happen to work without adjusting. Try others.' : ''}` : `The screens differ: **${r.a2}** and **${r.b2}**. They will never agree again.`}</Say>}
      </>}
      controls={<>
        <Check label="Transform incoming operations" checked={ot} onChange={set(setOt)} hint="Operational Transformation" />
        <Slider label="Maya inserts S at" value={a} min={0} max={3} onChange={set(setA)} />
        <Slider label="Sam inserts X at" value={b} min={0} max={3} onChange={set(setB)} />
      </>}
    />
  );
}
