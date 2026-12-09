import { C, Box, Wire, Packet, Pill, Note, Cross, curve } from '../../arch/engine.jsx';

/* Scene 2: the middleware chain, four scenarios built from one drawing routine */
const Y = 200;
const STAGES = [
  { id: 'logger', label: 'logger', x: 215, color: C.cyan },
  { id: 'json', label: 'express.json()', x: 375, color: C.blue },
  { id: 'auth', label: 'authenticate', x: 535, color: C.amber },
  { id: 'handler', label: 'POST /posts', x: 695, color: C.green },
];
const CLIENT = [70, Y];
const ERR = [455, 70];

const wireIn = (k) => [[k === 0 ? CLIENT[0] + 52 : STAGES[k - 1].x + 61, Y], [STAGES[k].x - 61, Y]];
const packIn = (k) => [[k === 0 ? CLIENT[0] : STAGES[k - 1].x, Y], [STAGES[k].x, Y]];
const errPts = [
  null,
  [[375, 168], [375, 100]],
  [[535, 168], [535, 100]],
  curve([695, 168], [695, 70], [585, 70]),
];
const respPts = (k) => [[STAGES[k].x, Y], [STAGES[k].x, 395], [CLIENT[0], 395], [CLIENT[0], Y + 36]];
const respWire = (k) => [[STAGES[k].x, Y + 33], [STAGES[k].x, 395], [CLIENT[0], 395], [CLIENT[0], Y + 36]];
const ERR_RESP = [[ERR[0], ERR[1]], [CLIENT[0], ERR[1]], [CLIENT[0], Y - 35]];

/* ---------- code shown under the animation ---------- */
const APP = [
  'app.use(logger);',
  'app.use(express.json());',
  'app.use(authenticate);',
  "app.post('/posts', createPost);",
  'app.use(errorHandler);',
];

const L = (c, t) => ({ c, t });
const CODE = {
  logger: { name: 'logger', lines: [L('function logger(req, res, next) {'), L('  console.log(req.method, req.url);', 0.1), L('  next();   // pass the baton', 0.6), L('}')] },
  jsonOk: { name: 'express.json()', lines: [L('// what express.json() does, simplified'), L('function json(req, res, next) {'), L('  req.body = JSON.parse(rawBody);', 0.1), L('  next();   // body is now an object', 0.6), L('}')] },
  jsonBad: { name: 'express.json()', lines: [L('function json(req, res, next) {'), L('  try {'), L('    req.body = JSON.parse(rawBody);   // 💥 throws', 0.15), L('  } catch (err) {'), L('    next(err);   // skip to the error handler', 0.6), L('  }'), L('}')] },
  authOk: { name: 'authenticate', lines: [L('function authenticate(req, res, next) {'), L('  const token = req.headers.authorization;', 0.1), L('  const user = verify(token);   // valid ✓', 0.35), L('  req.user = user;   // later steps can use it', 0.6), L('  next();', 0.85), L('}')] },
  authFail: { name: 'authenticate', lines: [L('function authenticate(req, res, next) {'), L('  const token = req.headers.authorization;', 0.1), L('  if (!token) {   // nothing sent', 0.4), L("    return res.status(401).send('Log in first');", 0.7), L('  }   // next() is never called: chain stops'), L('  next();'), L('}')] },
  handlerOk: { name: 'createPost', lines: [L("app.post('/posts', (req, res) => {"), L('  const post = save(req.body, req.user);', 0.15), L('  res.status(201).json(post);   // end of the road', 0.6), L('});')] },
  handlerThrow: { name: 'createPost', lines: [L("app.post('/posts', async (req, res, next) => {"), L('  try {'), L('    await save(req.body);   // 💥 database is down', 0.2), L('  } catch (err) {'), L('    next(err);   // hand the problem over', 0.6), L('  }'), L('});')] },
  errorH: { name: 'errorHandler', lines: [L('// 4 arguments = Express knows it handles errors'), L('function errorHandler(err, req, res, next) {'), L('  console.error(err.message);', 0.2), L('  res.status(err.status || 500).json({ error: err.message });', 0.6), L('}')] },
};

/* ---------- scenarios ---------- */
const intro = (note) => ({ k: 'intro', title: 'A request arrives', text: `A client sends POST /posts with a JSON body. ${note} Express pushes it through the middleware in the order you registered them.` });

const pass = (at, title, text, code) => ({ k: 'pass', at, title, text, code });

export const SCENARIOS = [
  {
    id: 'happy', icon: '✅', name: 'Everything OK', blurb: 'valid token, valid JSON',
    auth: 'Bearer abc123', rawBody: '{"title":"Hi"}', parsed: true,
    steps: [
      intro('It has a valid login token.'),
      pass(0, '1. logger: notes it and moves on', 'The logger only writes “POST /posts” to the console, then calls next(). Without next() the request would just hang here forever.', CODE.logger),
      pass(1, '2. express.json(): turns text into an object', 'The body arrived as a raw string. This middleware parses it and stores the result on req.body, so every later step can use a real object.', CODE.jsonOk),
      pass(2, '3. authenticate: who is this?', 'It checks the token, then writes req.user. This is how middleware talks to later steps: by adding things to the shared req object.', CODE.authOk),
      { k: 'stop', at: 3, title: '4. Route handler: does the real work', text: 'The route matches, uses req.body and req.user, saves the post and answers with res.json(). It does not call next() because nobody needs to run after it.', code: CODE.handlerOk, status: '201' },
      { k: 'resp', via: 3, title: 'The response goes out', text: 'The response leaves directly from the handler. Middleware you placed BEFORE only saw the request; the answer does not walk back through them.' },
      { k: 'recap', title: 'The pattern to remember', text: 'Each middleware either calls next() (keep going) or sends a response (stop). The order of app.use / app.post lines is the order of the journey.' },
    ],
  },
  {
    id: 'noauth', icon: '🔒', name: 'No login token', blurb: 'auth stops the chain',
    auth: null, rawBody: '{"title":"Hi"}', parsed: true,
    steps: [
      intro('This one has NO login token.'),
      pass(0, '1. logger: notes it and moves on', 'The logger does not care who you are. It logs and calls next().', CODE.logger),
      pass(1, '2. express.json(): parses the body', 'Body parsed into req.body. Still nothing wrong with the request itself.', CODE.jsonOk),
      { k: 'stop', at: 2, title: '3. authenticate: stop right here', text: 'No token, so authenticate answers 401 itself and does NOT call next(). The chain ends. This is the whole idea of guarding a route.', code: CODE.authFail, status: '401' },
      { k: 'resp', via: 2, title: '401 goes back to the client', text: 'The handler never even woke up: no database call, no work wasted. Put checks early and cheap things get protected for free.' },
      { k: 'recap', title: 'What if auth were AFTER the route?', text: 'Then the handler would run first and save the post for an anonymous user. Order is security here, so always register guards before the routes they protect.' },
    ],
  },
  {
    id: 'badjson', icon: '🧾', name: 'Broken JSON', blurb: 'error skips ahead',
    auth: 'Bearer abc123', rawBody: '{"title": }', parsed: false,
    steps: [
      intro('The body is malformed JSON: {"title": }.'),
      pass(0, '1. logger: notes it and moves on', 'So far the request looks normal.', CODE.logger),
      { k: 'throw', at: 1, title: '2. express.json(): cannot parse it', text: 'JSON.parse fails. The parser calls next(err). Passing an argument to next() means “something went wrong”.', code: CODE.jsonBad, status: '400' },
      { k: 'err', at: 1, title: 'Express skips the normal middleware', text: 'With an error in flight, Express jumps over authenticate and the route entirely and looks for the next ERROR middleware (the one with 4 arguments).' },
      { k: 'errh', title: 'The error handler answers', text: 'One central place decides what the client sees. No try/catch copy-pasted in every route, and it can hide ugly details behind a clean message.', code: CODE.errorH, status: '400' },
      { k: 'resp', via: 'err', title: '400 Bad Request goes back', text: 'The client learns its JSON was wrong, and our auth and database code never ran for a request that could not be valid anyway.' },
      { k: 'recap', title: 'Rule: next(err) = jump to the error handler', text: 'next() moves forward by one step. next(err) skips everything normal and lands on the first middleware that takes (err, req, res, next).' },
    ],
  },
  {
    id: 'crash', icon: '💥', name: 'Handler fails', blurb: 'DB down, one error handler',
    auth: 'Bearer abc123', rawBody: '{"title":"Hi"}', parsed: true,
    steps: [
      intro('Everything about it is valid, but the database is down.'),
      pass(0, '1. logger', 'Logs and calls next().', CODE.logger),
      pass(1, '2. express.json()', 'Parses the body into req.body.', CODE.jsonOk),
      pass(2, '3. authenticate', 'Token is fine, req.user is set, next() is called.', CODE.authOk),
      { k: 'throw', at: 3, title: '4. Route handler: the database fails', text: 'await save() rejects. The handler catches it and calls next(err) instead of leaving the request hanging with no answer.', code: CODE.handlerThrow, status: '500' },
      { k: 'err', at: 3, title: 'The error travels to the error handler', text: 'Same mechanism as the bad-JSON case: any step can fail and they all end up in the same place.' },
      { k: 'errh', title: 'One handler for every failure', text: 'It logs the real reason for you and sends a safe, generic 500 to the user. In Express 5, a rejected promise in an async handler is passed to it automatically.', code: CODE.errorH, status: '500' },
      { k: 'resp', via: 'err', title: '500 goes back', text: 'The user sees a clean error, your logs hold the details, and the server keeps serving other requests.' },
    ],
  },
];

/* ---------- derive what is true at (s, p) ---------- */
function derive(sc, s, p) {
  const steps = sc.steps;
  const st = {}; // stage status: idle | active | passed | stopped | dead | skipped
  let ended = false;
  let errUsed = false;
  let resIdx = -1;
  steps.forEach((x, i) => {
    if (x.k === 'pass' || x.k === 'stop' || x.k === 'throw') {
      const doneNow = i < s || (i === s && p > 0.5);
      const arrived = i < s || (i === s && p > 0.36);
      st[x.at] = doneNow ? (x.k === 'pass' ? 'passed' : x.k === 'stop' ? 'stopped' : 'dead') : arrived ? 'active' : 'idle';
    }
    if (x.k === 'errh' && i <= s) errUsed = true;
    if (x.k === 'err' && i <= s) errUsed = true;
    if (x.k === 'stop' || x.k === 'errh') if (resIdx < 0) resIdx = i;
    if ((x.k === 'resp' || x.k === 'recap') && i <= s) ended = true;
  });
  const idxOf = (id) => steps.findIndex((x) => (x.k === 'pass' || x.k === 'stop' || x.k === 'throw') && x.at === id);
  const reached = (k) => { const i = idxOf(k); return i >= 0 && (i < s || (i === s && p > 0.5)); };
  const resSet = resIdx >= 0 && (s > resIdx || (s === resIdx && p > 0.5));
  return { st, ended, errUsed, reached, resSet, resIdx, idxOf };
}

export function buildScene(sc) {
  return {
    h: 450,
    steps: sc.steps.map((x) => ({ title: x.title, text: x.text, dur: x.k === 'recap' ? 7 : 5.5 })),

    draw({ s, p }) {
      const step = sc.steps[s];
      const d = derive(sc, s, p);
      const stageStatus = (k) => {
        const v = d.st[k];
        if (v) return v;
        return d.ended || d.errUsed ? 'skipped' : 'idle';
      };
      const subOf = (k) => ({ idle: '', active: 'working…', passed: 'next() ✓', stopped: 'res.send() 🛑', dead: 'failed 💥', skipped: 'skipped' }[stageStatus(k)]);

      const respVia = step.k === 'resp' ? step.via : null;
      const showRespWire = (k) => (step.k === 'resp' && step.via === k) || (s > sc.steps.findIndex((x) => x.k === 'resp') && sc.steps.some((x) => x.k === 'resp' && x.via === k) && step.k === 'recap');
      const errActive = d.errUsed && ['err', 'errh', 'resp'].includes(step.k) && step.k !== 'resp';

      /* req card rows */
      const bodyDone = sc.parsed && d.reached(1);
      const userDone = d.reached(2) && sc.auth && stageStatus(2) === 'passed';
      const rows = [
        ['method + url', 'POST /posts', false],
        ['headers.authorization', sc.auth || '(missing)', !sc.auth],
        ['body', bodyDone ? '{ title: "Hi" }' : sc.rawBody, !sc.parsed && d.reached(1) ? 'bad' : false, bodyDone ? 'object ✓' : 'raw string'],
      ];
      if (userDone) rows.push(['req.user', '{ id: 7 }', false, 'added by auth']);
      const lastStatus = [...sc.steps.slice(0, s + 1)].reverse().find((x) => x.status);
      const showStatus = d.resSet && lastStatus;

      const hotStage = (k) => stageStatus(k) === 'active' || (step.at === k && p > 0.36 && ['pass', 'stop', 'throw'].includes(step.k));

      return (
        <g>
          {/* normal pipeline wires */}
          {STAGES.map((_, k) => <Wire key={k} pts={wireIn(k)} color={STAGES[k].color} on={step.at === k && ['pass', 'stop', 'throw'].includes(step.k) && p < 0.5} />)}
          {/* error wires */}
          {[1, 2, 3].map((k) => <Wire key={k} pts={errPts[k]} color={C.orange} dashed on={step.k === 'err' && step.at === k} show={true} />)}
          <Wire pts={ERR_RESP} color={C.orange} on={step.k === 'resp' && step.via === 'err'} show={d.errUsed} />
          {STAGES.map((_, k) => <Wire key={k} pts={respWire(k)} color={C.green} on={respVia === k} show={showRespWire(k) || respVia === k} />)}
          <Note x={380} y={415} size={11.5} show={respVia !== null && respVia !== 'err'} color="#9aa4b8">the response leaves directly: it does not walk back through earlier middleware</Note>

          {/* nodes */}
          <Box x={CLIENT[0]} y={CLIENT[1]} w={104} h={70} icon="🧑‍💻" label="Client" sub={step.k === 'resp' && p > 0.7 ? `got ${lastStatus?.status}` : 'sends request'} color={C.pink}
            hot={step.k === 'intro' || (step.k === 'resp' && p > 0.7)} />
          {STAGES.map((g, k) => {
            const stt = stageStatus(k);
            return (
              <Box key={g.id} x={g.x} y={Y} w={122} h={66} label={g.label} sub={subOf(k)} color={stt === 'stopped' ? C.red : g.color}
                hot={hotStage(k)} dead={stt === 'dead'} dim={stt === 'skipped'} />
            );
          })}
          <Box x={ERR[0]} y={ERR[1]} w={260} h={60} label="errorHandler (err, req, res, next)" sub={step.k === 'errh' ? 'builds the error response' : d.errUsed ? 'caught it' : 'only runs when next(err)'}
            color={C.orange} dashed={!d.errUsed} hot={step.k === 'errh' || (step.k === 'err' && p > 0.5)} />

          {/* shared req object */}
          <g style={{ opacity: s >= 0 ? 1 : 0 }}>
            <rect x={800} y={42} width={190} height={showStatus ? 290 : 250} rx={14} fill="#0f1324" stroke={C.cyan} strokeWidth="1.6" style={{ filter: 'drop-shadow(0 0 8px #4cc9f033)', transition: 'height .4s' }} />
            <text x={814} y={64} fontSize="13" fontWeight="800" fill={C.cyan}>📦 req</text>
            <text x={976} y={64} fontSize="10.5" fill="#9aa4b8" textAnchor="end">one shared object</text>
            {rows.map(([k, v, bad, tag], i) => {
              const fresh = (k === 'req.user' && d.st[2] === 'passed' && step.at === 2) || (k === 'body' && bodyDone && step.at === 1);
              return (
                <g key={k} className="ax-t" style={{ opacity: 1 }}>
                  <rect x={808} y={76 + i * 56} width={174} height={48} rx={9} fill={fresh ? 'rgba(61,220,132,.13)' : 'rgba(255,255,255,.04)'} stroke={bad === 'bad' ? C.red : fresh ? C.green : 'transparent'} strokeWidth="1.4" />
                  <text x={816} y={92 + i * 56} fontSize="10.5" fill="#9aa4b8">{k}{tag ? ` · ${tag}` : ''}</text>
                  <text x={816} y={113 + i * 56} fontSize="12.5" fontFamily="ui-monospace, Menlo, monospace" fill={bad ? '#ff9aa2' : '#f4f6fb'}>{v}</text>
                </g>
              );
            })}
            {showStatus && (
              <g>
                <rect x={808} y={76 + rows.length * 56} width={174} height={44} rx={9} fill="rgba(255,138,91,.12)" stroke={lastStatus.status.startsWith('2') ? C.green : C.red} strokeWidth="1.4" />
                <text x={816} y={92 + rows.length * 56} fontSize="10.5" fill="#9aa4b8">res.status</text>
                <text x={816} y={110 + rows.length * 56} fontSize="14" fontWeight="800" fontFamily="ui-monospace, Menlo, monospace" fill={lastStatus.status.startsWith('2') ? C.green : '#ff9aa2'}>{lastStatus.status}</text>
              </g>
            )}
          </g>

          {/* moving things */}
          {['pass', 'stop', 'throw'].includes(step.k) && <Packet pts={packIn(step.at)} p={p} from={0.04} to={0.4} color={STAGES[step.at].color} label="req" />}
          {step.k === 'err' && <Packet pts={errPts[step.at]} p={p} from={0.05} to={0.6} color={C.orange} label="next(err)" />}
          {step.k === 'resp' && step.via !== 'err' && <Packet pts={respPts(step.via)} p={p} from={0.05} to={0.75} color={C.green} label="res" />}
          {step.k === 'resp' && step.via === 'err' && <Packet pts={ERR_RESP} p={p} from={0.05} to={0.75} color={C.orange} label="res" />}

          {/* explanations that pop up */}
          {STAGES.map((g, k) => {
            const on = step.at === k && p > 0.55;
            const txt = {
              pass: { 0: 'logs it', 1: 'req.body parsed', 2: 'req.user added' }[k],
              stop: k === 2 ? 'no token → 401' : 'does the work',
              throw: k === 1 ? 'JSON.parse throws' : 'DB error',
            };
            const t = step.k === 'pass' ? txt.pass : step.k === 'stop' ? txt.stop : step.k === 'throw' ? txt.throw : null;
            return t ? <Pill key={g.id} x={g.x} y={278} text={t} color={step.k === 'pass' ? C.green : step.k === 'stop' && k !== 3 ? C.red : step.k === 'throw' ? C.red : C.green} show={on && step.at === k} /> : null;
          })}
          {step.k === 'pass' && <Pill x={STAGES[step.at].x} y={310} text="next() →" color={C.cyan} solid show={p > 0.78} />}
          {step.k === 'stop' && step.at !== 3 && <Cross x={STAGES[step.at].x + 52} y={Y - 28} show={p > 0.6} />}
          {step.k === 'recap' && <Note x={500} y={330} size={16} bold color="#cdd3e1">next() = keep going &nbsp;·&nbsp; res.send() = stop &nbsp;·&nbsp; next(err) = jump to the error handler</Note>}
          {errActive && step.k === 'err' && <Note x={720} y={125} size={11.5} color="#ffb48f">normal steps skipped</Note>}
        </g>
      );
    },

    extra({ s, p }) {
      const step = sc.steps[s];
      const code = step.k === 'err' ? sc.steps[s - 1].code : step.code;
      const appLine = ['pass', 'stop', 'throw', 'err'].includes(step.k) ? (step.k === 'err' ? 4 : step.at) : step.k === 'errh' ? 4 : -1;
      let hl = -1;
      if (code) code.lines.forEach((ln, i) => { if (ln.t != null && (step.k === 'err' || p >= ln.t)) hl = i; });
      return (
        <div className="nf-code">
          <div className="nf-file">
            <header>📄 app.js <small>the order = the journey</small></header>
            <pre>{APP.map((l, i) => <span key={l} className={i === appLine ? 'on' : ''}>{l}{'\n'}</span>)}</pre>
          </div>
          <div className="nf-file">
            <header>{code ? <>🔎 {code.name} <small>running now</small></> : '🔎 Waiting for the next step'}</header>
            <pre>{code ? code.lines.map((ln, i) => <span key={i} className={i === hl ? 'on' : ''}>{ln.c}{'\n'}</span>) : <span className="mute">{'// pick a step to see the code that runs'}{'\n'}</span>}</pre>
          </div>
        </div>
      );
    },
  };
}
