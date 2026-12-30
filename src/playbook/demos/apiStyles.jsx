import { useState } from 'react';
import { Demo, Seg, Btn, Stat, useTick } from '../ui.jsx';

/* 111 · API communication styles. Each message is [from, to, text]. */
const STYLES = {
  rest: { l: 'REST', starts: 'Client', dir: 'Request → reply', on: 'HTTP', msgs: [
    ['App', 'API', 'GET /orders/42'], ['API', 'App', '200 order (every field)'], ['App', 'API', 'GET /riders/7'], ['API', 'App', '200 rider (every field)']] },
  graphql: { l: 'GraphQL', starts: 'Client', dir: 'Request → reply', on: 'Usually HTTP', msgs: [
    ['App', 'API', 'POST /graphql { order { status rider { name } } }'], ['API', 'App', '200 just those fields']] },
  grpc: { l: 'gRPC', starts: 'Client', dir: 'Can stream both ways', on: 'HTTP/2', msgs: [
    ['Orders service', 'Rider service', 'TrackRider(orderId: 42)'], ['Rider service', 'Orders service', 'Location (binary)'], ['Rider service', 'Orders service', 'Location (binary)']] },
  webhook: { l: 'Webhook', starts: 'The other server', dir: 'Server → server', on: 'HTTP', msgs: [
    ['Your server', 'Payment company', 'Create payment'], ['Payment company', 'Your server', 'POST /webhooks: captured'], ['Your server', 'Payment company', '200 OK']] },
  sse: { l: 'SSE', starts: 'Client opens, server pushes', dir: 'Server → client', on: 'HTTP', msgs: [
    ['Browser', 'Server', 'GET /orders/42/events'], ['Server', 'Browser', 'event: cooking'], ['Server', 'Browser', 'event: picked up'], ['Server', 'Browser', 'event: nearby']] },
  ws: { l: 'WebSocket', starts: 'Client opens, then either', dir: 'Both ways', on: 'TCP, after an HTTP upgrade', msgs: [
    ['App', 'Server', 'Upgrade: websocket'], ['Server', 'App', '101 Switching Protocols'], ['App', 'Server', '“Which gate?”'], ['Server', 'App', 'Rider is typing…'], ['Server', 'App', '“North gate”']] },
  webrtc: { l: 'WebRTC', starts: 'Either peer', dir: 'Peer ⇄ peer', on: 'Usually UDP', msgs: [
    ['Customer', 'STUN', 'What is my public address?'], ['STUN', 'Customer', 'Your address is…'], ['Customer', 'Signalling', 'Offer + my addresses'], ['Signalling', 'Rider', 'Offer + my addresses'],
    ['Rider', 'Signalling', 'Answer + my addresses'], ['Signalling', 'Customer', 'Answer + my addresses'], ['Customer', 'Rider', '🔊 encrypted audio, direct'], ['Rider', 'Customer', '🔊 encrypted audio, direct']] },
};

const JOBS = {
  menu: { l: 'Show a menu', pick: 'rest', why: 'A plain read that changes rarely. It is simple and easy to cache.' },
  home: { l: 'Busy home screen', pick: 'graphql', why: 'Many kinds of data, and each app version wants different fields.' },
  internal: { l: 'Service to service', pick: 'grpc', why: 'You own both ends, so typed contracts and compact messages pay off.' },
  paid: { l: 'Payment result', pick: 'webhook', why: 'The payment company’s server must tell yours, whenever it finishes.' },
  status: { l: 'Order status', pick: 'sse', why: 'Updates flow one way and the browser reconnects by itself.' },
  chat: { l: 'Chat', pick: 'ws', why: 'Both sides send at any moment, many times.' },
  call: { l: 'Voice call', pick: 'webrtc', why: 'Live audio should take the shortest path and tolerate lost packets.' },
};

/* [first, second, take the first when, take the second when] */
const VERSUS = [
  ['REST', 'GraphQL', 'Data has a clear shape and you want easy HTTP caching.', 'Screens need different mixes of data and REST takes several calls or sends too much.'],
  ['REST', 'gRPC', 'Browsers or outside developers call you.', 'Your own services call each other often and you want typed, compact messages.'],
  ['Webhook', 'Polling', 'The other system can call a public URL of yours.', 'It cannot, or you need to recover a webhook that never arrived.'],
  ['SSE', 'WebSocket', 'Only the server has frequent news.', 'Both sides send often.'],
  ['WebSocket', 'WebRTC', 'Messages should pass through, and be stored by, your server.', 'Live audio, video or peer data needs the lowest delay.'],
];

export function ApiStylesDemo() {
  const [style, setStyle] = useState('rest');
  const [job, setJob] = useState('menu');
  const [shown, setShown] = useState(1);
  const s = STYLES[style];
  const j = JOBS[job];
  useTick(() => setShown((n) => Math.min(n + 1, s.msgs.length)), 900, shown < s.msgs.length);
  const choose = (v) => { setStyle(v); setShown(1); };
  return (
    <Demo
      stage={<>
        <Seg label="Style" value={style} onChange={choose} options={Object.entries(STYLES).map(([v, x]) => ({ v, l: x.l }))} />
        <ol className="pb-log" style={{ minHeight: 280, maxHeight: 'none' }}>
          {s.msgs.slice(0, shown).map(([from, to, text], i) => <li key={style + i}><b>{i + 1}. {from} → {to}</b><br />{text}</li>)}
        </ol>
        <Btn small onClick={() => setShown(1)}>Replay</Btn>
      </>}
      controls={<>
        <Seg label="Which would you pick?" value={job} onChange={setJob} options={Object.entries(JOBS).map(([v, x]) => ({ v, l: x.l }))} />
        <p className="pb-hintline"><b>{STYLES[j.pick].l}.</b> {j.why}</p>
        <Btn onClick={() => choose(j.pick)} tone="primary">Play {STYLES[j.pick].l}</Btn>
      </>}
      stats={<>
        <Stat label="Who starts" value={s.starts} />
        <Stat label="Direction" value={s.dir} />
        <Stat label="Runs on" value={s.on} />
      </>}
      note="These are simplified message flows. One product usually uses several: REST for the menu, a webhook for payment, SSE or a WebSocket for tracking, and WebRTC for the call."
      extra={<div style={{ overflowX: 'auto' }}>
        <h4>One or the other?</h4>
        <table className="pb-table">
          <thead><tr><th>Choice</th><th>Take the first when</th><th>Take the second when</th></tr></thead>
          <tbody>{VERSUS.map(([a, b, x, y]) => <tr key={a + b}><td><b>{a}</b> or <b>{b}</b></td><td>{x}</td><td>{y}</td></tr>)}</tbody>
        </table>
      </div>}
    />
  );
}
