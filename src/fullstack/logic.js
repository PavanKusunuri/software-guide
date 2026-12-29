/* Pure logic behind the Full-Stack demos. No React in here, so it is easy to reason about.
   Timings, sizes and probabilities are teaching models, not benchmarks. */

/* ───────────── 01 · ORM query builder ───────────── */
export const AUTHORS = [{ id: 1, name: 'Maya' }, { id: 2, name: 'Sam' }];
export const POSTS = [
  { id: 1, title: 'Hello ORM', published: true, views: 120, authorId: 1 },
  { id: 2, title: 'Draft ideas', published: false, views: 3, authorId: 1 },
  { id: 3, title: 'Why tests matter', published: true, views: 310, authorId: 2 },
  { id: 4, title: 'Ship on Fridays?', published: true, views: 95, authorId: 2 },
  { id: 5, title: 'Unfinished rant', published: false, views: 0, authorId: 2 },
];

export function buildQuery({ where, cols, sort, limit, author }) {
  const orm = ['const posts = await prisma.post.findMany({'];
  const picked = cols === 'title' ? ['id', 'title'] : ['id', 'title', 'published', 'views', 'authorId'];
  if (where === 'published') orm.push('  where: { published: true },');
  if (where === 'popular') orm.push('  where: { published: true, views: { gte: 100 } },');
  if (cols === 'title') orm.push(`  select: { id: true, title: true${author ? ', author: true' : ''} },`);
  else if (author) orm.push('  include: { author: true },');
  if (sort) orm.push("  orderBy: { views: 'desc' },");
  if (limit) orm.push(`  take: ${limit},`);
  orm.push('});');

  const params = [];
  const conds = [];
  if (where !== 'all') { params.push(true); conds.push(`published = $${params.length}`); }
  if (where === 'popular') { params.push(100); conds.push(`views >= $${params.length}`); }
  // the ORM quietly fetches the foreign key when it needs it to attach the author
  const sqlCols = author && !picked.includes('authorId') ? [...picked, 'authorId'] : picked;
  const sql = [`SELECT ${sqlCols.map((c) => (c === 'authorId' ? '"authorId"' : c)).join(', ')}\nFROM "Post"`];
  if (conds.length) sql[0] += `\nWHERE ${conds.join(' AND ')}`;
  if (sort) sql[0] += '\nORDER BY views DESC';
  if (limit) { params.push(limit); sql[0] += `\nLIMIT $${params.length}`; }

  let rows = POSTS.filter((p) => (where === 'all' || p.published) && (where !== 'popular' || p.views >= 100));
  if (sort) rows = [...rows].sort((a, b) => b.views - a.views);
  if (limit) rows = rows.slice(0, limit);
  if (author) sql.push('SELECT id, name\nFROM "User"\nWHERE id IN (…author ids from the first query…)');
  const result = rows.map((r) => {
    const o = Object.fromEntries(picked.map((c) => [c, r[c]]));
    if (author) o.author = AUTHORS.find((a) => a.id === r.authorId);
    return o;
  });
  return { orm: orm.join('\n'), sql, params, result };
}

/* ───────────── 02 · N+1 ───────────── */
export function nPlusOne({ posts, latency, mode }) {
  const queries = mode === 'lazy' ? 1 + posts : mode === 'batch' ? 2 : 1;
  const rows = mode === 'join' ? posts : posts * 2;
  const ms = queries * (latency + 0.2) + rows * 0.01;
  return { queries, ms };
}

/* ───────────── 03 · Migrations ───────────── */
export const MIGRATIONS = [
  { id: '001_create_users', sum: 'a1f0', cols: ['id', 'email'] },
  { id: '002_add_name', sum: 'b7c2', cols: ['name'] },
  { id: '003_add_phone', sum: 'c93d', cols: ['phone'] },
  { id: '004_add_plan', sum: 'd4e8', cols: ['plan'] },
];
export const EDITED = { id: '002_add_name', sum: 'ff19', cols: ['full_name'] };
export const migrationFiles = (edited) => MIGRATIONS.map((m) => (edited && m.id === EDITED.id ? EDITED : m));
/** An environment stores what it has applied: [{ id, sum, cols }] */
export const mismatch = (applied, files) => applied.find((a) => files.find((f) => f.id === a.id).sum !== a.sum) || null;
export function migrate(applied, files) {
  if (mismatch(applied, files)) return applied;
  return [...applied, ...files.slice(applied.length)];
}
export const columnsOf = (applied) => applied.flatMap((a) => a.cols);

/* ───────────── 04 · Two buyers, one ticket ───────────── */
const s = (who, sql, note, tone, stock, orders) => ({ who, sql, note, tone, stock, orders });
export const RACE = {
  naive: [
    s('Ana', 'SELECT stock …', 'reads stock = 1 → “available”', '', 1, 0),
    s('Ben', 'SELECT stock …', 'also reads stock = 1 → “available”', 'warn', 1, 0),
    s('Ana', 'UPDATE … SET stock = 0', 'writes 1 − 1 = 0, creates an order', '', 0, 1),
    s('Ben', 'UPDATE … SET stock = 0', 'writes 1 − 1 = 0 from a stale read, creates an order', 'bad', 0, 2),
  ],
  tx: [
    s('Ana', 'BEGIN; SELECT stock …', 'reads stock = 1', '', 1, 0),
    s('Ben', 'BEGIN; SELECT stock …', 'reads stock = 1 (Ana has not committed)', 'warn', 1, 0),
    s('Ana', 'UPDATE … SET stock = 0; COMMIT', 'order saved', '', 0, 1),
    s('Ben', 'UPDATE … SET stock = 0; COMMIT', 'READ COMMITTED allows it: the value came from app memory', 'bad', 0, 2),
  ],
  atomic: [
    s('Ana', 'UPDATE … stock = stock - 1 WHERE stock >= 1', '1 row changed → order created', 'ok', 0, 1),
    s('Ben', 'UPDATE … stock = stock - 1 WHERE stock >= 1', '0 rows changed → “Sold out”', 'ok', 0, 1),
  ],
  optimistic: [
    s('Ana', 'SELECT stock, version …', 'stock = 1, version = 7', '', 1, 0),
    s('Ben', 'SELECT stock, version …', 'stock = 1, version = 7', '', 1, 0),
    s('Ana', 'UPDATE … version = 8 WHERE version = 7', '1 row changed → order created', 'ok', 0, 1),
    s('Ben', 'UPDATE … version = 8 WHERE version = 7', '0 rows changed → someone got there first, retry', 'warn', 0, 1),
    s('Ben', 'SELECT stock, version …', 'retry reads stock = 0 → “Sold out”', 'ok', 0, 1),
  ],
  pessimistic: [
    s('Ana', 'BEGIN; SELECT … FOR UPDATE', 'reads stock = 1 and locks the row', '', 1, 0),
    s('Ben', 'BEGIN; SELECT … FOR UPDATE', 'waits: the row is locked', 'warn', 1, 0),
    s('Ana', 'UPDATE … SET stock = 0; COMMIT', 'order created, lock released', 'ok', 0, 1),
    s('Ben', '(lock acquired)', 'now reads stock = 0 → “Sold out”', 'ok', 0, 1),
  ],
};

/* ───────────── 05 · Unit tests that really run ───────────── */
const guard = (qty) => { if (qty < 0) throw new Error('qty must be positive'); };
const round = (n) => Math.round(n * 100) / 100;
export const IMPLS = [
  { id: 'good', name: 'Correct code', line: 'if (qty >= 10) total *= 0.9;', fn: (q, u) => { guard(q); let t = q * u; if (q >= 10) t *= 0.9; return round(t); } },
  { id: 'edge', name: 'Off by one', line: 'if (qty > 10) total *= 0.9;', fn: (q, u) => { guard(q); let t = q * u; if (q > 10) t *= 0.9; return round(t); } },
  { id: 'rate', name: 'Wrong discount', line: 'if (qty >= 10) total *= 0.1;', fn: (q, u) => { guard(q); let t = q * u; if (q >= 10) t *= 0.1; return round(t); } },
  { id: 'guard', name: 'Missing validation', line: '// (qty < 0 check deleted)', fn: (q, u) => { let t = q * u; if (q >= 10) t *= 0.9; return round(t); } },
  { id: 'round', name: 'No rounding', line: 'return total;', fn: (q, u) => { guard(q); let t = q * u; if (q >= 10) t *= 0.9; return t; } },
];
export const UNIT_TESTS = [
  { id: 'typical', name: 'charges full price for a small order', args: [2, 10], want: 20 },
  { id: 'large', name: 'gives 10% off a large order', args: [20, 5], want: 90 },
  { id: 'boundary', name: 'gives 10% off at exactly 10 items', args: [10, 10], want: 90 },
  { id: 'cents', name: 'rounds to whole cents', args: [3, 0.1], want: 0.3 },
  { id: 'invalid', name: 'rejects a negative quantity', args: [-1, 10], want: 'throws' },
];
export function runTest(t, impl) {
  let got;
  try { got = impl.fn(...t.args); } catch { got = 'throws'; }
  return { ...t, got, pass: got === t.want };
}
export const catches = (impl, tests) => tests.some((t) => !runTest(t, impl).pass);

/* ───────────── 06 · Test doubles ───────────── */
export function doublesModel({ db, email, clock, broken }) {
  const ms = 2 + (db === 'real' ? 40 : 0) + (email === 'real' ? 600 : 0);
  const okRate = (db === 'real' ? 0.999 : 1) * (email === 'real' ? 0.98 : 1) * (clock === 'real' ? 0.99 : 1);
  const caught = broken && email === 'real';
  return { ms, flaky: 1 - okRate, sent: email === 'real' ? 1 : 0, caught, missed: broken && !caught };
}

/* ───────────── 07 · Test pyramid ───────────── */
export function pyramid({ unit, integ, e2e }) {
  const seconds = (unit * 0.005 + integ * 0.3 + e2e * 15) / 4;               // 4 parallel workers
  const falseAlarm = 1 - (0.9998 ** integ) * (0.995 ** e2e);                 // unit tests: deterministic
  const sat = (n, k) => 1 - Math.exp(-n / k);
  const logic = 1 - (1 - 0.95 * sat(unit, 120)) * (1 - 0.35 * sat(integ, 60)) * (1 - 0.25 * sat(e2e, 60));
  const wiring = 1 - (1 - 0.92 * sat(integ, 20)) * (1 - 0.7 * sat(e2e, 15));
  const journey = 0.93 * sat(e2e, 4);
  return { seconds, falseAlarm, logic, wiring, journey };
}

/* ───────────── 08 · Component test selectors ───────────── */
/* f = the test finds the element AND the behaviour assertion holds → test passes */
export const UI_CHANGES = [
  { id: 'none', name: 'No change', bug: false, css: true, testid: true, role: true, html: '<button class="btn-primary" data-testid="signup">Sign up</button>' },
  { id: 'class', name: 'Rename the CSS class', bug: false, css: false, testid: true, role: true, html: '<button class="button blue" data-testid="signup">Sign up</button>' },
  { id: 'copy', name: 'Change the wording', bug: false, css: true, testid: true, role: false, html: '<button class="btn-primary" data-testid="signup">Create account</button>' },
  { id: 'handler', name: 'Break the click handler', bug: true, css: false, testid: false, role: false, html: '<button class="btn-primary" data-testid="signup">Sign up</button>  <!-- onClick lost -->' },
  { id: 'div', name: 'Swap <button> for a <div>', bug: true, css: true, testid: true, role: false, html: '<div class="btn-primary" data-testid="signup" onclick="…">Sign up</div>' },
  { id: 'label', name: 'Icon only, no label', bug: true, css: true, testid: true, role: false, html: '<button class="btn-primary" data-testid="signup"><svg …/></button>' },
];
export function uiVerdict(change, selector) {
  const pass = change[selector];
  if (pass) return change.bug ? 'missed' : 'right';
  return change.bug ? 'caught' : 'alarm';
}

/* ───────────── 09 · Coverage ───────────── */
export const REFUND_SRC = [
  'function canRefund({ paid, daysOld }) {',
  '  let ok = false;',
  '  if (paid) ok = true;',
  '  if (daysOld > 30) ok = false;',
  '  return ok;',
  '}',
];
export const REFUND_TESTS = [
  { id: 'a', name: 'paid, 5 days old', args: { paid: true, daysOld: 5 }, want: true },
  { id: 'b', name: 'not paid, 5 days old', args: { paid: false, daysOld: 5 }, want: false },
  { id: 'c', name: 'paid, 60 days old', args: { paid: true, daysOld: 60 }, want: false },
];
export function coverage(tests, asserts, bug) {
  const br = new Set();
  let failed = 0;
  tests.forEach((t) => {
    let ok = false;
    if (t.args.paid) { ok = true; br.add('paid'); } else br.add('!paid');
    if (t.args.daysOld > 30) { ok = bug; br.add('old'); } else br.add('!old');   // bug: line 4 sets ok = true
    if (asserts && ok !== t.want) failed += 1;
  });
  return { line: tests.length ? 100 : 0, branch: (br.size / 4) * 100, br, failed };
}

/* ───────────── 10 · Docker layers ───────────── */
export function dockerBuild({ order, change, multi, slim }) {
  const base = { cmd: slim ? 'FROM node:24-slim' : 'FROM node:24', s: 0, touches: [] };
  const steps = order === 'deps'
    ? [{ cmd: 'COPY package*.json ./', s: 0.5, touches: ['deps'] }, { cmd: 'RUN npm ci', s: 60, touches: [] }, { cmd: 'COPY . .', s: 1, touches: ['src', 'deps'] }, { cmd: 'RUN npm run build', s: 20, touches: [] }]
    : [{ cmd: 'COPY . .', s: 1, touches: ['src', 'deps'] }, { cmd: 'RUN npm ci', s: 60, touches: [] }, { cmd: 'RUN npm run build', s: 20, touches: [] }];
  let dirty = change === 'first';
  const layers = [base, ...steps].map((l) => {
    if (l.touches.includes(change)) dirty = true;
    return { ...l, cached: !dirty };
  });
  const seconds = layers.reduce((a, l) => a + (l.cached ? 0 : l.s), 0);
  const mb = (slim ? 230 : 1100) + (multi ? 90 + 5 : 420 + 25);                // runtime deps + dist  vs  everything
  return { layers, seconds, mb };
}

/* ───────────── 11 · CI/CD pipeline ───────────── */
export const STAGES = [
  { id: 'lint', icon: '🧹', name: 'Lint + types', min: 1, catches: ['type'] },
  { id: 'unit', icon: '🧪', name: 'Tests', min: 3, catches: ['type', 'logic'] },
  { id: 'build', icon: '📦', name: 'Build image', min: 2, fixed: true, catches: [] },
  { id: 'staging', icon: '🎭', name: 'Staging + smoke test', min: 4, catches: ['type', 'config'] },
  { id: 'prod', icon: '🚀', name: 'Deploy to production', min: 2, fixed: true, catches: [] },
  { id: 'watch', icon: '📈', name: 'Health check + auto-rollback', min: 5, catches: ['type', 'config', 'prod'] },
];
export const COMMITS = [
  { id: 'good', name: 'A good commit' },
  { id: 'type', name: 'Typo: calls a function that does not exist' },
  { id: 'logic', name: 'Wrong discount calculation' },
  { id: 'config', name: 'New env variable nobody configured' },
  { id: 'prod', name: 'Query too slow for production data' },
];
export function pipeline(commit, on) {
  const run = STAGES.filter((x) => x.fixed || on[x.id]);
  const path = [];
  let caughtBy = null;
  for (const st of run) {
    const stop = commit !== 'good' && st.catches.includes(commit);
    path.push({ ...st, stop });
    if (stop) { caughtBy = st.id; break; }
  }
  const reachedProd = path.some((p) => p.id === 'prod');
  const outcome = commit === 'good' ? 'shipped' : !caughtBy ? 'users' : caughtBy === 'watch' ? 'rolled' : 'blocked';
  return { path, caughtBy, reachedProd, outcome, minutes: path.reduce((a, p) => a + p.min, 0) };
}

/* ───────────── 12 · Config & secrets ───────────── */
export const CONFIG_VARS = [
  { id: 'db', name: 'DATABASE_URL', secret: true, what: 'contains the database password' },
  { id: 'pay', name: 'PAYMENT_SECRET_KEY', secret: true, what: 'can charge and refund customers' },
  { id: 'api', name: 'API_BASE_URL', secret: false, what: 'the browser needs it to call your API' },
];
export function configVerdict(v, place) {
  if (place === 'code') return v.secret
    ? { tone: 'bad', text: 'Leaked. Anyone who can read the repository, now or in its history, has it. Rotate it.' }
    : { tone: 'warn', text: 'Not dangerous, but you need a new build for every environment.' };
  if (place === 'public') return v.secret
    ? { tone: 'bad', text: 'Leaked. Bundled into JavaScript that every visitor downloads.' }
    : { tone: 'ok', text: 'Right place: public by design, and set per environment at build time.' };
  return v.secret
    ? { tone: 'ok', text: 'Right place: only the server process can read it.' }
    : { tone: 'warn', text: 'The browser cannot see server variables, so front-end calls go to “undefined”.' };
}

/* ───────────── 13 · Zero-downtime schema change ───────────── */
/* app versions: which columns must exist for the code to work */
export const APP = {
  v1: { needs: ['name'], does: 'reads + writes name' },
  v2: { needs: ['name', 'full_name'], does: 'writes both, reads name' },
  v3: { needs: ['name', 'full_name'], does: 'writes both, reads full_name' },
  v4: { needs: ['full_name'], does: 'reads + writes full_name' },
};
const four = (a, b = a) => [a, a, b, b];
export const SCHEMA_PLANS = {
  direct: [
    { t: 'Before the release', cols: ['name'], pods: four('v1'), prev: null },
    { t: 'Migration runs: RENAME name → full_name', cols: ['full_name'], pods: four('v1'), prev: null },
    { t: 'Rolling deploy, half way', cols: ['full_name'], pods: four('v4', 'v1'), prev: 'v1' },
    { t: 'Deploy finished', cols: ['full_name'], pods: four('v4'), prev: 'v1' },
  ],
  expand: [
    { t: 'Before the release', cols: ['name'], pods: four('v1'), prev: null },
    { t: 'Expand: add a nullable full_name', cols: ['name', 'full_name'], pods: four('v1'), prev: null },
    { t: 'Deploy v2: write to both columns (half way)', cols: ['name', 'full_name'], pods: four('v2', 'v1'), prev: 'v1' },
    { t: 'Backfill old rows in small batches', cols: ['name', 'full_name'], pods: four('v2'), prev: 'v1' },
    { t: 'Deploy v3: read the new column (half way)', cols: ['name', 'full_name'], pods: four('v3', 'v2'), prev: 'v2' },
    { t: 'Deploy v4: stop using the old column (half way)', cols: ['name', 'full_name'], pods: four('v4', 'v3'), prev: 'v3' },
    { t: 'Contract: drop name, once v4 has proved itself', cols: ['full_name'], pods: four('v4'), prev: null, final: true },
  ],
};
export const works = (v, cols) => APP[v].needs.every((c) => cols.includes(c));
export function schemaState(step) {
  const failing = step.pods.filter((p) => !works(p, step.cols)).length;
  return { failing, errorRate: failing / step.pods.length, rollback: step.prev ? works(step.prev, step.cols) : null };
}

/* ───────────── 14 · Where to deploy ───────────── */
export const HOSTS = [
  { id: 'static', icon: '🌍', name: 'Static host / CDN', eg: 'Netlify, Cloudflare Pages, S3 + CloudFront', ops: 1 },
  { id: 'functions', icon: '⚡', name: 'Serverless functions', eg: 'AWS Lambda, Vercel Functions', ops: 1 },
  { id: 'paas', icon: '🚂', name: 'Managed platform (PaaS)', eg: 'Render, Railway, Fly.io', ops: 2 },
  { id: 'containers', icon: '🐳', name: 'Managed containers', eg: 'Cloud Run, ECS Fargate', ops: 3 },
  { id: 'vm', icon: '🖥️', name: 'Your own server (VM)', eg: 'EC2, Hetzner, DigitalOcean', ops: 5 },
];
export const NEEDS = [
  { id: 'server', name: 'Needs server code (API, database access)' },
  { id: 'live', name: 'Long-lived connections (WebSockets)' },
  { id: 'long', name: 'Jobs that run longer than 15 minutes' },
  { id: 'spiky', name: 'Quiet most of the day, sudden spikes' },
  { id: 'custom', name: 'Custom system packages (ffmpeg, Chromium…)' },
  { id: 'os', name: 'Full control of the operating system' },
];
const FIT = {
  static: { server: [-99, 'cannot run server code'], live: [-99, 'cannot hold connections'], long: [-99, 'cannot run jobs'], spiky: [4, 'a CDN absorbs spikes'], custom: [-99, 'cannot run your binaries'], os: [-99, 'no OS access'] },
  functions: { server: [2, 'runs an API per request'], live: [-4, 'poor fit for long-lived connections'], long: [-99, 'time limits stop long jobs'], spiky: [3, 'scales from zero, pay per use'], custom: [-1, 'package size limits'], os: [-99, 'no OS access'] },
  paas: { server: [4, 'push code, get a running API'], live: [2, 'long-running process'], long: [2, 'background workers'], spiky: [-1, 'you pay for idle time'], custom: [0, 'possible with a Dockerfile'], os: [-99, 'no OS access'] },
  containers: { server: [2, 'runs any image'], live: [2, 'long-running process'], long: [2, 'long tasks supported'], spiky: [1, 'autoscales, some to zero'], custom: [3, 'your image, your packages'], os: [-99, 'no host access'] },
  vm: { server: [1, 'anything runs'], live: [2, 'no platform limits'], long: [2, 'no platform limits'], spiky: [-2, 'you size it for the peak'], custom: [2, 'install anything'], os: [4, 'you have root'] },
};
export function rankHosts(needs) {
  return HOSTS.map((h) => {
    const facts = needs.map((n) => ({ n, score: FIT[h.id][n][0], why: FIT[h.id][n][1] }));
    const blocked = facts.some((f) => f.score <= -99);
    const score = 6 - h.ops + facts.reduce((a, f) => a + f.score, 0);
    return { ...h, facts, blocked, score };
  }).sort((a, b) => a.blocked - b.blocked || b.score - a.score);
}
