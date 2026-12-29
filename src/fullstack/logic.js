/* Pure logic behind the demos, checked in src/__tests__/fullstack.test.js. */

/* ───────────── 1 · ORM query builder ───────────── */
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

/* ───────────── 2 · Unit tests that really run ───────────── */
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

/* ───────────── 3 · Component test selectors ───────────── */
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

/* ───────────── 4 · Coverage ───────────── */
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

/* ───────────── 5 · Where to deploy ───────────── */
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
  containers: { server: [2, 'runs any image'], live: [2, 'long-running process'], long: [2, 'long tasks supported'], spiky: [1, 'autoscales, some to zero'], custom: [4, 'your image, your packages'], os: [-99, 'no host access'] },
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
