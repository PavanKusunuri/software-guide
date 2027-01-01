import { useState } from 'react';
import { Demo, Seg, Check, Btn, Stat, Slider, fmtMs } from '../../playbook/ui.jsx';
import { Say, Pre, Scroll, Box } from './kit.jsx';
import { journey, packets, http, apiCompare } from '../logic/net.js';

const Bar = ({ label, at, ms, max, tone, right }) => (
  <div className="iv-bar"><span>{label}</span><div className="iv-track">{ms > 0 && <i className={tone} style={{ left: `${(at / max) * 100}%`, width: `${(ms / max) * 100}%` }} />}</div><span>{right}</span></div>
);

/* 18 · Typing a URL */
export function UrlDemo() {
  const [o, setO] = useState({ rtt: 100, server: 40, dnsCached: false, open: false, cdn: false, tls12: false });
  const up = (k) => (v) => setO((s) => ({ ...s, [k]: v }));
  const r = journey(o); const first = journey({ ...o, dnsCached: false, open: false, cdn: false });
  const max = Math.max(first.total, r.total, 1);
  return (
    <Demo
      stage={<>
        <div className="iv-bars">{r.steps.map((s) => <Bar key={s.l} label={s.l} at={s.at} ms={s.ms} max={max} tone={s.tone} right={s.ms ? fmtMs(s.ms) : 'skipped'} />)}</div>
        <Say tone={r.work / r.total < 0.3 ? 'warn' : 'ok'}>{`First byte after **${fmtMs(r.total)}**. ${o.cdn ? 'The CDN answered from its cache, close to the user.' : `Your server worked for ${fmtMs(r.work)} of that (${Math.round((r.work / r.total) * 100)}%). The rest is distance and handshakes.`}`}</Say>
      </>}
      controls={<>
        <Slider label="Round trip to the server" value={o.rtt} min={10} max={300} step={10} fmt={(v) => `${v} ms`} onChange={up('rtt')} />
        <Slider label="Server work" value={o.server} min={10} max={500} step={10} fmt={(v) => `${v} ms`} onChange={up('server')} />
        <Check label="DNS already cached" checked={o.dnsCached} onChange={up('dnsCached')} />
        <Check label="Connection already open" checked={o.open} onChange={up('open')} hint="Skips DNS, TCP and TLS" />
        <Check label="Page cached on a CDN" checked={o.cdn} onChange={up('cdn')} hint="10 ms away" />
        <Check label="Old TLS 1.2" checked={o.tls12} onChange={up('tls12')} hint="One more round trip" />
      </>}
      stats={<><Stat label="Time to first byte" value={fmtMs(r.total)} tone={r.total < 200 ? 'ok' : r.total < 500 ? 'warn' : 'bad'} /><Stat label="Saved, compared with a first visit" value={fmtMs(Math.max(0, first.total - r.total))} tone="ok" /></>}
      note="Simplified: DNS is fixed at 50 ms, and downloading and rendering come on top."
    />
  );
}

/* 19 · TCP and UDP */
export function TcpUdpDemo() {
  const [lost, setLost] = useState(new Set([3]));
  const [rtt, setRtt] = useState(100);
  const [proto, setProto] = useState('tcp');
  const rows = packets(lost, rtt); const max = Math.max(...rows.map((r) => r.tcp)) * 1.05;
  const flip = (n) => setLost((s) => { const x = new Set(s); if (x.has(n)) x.delete(n); else x.add(n); return x; });
  const worst = Math.max(...rows.map((r) => (proto === 'tcp' ? r.tcp - r.sent : r.udp === null ? 0 : r.udp - r.sent)));
  const missing = proto === 'udp' ? lost.size : 0; const held = rows.filter((r) => !r.lost && r.tcp > r.arrive + 0.1).length;
  return (
    <Demo
      stage={<>
        <Seg label="Protocol" value={proto} onChange={setProto} options={[{ v: 'tcp', l: 'TCP' }, { v: 'udp', l: 'UDP' }]} />
        <p className="pb-hintline">Click a packet to lose it on its first try:</p>
        <div className="pb-row">{rows.map((r) => <Btn key={r.n} small tone={r.lost ? 'danger' : ''} onClick={() => flip(r.n)}>{r.lost ? '✘' : '📦'} {r.n}</Btn>)}</div>
        <div className="iv-bars">{rows.map((r) => {
          const end = proto === 'tcp' ? r.tcp : r.udp; const waits = proto === 'tcp' && !r.lost && r.tcp > r.arrive + 0.1;
          return <Bar key={r.n} label={`packet ${r.n}`} at={r.sent} ms={end === null ? 0 : end - r.sent} max={max} tone={r.lost ? 'bad' : waits ? 'warn' : 'ok'} right={end === null ? 'lost' : fmtMs(end)} />;
        })}</div>
        <p className="pb-hintline">Bar: from sending until your program receives it. 🟢 direct · 🟡 arrived, but held back to keep the order · 🔴 had to be sent again</p>
        <Say tone={proto === 'tcp' ? (held ? 'warn' : 'ok') : missing ? 'warn' : 'ok'}>{proto === 'tcp' ? (held ? `${held} packet${held > 1 ? 's' : ''} arrived on time but had to wait behind the gap. Nothing is missing in the end.` : lost.size ? 'The lost data was sent again, and nobody else had to wait.' : 'Nothing lost, nothing waits.') : missing ? `${missing} packet${missing > 1 ? 's are' : ' is'} gone for good, and the others were **not delayed at all**. A call would hide a 20 ms gap.` : 'Nothing lost.'}</Say>
      </>}
      controls={<><Slider label="Round trip" value={rtt} min={20} max={300} step={20} fmt={(v) => `${v} ms`} onChange={setRtt} /><Btn onClick={() => setLost(new Set())}>Lose nothing</Btn></>}
      stats={<><Stat label="Longest wait for a packet" value={fmtMs(worst)} tone={worst > 150 ? 'bad' : 'ok'} sub="a call gets awkward above about 150 ms" /><Stat label="Missing at the end" value={missing} tone={missing ? 'warn' : 'ok'} /><Stat label="Before the first byte" value={proto === 'tcp' ? fmtMs(rtt) : '0 ms'} sub={proto === 'tcp' ? 'one round trip of handshake' : 'no handshake'} /></>}
      note="A packet leaves every 20 ms. TCP sends a lost one again after three later packets were acknowledged (fast retransmit), or otherwise after a timeout."
    />
  );
}

/* 20 · HTTP versions */
const V = { 1: 'HTTP/1.1', 2: 'HTTP/2', 3: 'HTTP/3' };
export function HttpDemo() {
  const [n, setN] = useState(30);
  const [loss, setLoss] = useState(false);
  const all = [1, 2, 3].map((v) => ({ v, ...http(v, n, loss) })); const max = Math.max(...all.map((a) => a.total));
  return (
    <Demo
      stage={all.map((a) => (
        <Box key={a.v} title={`${V[a.v]}: done after ${fmtMs(a.total)}`}>
          <svg className="iv-graph" viewBox={`0 0 600 ${n * 4 + 8}`} role="img" aria-label={`${V[a.v]} timeline: ${fmtMs(a.total)}, ${a.late} files delayed`}>
            <rect x="0" y="0" width={(a.setup / max) * 600} height={n * 4 + 8} fill="rgba(245,197,66,.18)" />
            {a.files.map((f, i) => <rect key={i} x={(f.start / max) * 600} y={4 + i * 4} width={((f.end - f.start) / max) * 600} height="3" rx="1.5" fill={f.late ? '#ff3b4e' : '#2ecc71'} />)}
          </svg>
          <small>{a.v === 1 ? `6 connections, ${a.rounds} round${a.rounds > 1 ? 's' : ''}` : '1 connection, all at once'}{loss && ` · ${a.late} of ${n} files delayed`}</small>
        </Box>
      ))}
      controls={<>
        <Slider label="Files on the page" value={n} min={3} max={60} step={3} onChange={setN} />
        <Check label="Lose one packet" checked={loss} onChange={setLoss} hint="in the third file" />
        <p className="pb-hintline">Each line is a file. Yellow: connection setup. Red: delayed by the loss.</p>
        {loss && <Say>**HTTP/2:** one TCP stream, so everything waits. **HTTP/3:** only the file that lost a packet waits.</Say>}
      </>}
      note="Model: 100 ms round trip, TLS 1.3, small files that need one round trip each, and unlimited bandwidth. Real pages also have to share the bandwidth, so the differences are smaller."
    />
  );
}

/* 21 · API styles */
export function ApiDemo() {
  const [w, setW] = useState({ name: true, posts: true, counts: true });
  const [rtt, setRtt] = useState(100);
  const c = apiCompare(w, rtt); const up = (k) => (v) => setW((s) => ({ ...s, [k]: v }));
  const f = [w.name && 'name', (w.posts || w.counts) && `posts(last: 3) { ${[w.posts && 'title', w.counts && 'commentCount'].filter(Boolean).join(' ')} }`].filter(Boolean);
  const rows = [['REST', c.rest], ['GraphQL', c.gql], ['gRPC', c.grpc]];
  return (
    <Demo
      stage={<>
        <div className="iv-tables">
          <Pre label="REST">{c.rest.calls.map((x) => `${x.wave}. ${x.url}   ${x.bytes} B`).join('\n') || '—'}</Pre>
          <Pre label="GraphQL">{f.length ? `POST /graphql\n{ user(id: 7) {\n    ${f.join('\n    ')}\n} }` : '—'}</Pre>
          <Pre label="gRPC">{f.length ? 'profiles.GetProfile({\n  user_id: 7, last_posts: 3\n})' : '—'}</Pre>
        </div>
        <p className="pb-hintline">REST calls with the same number run at the same time. Comments must wait until the post ids are known.</p>
        <Scroll><table className="pb-table"><thead><tr><th></th><th>Requests</th><th>Round trips</th><th>Response bytes</th><th>Time</th></tr></thead><tbody>{rows.map(([l, x]) => <tr key={l}><td>{l}</td><td>{x.n}</td><td className={x.trips > 1 ? 'bad' : 'ok'}>{x.trips}</td><td>{x.bytes.toLocaleString('en-US')}</td><td>{fmtMs(x.ms)}</td></tr>)}</tbody></table></Scroll>
        {c.needed > 0 ? <Say tone={c.rest.bytes > c.needed * 4 ? 'warn' : ''}>{`The screen needs about ${c.needed} bytes of data. REST sent ${c.rest.bytes.toLocaleString('en-US')}: that is **over-fetching**.${c.rest.trips > 1 ? ' It also needed a second round of calls: **under-fetching**.' : ''}`}</Say> : <Say>Choose something to show on the screen.</Say>}
      </>}
      controls={<>
        <h4 className="pb-h4">The screen shows</h4>
        <Check label="User name" checked={w.name} onChange={up('name')} />
        <Check label="Titles of the last 3 posts" checked={w.posts} onChange={up('posts')} />
        <Check label="Number of comments" checked={w.counts} onChange={up('counts')} />
        <Slider label="Round trip" value={rtt} min={20} max={400} step={20} fmt={(v) => `${v} ms`} onChange={setRtt} />
      </>}
      note="Bodies only, without headers or compression, plus 20 ms of server time per round. A REST API could simply include the comment count in each post. Designing endpoints around screens solves much of this without GraphQL."
    />
  );
}
