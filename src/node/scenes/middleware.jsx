import { C, Box, Wire, Packet, Pill, Note, Cross, curve } from '../../arch/engine.jsx';

const Y = 270;
const X = { client: 78, logger: 245, parser: 395, auth: 545, route: 710 };
const hop = (a, b) => [[a + 58, Y], [b - 58, Y]];
const OUT = curve([710, Y + 36], [400, 470], [90, Y + 38]);
const ERR = curve([710, Y + 36], [715, 410], [715, 430]);
const ERR_OUT = curve([640, 468], [380, 520], [90, Y + 38]);
const FAIL_OUT = curve([545, Y + 36], [330, 440], [90, Y + 38]);

const FIELDS = [
  { k: 'method', v: "'GET'", at: 0 },
  { k: 'url', v: "'/me'", at: 0 },
  { k: 'headers', v: '{ authorization }', at: 0 },
  { k: 'body', v: '{ … }', at: 2 },
  { k: 'user', v: '{ id: 7 }', at: 3 },
];

function ReqCard({ stage, hot }) {
  const x = 385;
  const y = 62;
  return (
    <g>
      <rect x={x} y={y} width="230" height={34 + FIELDS.length * 19} rx="12" fill="#0f1324" stroke={C.pink} strokeWidth="1.6" style={{ filter: hot ? `drop-shadow(0 0 12px ${C.pink}99)` : undefined }} />
      <text x={x + 14} y={y + 21} fontSize="12" fontWeight="800" fill={C.pink} letterSpacing="1">req  (the object that travels)</text>
      {FIELDS.map((f, i) => (
        <text key={f.k} x={x + 16} y={y + 44 + i * 19} fontSize="12.5" fontFamily="ui-monospace, Menlo, monospace" fill="#e6e9f2"
          style={{ opacity: stage >= f.at ? 1 : 0, transition: 'opacity .5s' }}>
          <tspan fill="#9aa4b8">.{f.k}</tspan> = <tspan fill={f.at ? C.green : '#ffcf7a'}>{f.v}</tspan>
        </text>
      ))}
    </g>
  );
}

export default {
  steps: [
    { title: 'An assembly line for requests', text: 'Middleware are functions that sit between “request arrived” and “response sent”. Each gets (req, res, next), may do some work, then calls next() to pass the request along.', dur: 7 },
    { title: 'logger: look, note it, next()', text: 'The first middleware logs the request, then calls next(). It doesn’t answer the client. It only observes, then hands over.' },
    { title: 'json parser: enriches req', text: 'express.json() reads the raw bytes, parses them and attaches the result as req.body. Later steps get a ready-to-use object. Middleware communicates by adding to req.' },
    { title: 'auth: who is asking?', text: 'The auth middleware checks the token, finds the user and sets req.user, then calls next(). Handlers further down can trust that req.user exists.' },
    { title: 'The route handler finishes the job', text: 'The handler is the last stop. It does the real work and sends the response with res.json(). It does not call next(), so the chain ends here.', dur: 7 },
    { title: 'Short-circuit: stop early', text: 'No valid token? auth sends 401 and never calls next(). The request goes no further, so the handler is never reached. This is how middleware protects routes.', dur: 7 },
    { title: 'Errors skip to the error handler', text: 'If anything throws (or calls next(err)), Express jumps over the normal middleware to the special 4-argument handler (err, req, res, next), which turns it into a clean 500 response.', dur: 8 },
    { title: 'Order is everything', text: 'Middleware run in the order you app.use() them. Put auth before express.json() and auth can’t read req.body. Common ones go first, specific routes last, error handler at the very end.', dur: 8 },
  ],

  draw({ s, p }) {
    const swapped = s === 7 && p > 0.3;
    const stage = s <= 1 ? 0 : s === 2 ? (p > 0.55 ? 2 : 0) : s === 3 ? (p > 0.55 ? 3 : 2) : s === 4 ? 3 : s === 5 ? 0 : s === 6 ? 3 : 0;
    const authFails = s === 5;
    const boom = s === 6;

    const xParser = swapped ? X.auth : X.parser;
    const xAuth = swapped ? X.parser : X.auth;

    return (
      <g>
        <ReqCard stage={stage} hot={s === 2 || s === 3} />

        <Wire pts={hop(X.client, X.logger)} color={C.pink} on={s === 1 || (s === 5 && p < 0.15) || (s === 6 && p < 0.1)} />
        <Wire pts={hop(X.logger, xParser)} color={C.pink} on={s === 2 || (s === 5 && p > 0.1 && p < 0.25) || (s === 6 && p > 0.05 && p < 0.2)} />
        <Wire pts={hop(xParser, xAuth)} color={C.pink} on={s === 3 || (s === 5 && p > 0.2 && p < 0.35) || (s === 6 && p > 0.15 && p < 0.3)} />
        <Wire pts={hop(xAuth, X.route)} color={C.pink} on={s === 4 || (s === 6 && p > 0.25 && p < 0.4)} show={!authFails} />
        <Wire pts={OUT} color={C.green} on={s === 4 && p > 0.5} show={s === 4} />
        <Wire pts={FAIL_OUT} color={C.red} on={authFails && p > 0.45} show={authFails} />
        <Wire pts={ERR} color={C.red} on={boom && p > 0.4} show={boom} />
        <Wire pts={ERR_OUT} color={C.orange} on={boom && p > 0.65} show={boom} />

        <Box x={X.client} y={Y} w={112} h={72} label="🧑 Client" sub="GET /me" color={C.pink} hot={(s === 1 && p < 0.2) || (s === 4 && p > 0.85) || (authFails && p > 0.8)} />
        <Box x={X.logger} y={Y} w={118} h={72} label="logger" sub="log + next()" color={C.cyan} hot={s === 1 && p > 0.3 && p < 0.7} />
        <Box x={xParser} y={Y} w={118} h={72} label="json parser" sub="sets req.body" color={C.amber} hot={(s === 2 && p > 0.2 && p < 0.8) || (swapped && p > 0.45 && p < 0.75)} />
        <Box x={xAuth} y={Y} w={118} h={72} label="auth" sub={authFails ? 'no token ✖' : 'sets req.user'} color={C.violet} hot={(s === 3 && p > 0.2 && p < 0.8) || (authFails && p > 0.35 && p < 0.7)} />
        <Box x={X.route} y={Y} w={150} h={72} icon="🎯" label="route handler" sub="GET /me" color={C.green} dead={boom && p > 0.35} dim={authFails} hot={s === 4 && p > 0.25 && p < 0.7} />
        <Box x={560} y={468} w={160} h={64} icon="🛟" label="error handler" sub="(err, req, res, next)" color={C.orange} show={boom} hot={boom && p > 0.5} />

        {/* packets */}
        {s === 1 && (
          <>
            <Packet pts={hop(X.client, X.logger)} p={p} from={0.05} to={0.3} color={C.pink} label="request" />
            <Packet pts={hop(X.logger, X.parser)} p={p} from={0.75} to={0.95} color={C.pink} label="next()" />
          </>
        )}
        {s === 2 && <Packet pts={hop(X.parser, X.auth)} p={p} from={0.65} to={0.9} color={C.pink} label="next()" />}
        {s === 3 && <Packet pts={hop(X.auth, X.route)} p={p} from={0.7} to={0.92} color={C.pink} label="next()" />}
        {s === 4 && <Packet pts={OUT} p={p} from={0.5} to={0.92} color={C.green} label="200 JSON" />}
        {s === 5 && (
          <>
            <Packet pts={hop(X.client, X.logger)} p={p} from={0.0} to={0.12} color={C.pink} />
            <Packet pts={hop(X.logger, X.parser)} p={p} from={0.12} to={0.22} color={C.pink} />
            <Packet pts={hop(X.parser, X.auth)} p={p} from={0.22} to={0.34} color={C.pink} />
            <Packet pts={FAIL_OUT} p={p} from={0.48} to={0.88} color={C.red} label="401" />
          </>
        )}
        {s === 6 && (
          <>
            <Packet pts={hop(X.client, X.logger)} p={p} from={0.0} to={0.1} color={C.pink} />
            <Packet pts={hop(X.logger, X.parser)} p={p} from={0.1} to={0.2} color={C.pink} />
            <Packet pts={hop(X.parser, X.auth)} p={p} from={0.2} to={0.3} color={C.pink} />
            <Packet pts={hop(X.auth, X.route)} p={p} from={0.3} to={0.4} color={C.pink} />
            <Packet pts={ERR} p={p} from={0.42} to={0.62} color={C.red} label="next(err)" />
            <Packet pts={ERR_OUT} p={p} from={0.68} to={0.95} color={C.orange} label="500" />
          </>
        )}

        <Cross x={X.auth} y={Y - 58} show={authFails && p > 0.4} />
        <Pill x={X.logger} y={Y - 62} text="GET /me · 3 ms" color={C.cyan} show={s === 1 && p > 0.45} />
        <Pill x={X.parser} y={Y + 62} text="raw bytes → object" color={C.amber} show={s === 2 && p > 0.4} />
        <Pill x={X.auth} y={Y + 62} text="token ✓ → user 7" color={C.violet} show={s === 3 && p > 0.4} />
        <Pill x={X.route} y={Y + 62} text="res.json(…) · chain ends" color={C.green} show={s === 4 && p > 0.5} />
        <Pill x={X.route} y={Y - 62} text="never reached" color={C.grey} show={authFails && p > 0.5} />
        <Pill x={X.auth} y={Y + 62} text="res.status(401) · no next()" color={C.red} show={authFails && p > 0.45} />
        <Pill x={X.route} y={Y - 62} text="throw new Error()" color={C.red} show={boom && p > 0.38} />
        <Pill x={400} y={415} text="skips the middleware in between" color={C.orange} show={boom && p > 0.55} />
        <Pill x={470} y={Y + 105} text={swapped ? '⚠ auth now runs before the parser: req.body is undefined' : 'logger → parser → auth → routes → error handler'} color={swapped ? C.red : C.cyan} show={s === 7 && p > 0.1} />
        <Note x={470} y={Y + 140} size={12.5} color="#6f7b92" show={s === 0 && p > 0.3}>app.use(logger); app.use(express.json()); app.use(auth); app.get('/me', handler);</Note>
        <Note x={470} y={Y + 140} size={12.5} color="#6f7b92" show={s === 7 && p > 0.1}>app.use() order = execution order</Note>
      </g>
    );
  },
};
