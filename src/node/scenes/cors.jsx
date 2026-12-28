import { C, Box, Wire, Packet, Pill, Zone, Cross, curve } from '../../arch/engine.jsx';

const APP = { x: 130, y: 232 };
const GUARD = { x: 365, y: 232 };
const SRV = { x: 872, y: 232 };
const REQ = [[218, 212], [786, 212]];
const RES = [[786, 254], [218, 254]];
const RES_TO_GUARD = [[786, 254], [440, 254]];
const CURL = curve([215, 490], [520, 520], [820, 288]);
const CURL_BACK = curve([840, 292], [560, 545], [215, 505]);

/* a little "HTTP headers" card */
function Card({ x, y, w = 330, title, color, lines, show }) {
  const h = 34 + lines.length * 17;
  return (
    <g className="ax-t" style={{ transform: `translate(${x}px, ${y - h / 2}px) scale(${show ? 1 : 0.85})`, opacity: show ? 1 : 0, transformOrigin: `${w / 2}px ${h / 2}px` }}>
      <rect x={-w / 2} y="0" width={w} height={h} rx="11" fill="#0f1324" stroke={color} strokeWidth="1.5" />
      <text x={-w / 2 + 12} y="20" fontSize="11" fontWeight="800" letterSpacing="1" fill={color}>{title}</text>
      {lines.map((l, i) => (
        <text key={l.t} x={-w / 2 + 12} y={39 + i * 17} fontSize="11.5" fontFamily="ui-monospace, Menlo, monospace" fill={l.bad ? C.red : l.good ? C.green : '#d6dbe8'}
          textDecoration={l.strike ? 'line-through' : undefined} style={{ opacity: l.on === false ? 0 : 1, transition: 'opacity .4s' }}>{l.t}</text>
      ))}
    </g>
  );
}

const ROWS = [
  { url: 'https://app.com/page', ok: true, why: 'same origin (the path doesn’t matter)' },
  { url: 'http://app.com', ok: false, why: 'different scheme (http ≠ https)' },
  { url: 'https://api.app.com', ok: false, why: 'different host (a subdomain counts)' },
  { url: 'https://app.com:8080', ok: false, why: 'different port' },
];

function Origins({ p }) {
  return (
    <g>
      <text x="500" y="62" textAnchor="middle" fontSize="13" fontWeight="800" fill="#9aa4b8" letterSpacing="1.2">ORIGIN = SCHEME + HOST + PORT</text>
      {[['https', C.cyan, 'scheme'], ['app.com', C.amber, 'host'], [':443', C.pink, 'port']].map(([t, c, l], i) => (
        <g key={l} transform={`translate(${340 + i * 130}, 110)`}>
          <rect x="-56" y="-24" width="112" height="48" rx="12" fill="#0f1324" stroke={c} strokeWidth="2" />
          <text y="6" textAnchor="middle" fontSize="19" fontWeight="800" fontFamily="ui-monospace, Menlo, monospace" fill="#fff">{t}</text>
          <text y="46" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={c}>{l}</text>
        </g>
      ))}
      <text x="500" y="196" textAnchor="middle" fontSize="13" fill="#9aa4b8">Your page is on <tspan fill="#fff" fontWeight="800">https://app.com</tspan>. Is the URL it wants to read from the same origin?</text>
      {ROWS.map((r, i) => {
        const on = p > 0.12 + i * 0.16;
        const c = r.ok ? C.green : C.red;
        return (
          <g key={r.url} className="ax-t" style={{ transform: `translate(0px, ${230 + i * 66}px)`, opacity: on ? 1 : 0 }}>
            <rect x="130" y="0" width="740" height="52" rx="12" fill={c} fillOpacity=".07" stroke={c} strokeOpacity=".5" />
            <text x="152" y="31" fontSize="15" fontFamily="ui-monospace, Menlo, monospace" fontWeight="700" fill="#f4f6fb">{r.url}</text>
            <text x="850" y="31" textAnchor="end" fontSize="13.5" fontWeight="700" fill={c}>{r.ok ? '✓' : '✗'} {r.why}</text>
          </g>
        );
      })}
    </g>
  );
}

export default {
  steps: [
    { title: 'Same-origin policy', text: 'Browsers treat two URLs as the same “origin” only if scheme, host and port all match. By default, JavaScript on one origin is not allowed to read responses from another. That default protects users.', dur: 9 },
    { title: 'The request is sent anyway', text: 'Your frontend on https://app.com calls fetch(“https://api.com/data”). The browser sends the request and adds an Origin header saying where the call comes from. The server just sees a normal request.', dur: 7 },
    { title: 'The browser blocks the answer', text: 'The server replies 200, but with no CORS permission header. The browser’s CORS check refuses to hand the response to your JavaScript and logs “blocked by CORS policy”. The server did run the request. Only the reading was blocked.', dur: 8 },
    { title: 'The server opts in', text: 'The API adds Access-Control-Allow-Origin: https://app.com. Now the browser sees a permission slip that matches the page’s origin and lets the response through. In Express: app.use(cors({ origin: … })).', dur: 8 },
    { title: 'Preflight: “may I?” first', text: 'For “risky” requests (PUT/DELETE, JSON bodies, an Authorization header) the browser asks first with an automatic OPTIONS request: which method and headers do you want to use? The real request waits.', dur: 8 },
    { title: 'Server approves, then the real call', text: 'The server answers the preflight with the methods and headers it allows. The browser caches that for Max-Age seconds, then sends the real PUT. Preflights are why you see two requests in DevTools.', dur: 9 },
    { title: 'Cookies need an extra opt-in', text: 'To send cookies or auth with fetch(…, { credentials: "include" }), the server must also send Allow-Credentials: true, and Allow-Origin can no longer be the wildcard *. It must name the exact origin.', dur: 8 },
    { title: 'Who enforces CORS?', text: 'Only browsers. curl, Postman and server-to-server calls ignore it completely. CORS protects a user’s browser from other sites’ scripts. It is not an API firewall: you still need real authentication.', dur: 8 },
  ],

  draw({ s, p }) {
    if (s === 0) return <Origins p={p} />;

    const blocked = s === 2 && p > 0.62;
    const credBad = s === 6 && p < 0.5;
    const guardOk = (s === 3 && p > 0.7) || (s === 5 && p > 0.15) || (s === 6 && p > 0.7);
    const guardBad = blocked || (s === 6 && p > 0.3 && p < 0.5);

    const reqCard = {
      1: [{ t: 'GET /data' }, { t: 'Origin: https://app.com' }],
      2: [{ t: 'GET /data' }, { t: 'Origin: https://app.com' }],
      3: [{ t: 'GET /data' }, { t: 'Origin: https://app.com' }],
      4: [{ t: 'OPTIONS /orders' }, { t: 'Origin: https://app.com' }, { t: 'Access-Control-Request-Method: PUT' }, { t: 'Access-Control-Request-Headers:' }, { t: '   authorization, content-type' }],
      5: p < 0.5
        ? [{ t: 'OPTIONS /orders' }, { t: 'Origin: https://app.com' }, { t: 'Access-Control-Request-Method: PUT' }, { t: 'Access-Control-Request-Headers:' }, { t: '   authorization, content-type' }]
        : [{ t: 'PUT /orders' }, { t: 'Origin: https://app.com' }, { t: 'Authorization: Bearer eyJ…' }, { t: 'Content-Type: application/json' }],
      6: [{ t: 'GET /me' }, { t: 'Origin: https://app.com' }, { t: 'Cookie: session=abc123' }],
    }[s];

    const resCard = {
      2: [{ t: '200 OK' }, { t: 'Content-Type: application/json' }, { t: '(no Access-Control-Allow-Origin)', bad: true }],
      3: [{ t: '200 OK' }, { t: 'Content-Type: application/json' }, { t: 'Access-Control-Allow-Origin: https://app.com', good: true, on: p > 0.2 }],
      4: [],
      5: p < 0.5
        ? [{ t: '204 No Content' }, { t: 'Access-Control-Allow-Origin: https://app.com', good: true }, { t: 'Access-Control-Allow-Methods: GET, PUT', good: true }, { t: 'Access-Control-Allow-Headers:', good: true }, { t: '   authorization, content-type', good: true }, { t: 'Access-Control-Max-Age: 600', good: true }]
        : [{ t: '200 OK' }, { t: 'Access-Control-Allow-Origin: https://app.com', good: true }],
      6: p < 0.5
        ? [{ t: '200 OK' }, { t: 'Access-Control-Allow-Origin: *', bad: true }]
        : [{ t: '200 OK' }, { t: 'Access-Control-Allow-Origin: https://app.com', good: true }, { t: 'Access-Control-Allow-Credentials: true', good: true }],
    }[s];

    return (
      <g>
        <Zone x={20} y={36} w={440} h={400} color={C.cyan} label="🌐 YOUR BROWSER" on />

        <Wire pts={[[218, 212], [292, 212]]} color={C.pink} on={s === 1 || s === 4 || (s === 5 && p < 0.6) || s === 6 || s === 2 || s === 3} />
        <Wire pts={[[438, 212], [786, 212]]} color={C.pink} on={s === 1 || s === 4 || (s === 5 && p < 0.6) || s === 6 || s === 2 || s === 3} />
        <Wire pts={[[786, 254], [438, 254]]} color={C.green} on={s >= 2 && s <= 6} dashed={s < 2} />
        <Wire pts={[[292, 254], [218, 254]]} color={guardBad ? C.red : C.green} on={guardOk} show={s >= 2 && s <= 6} />

        <Box x={APP.x} y={APP.y} w={178} h={100} icon="⚛️" label="Frontend JS" sub="https://app.com" color={C.pink} hot={(s === 3 && p > 0.85) || (s === 1 && p < 0.15)} />
        <Box x={GUARD.x} y={GUARD.y} w={138} h={112} icon="🛡️" label="CORS check" sub="inside the browser" color={guardBad ? C.red : guardOk ? C.green : C.cyan} hot={blocked || guardOk || (s === 1 && p > 0.15 && p < 0.35)} />
        <Box x={SRV.x} y={SRV.y} w={170} h={100} icon="🖥️" label="API server" sub="https://api.com" color={C.amber} hot={(s === 1 && p > 0.5) || (s === 2 && p < 0.3) || (s === 4 && p > 0.5) || (s === 5 && p < 0.1) || (s === 5 && p > 0.6 && p < 0.75)} />

        <Card x={620} y={345} title="REQUEST" color={C.pink} lines={reqCard || [{ t: '' }]} show={!!reqCard && (s !== 4 || p > 0.2)} />
        <Card x={620} y={118} title="RESPONSE" color={C.green} lines={resCard && resCard.length ? resCard : [{ t: '' }]} show={!!resCard && resCard.length > 0 && (s !== 2 || p > 0.4) && (s !== 5 || p > 0.12) && (s !== 6 || p > 0.2) && (s !== 3 || p > 0.1)} />

        {/* packets */}
        {s === 1 && <Packet pts={REQ} p={p} from={0.15} to={0.55} color={C.pink} label="Origin: app.com" />}
        {s === 2 && (
          <>
            <Packet pts={REQ} p={p} from={0.02} to={0.3} color={C.pink} />
            <Packet pts={RES_TO_GUARD} p={p} from={0.4} to={0.7} color={C.green} label="200 + data" />
          </>
        )}
        {s === 3 && (
          <>
            <Packet pts={REQ} p={p} from={0.02} to={0.25} color={C.pink} />
            <Packet pts={RES} p={p} from={0.35} to={0.85} color={C.green} label="200 + ✓ origin" />
          </>
        )}
        {s === 4 && <Packet pts={REQ} p={p} from={0.1} to={0.5} color={C.violet} label="OPTIONS" />}
        {s === 5 && (
          <>
            <Packet pts={RES} p={p} from={0.02} to={0.28} color={C.violet} label="204 allowed" />
            <Packet pts={REQ} p={p} from={0.38} to={0.6} color={C.pink} label="PUT /orders" />
            <Packet pts={RES} p={p} from={0.68} to={0.92} color={C.green} label="200" />
          </>
        )}
        {s === 6 && (
          <>
            <Packet pts={RES_TO_GUARD} p={p} from={0.05} to={0.34} color={C.red} label="Allow-Origin: *" />
            <Packet pts={RES} p={p} from={0.58} to={0.92} color={C.green} label="200 + cookies ok" />
          </>
        )}

        <Cross x={GUARD.x} y={GUARD.y - 80} show={guardBad} />
        <Pill x={APP.x} y={340} text="🚫 blocked by CORS policy" color={C.red} show={blocked && p > 0.78} />
        <Pill x={SRV.x} y={330} text="…but the server DID run it" color={C.amber} show={s === 2 && p > 0.4} />
        <Pill x={APP.x} y={340} text="data received ✓" color={C.green} show={s === 3 && p > 0.88} />
        <Pill x={APP.x} y={340} text="PUT is on hold ⏸" color={C.violet} show={s === 4 && p > 0.55} />
        <Pill x={SRV.x} y={330} text="“sure: GET, PUT, these headers”" color={C.violet} show={s === 5 && p < 0.5 && p > 0.1} />
        <Pill x={GUARD.x} y={330} text="preflight passed ✓" color={C.green} show={s === 5 && p > 0.3 && p < 0.6} />
        <Pill x={APP.x} y={340} text="credentials: 'include'" color={C.pink} show={s === 6} />
        <Pill x={GUARD.x} y={330} text="* not allowed with cookies" color={C.red} show={s === 6 && p > 0.34 && p < 0.52} />
        <Pill x={500} y={480} text="app.use(cors({ origin: 'https://app.com' }))" color={C.green} show={s === 3 && p > 0.35} />
        <Pill x={500} y={480} text="app.use(cors({ origin: 'https://app.com', credentials: true }))" color={C.green} show={s === 6 && p > 0.58} />

        {/* step 7: no browser, no CORS */}
        {s === 7 && (
          <g>
            <Box x={130} y={490} w={170} h={64} icon="⌨️" label="curl · Postman" sub="or another server" color={C.green} hot={p > 0.2} />
            <Wire pts={CURL} color={C.green} on show />
            <Wire pts={CURL_BACK} color={C.green} on={p > 0.5} show />
            <Packet pts={CURL} p={p} from={0.15} to={0.5} color={C.green} label="GET /data" />
            <Packet pts={CURL_BACK} p={p} from={0.55} to={0.92} color={C.green} label="200 ✓" />
            <Pill x={365} y={332} text="the browser’s guard isn’t on this path" color={C.cyan} show={p > 0.3} />
            <Pill x={640} y={440} text="CORS protects users’ browsers, not your API" color={C.amber} show={p > 0.6} />
          </g>
        )}
      </g>
    );
  },
};
