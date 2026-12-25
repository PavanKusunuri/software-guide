import { useMemo, useRef, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Legend, LineChart, useTick, rng, clamp } from '../../playbook/ui.jsx';
import { useAuto, PlayBtn, Say, prefersReduced } from './kit.jsx';

/* =============== 4 · dependency upgrade =============== */
const BUGS = {
  type: { l: 'Prop removed', gate: 'types' }, logic: { l: 'Default changed', gate: 'tests' },
  css: { l: 'Styling shifted', gate: 'visual' }, safari: { l: 'Crashes in Safari only', gate: 'canary' },
};
const GATES = [['types', '🧾', 'Type check'], ['tests', '🧪', 'Unit + integration'], ['visual', '🖼️', 'Visual diff'], ['canary', '🐤', 'Canary 1%']];
export function DependencyDemo() {
  const [rel, setRel] = useState('2.4.0');
  const [range, setRange] = useState('^');
  const [lock, setLock] = useState(false);
  const [bug, setBug] = useState('logic');
  const [g, setG] = useState({ types: true, tests: false, visual: false, canary: false });
  const [at, setAt] = useState(() => (prefersReduced() ? -1 : 0)); // -1 idle, 0 = install, then one step per enabled gate, then production
  const inRange = range === '' ? false : range === '^' ? rel !== '3.0.0' : rel === '2.3.2';
  const silent = !lock && inRange;
  const enabled = GATES.filter(([k]) => g[k]);
  const caughtAt = enabled.findIndex(([k]) => k === BUGS[bug].gate);
  const stop = caughtAt >= 0 ? caughtAt + 1 : enabled.length + 1;
  const running = at >= 0 && at < stop;
  useTick(() => setAt((a) => a + 1), 800, running);
  const reset = (fn) => (v) => { fn(v); setAt(-1); };
  const done = at >= 0 && at >= stop;
  const caught = done && caughtAt >= 0; const via = caught ? enabled[caughtAt] : null;
  const users = !done ? '—' : !caught ? '100%' : via[0] === 'canary' ? '1%' : '0%';
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Your app uses <b>chart-kit {range}2.3.1</b>. The maintainers just published <b>{rel}</b>, and it contains a surprise.</p>
        <div className="fq-gates">
          <div className={`fq-gate ${at >= 0 ? 'pass' : ''}`}><span>📦</span><b>npm install</b><small>{silent ? `picks ${rel} by itself` : lock ? 'npm ci: lockfile says 2.3.1' : `${rel} is out of range`}</small></div>
          {enabled.map(([k, ic, n], i) => <div key={k} className={`fq-gate ${at > i + 1 || (at === i + 1 && done && !caught) ? 'pass' : ''} ${at === i + 1 && caught && caughtAt === i ? 'stop' : at === i + 1 ? 'now' : ''}`}><span>{ic}</span><b>{n}</b><small>{at === i + 1 && caught && caughtAt === i ? 'caught it!' : at > i + 1 ? 'passed' : 'waiting'}</small></div>)}
          <div className={`fq-gate ${done && !caught ? 'stop' : ''}`}><span>🌍</span><b>All users</b><small>{done ? (caught ? 'never reached' : 'broken') : 'production'}</small></div>
        </div>
        <div className="fq-checks"><small>Checks between an install and your users</small>{GATES.map(([k, , n]) => <Check key={k} label={n} checked={g[k]} onChange={reset((v) => setG((x) => ({ ...x, [k]: v })))} />)}</div>
        <Btn tone="primary" onClick={() => setAt(0)} disabled={running}>{running ? 'Pipeline running…' : silent ? '▶ Run a normal deploy' : `▶ Open an upgrade PR for ${rel}`}</Btn>
        {done && <Say tone={caught ? '' : 'bad'}>{caught ? <><b>{via[2]} caught “{BUGS[bug].l.toLowerCase()}”.</b> {via[0] === 'canary' ? 'A few users saw it, then the canary rolled back.' : 'No user ever saw it.'}</> : <><b>It reached everyone.</b> None of the enabled checks can see this kind of break.</>} {silent && 'And nobody chose this upgrade: without a lockfile, an unrelated deploy pulled it in.'}</Say>}
      </>}
      controls={<>
        <Seg label="New release" value={rel} onChange={reset(setRel)} options={[{ v: '2.3.2', l: '2.3.2 patch' }, { v: '2.4.0', l: '2.4.0 minor' }, { v: '3.0.0', l: '3.0.0 major' }]} />
        <Seg label="Range in package.json" value={range} onChange={reset(setRange)} options={[{ v: '^', l: '^2.3.1' }, { v: '~', l: '~2.3.1' }, { v: '', l: '2.3.1' }]} />
        <Seg label="What breaks" value={bug} onChange={reset(setBug)} options={Object.entries(BUGS).map(([v, o]) => ({ v, l: o.l }))} />
        <Check label="Lockfile + npm ci" checked={lock} onChange={reset(setLock)} hint="Everyone installs identical versions." />
      </>}
      stats={<>
        <Stat label="Upgrade happened" value={silent ? 'By accident' : 'On purpose'} tone={silent ? 'bad' : 'ok'} />
        <Stat label="Users who saw the bug" value={users} tone={users === '0%' ? 'ok' : users === '1%' ? 'warn' : users === '—' ? '' : 'bad'} />
        <Stat label="Checks turned on" value={`${enabled.length} / 4`} />
      </>}
      note="Semantic versioning is a promise made by people, not a guarantee. A lockfile decides when you upgrade; your checks decide whether you find out before your users do."
    />
  );
}

/* =============== 6 · legacy migration =============== */
const ROUTES = ['/help', '/about', '/blog', '/profile', '/settings', '/search', '/product', '/reviews', '/wishlist', '/cart', '/orders', '/checkout'];
export function MigrationDemo() {
  const [mode, setMode] = useState('strangler');
  const [auto, setAuto] = useAuto();
  const [wk, setWk] = useState(0);
  const [bug, setBug] = useState(null);
  useTick(() => { setWk((w) => (w >= 32 ? 0 : w + 1)); setBug((b) => (b && b.left > 1 ? { ...b, left: b.left - 1 } : null)); }, 700, auto);
  const done = mode === 'strangler' ? clamp(Math.floor((wk - 2) / 2), 0, 12) : wk >= 30 ? 12 : 0;
  const isNew = (i) => i < done && !(bug && (bug.all || bug.i === i));
  const newCount = ROUTES.filter((_, i) => isNew(i)).length;
  const val = (m) => Array.from({ length: wk + 1 }, (_, w) => (m === 'strangler' ? clamp((w - 2) / 24, 0, 1) : w >= 30 ? 1 : 0) * 100);
  const breakIt = () => setBug(mode === 'strangler' ? { i: done - 1, left: 3 } : { all: true, left: 4 });
  return (
    <Demo
      stage={<>
        <div className={`fq-route ${auto ? 'run' : ''}`}><span>👥 Users</span><u><i /><i /><i /></u><span className="r">🚦 Router / proxy</span><u><i /><i /><i /></u><span>{Math.round((newCount / 12) * 100)}% new · {100 - Math.round((newCount / 12) * 100)}% legacy</span></div>
        <div className="fq-tiles">{ROUTES.map((r, i) => {
          const back = bug && i < done && (bug.all || bug.i === i);
          const wip = !isNew(i) && !back && (mode === 'bigbang' ? wk > 0 && wk < 30 : i === done && wk >= 2);
          return <div key={r} className={back ? 'back' : isNew(i) ? 'new' : wip ? 'wip' : ''}><b>{r}</b><small>{back ? '⏪ rolled back' : isNew(i) ? '✨ new app' : wip ? '🔨 rebuilding' : '🦖 legacy'}</small></div>;
        })}</div>
        <LineChart series={[{ label: 'you', data: val(mode), color: mode === 'strangler' ? '#3ddc84' : '#ff7a59', area: true }]} xMax={33} yMax={110} yFmt={(v) => `${Math.round(v)}%`} xLabel="value delivered to users, by week" h={120} />
        <div className="pb-row"><PlayBtn on={auto} set={setAuto} label="weeks" /><Btn small onClick={() => { setWk(0); setBug(null); }}>↻ Restart</Btn><Btn small tone="danger" disabled={!done || !!bug} onClick={breakIt}>🐞 New code has a bug</Btn></div>
        {bug && <Say tone={bug.all ? 'bad' : 'warn'}>{bug.all ? <><b>Everything goes back.</b> All 12 routes shipped together, so all 12 roll back together.</> : <><b>One route goes back.</b> The router sends {ROUTES[bug.i]} to the legacy app again; the other {done - 1} stay on the new one.</>}</Say>}
      </>}
      controls={<Seg label="Strategy" value={mode} onChange={(v) => { setMode(v); setWk(0); setBug(null); }} options={[{ v: 'strangler', l: 'Route by route (strangler fig)' }, { v: 'bigbang', l: 'Big-bang rewrite' }]} />}
      stats={<>
        <Stat label="Week" value={wk} />
        <Stat label="Routes on the new app" value={`${newCount} / 12`} tone={newCount ? 'ok' : 'warn'} />
        <Stat label="If a release goes wrong" value={mode === 'strangler' ? '1 route' : '12 routes'} tone={mode === 'strangler' ? 'ok' : 'bad'} sub="blast radius" />
        <Stat label="First real feedback" value={mode === 'strangler' ? 'Week 4' : 'Week 30'} tone={mode === 'strangler' ? 'ok' : 'bad'} />
      </>}
      note="The order matters: start with a low-risk page to prove the pipeline, then move the pages that change most often, and leave the scariest one (checkout) until the team has practice."
    />
  );
}

/* =============== 7 · sensitive data =============== */
const STORES = { ls: 'localStorage', mem: 'JS memory', cookie: 'HttpOnly cookie', bff: 'BFF session' };
const ATTACKS = [
  { id: 'xss', ic: '💉', n: 'XSS: injected script', f: (s, d) => (d.csp ? ['safe', 'Strict CSP: a script without the nonce never runs.'] : s === 'ls' ? ['hit', 'One line reads the token and sends it away. It works from anywhere, until it expires.'] : s === 'mem' ? ['part', 'No simple read, but the script can patch fetch() and catch the token.'] : ['part', 'Cannot read the credential, but can send requests as the user while the tab is open.']) },
  { id: 'dep', ic: '📦', n: 'Poisoned npm package', f: (s, d) => (s === 'ls' || s === 'mem' ? (d.csp ? ['part', 'It ships inside your bundle, so it runs. connect-src blocks the obvious ways to send the token out.'] : ['hit', 'It runs as your own code and sends the token out.']) : ['part', 'Runs as your code, but has no token to steal. It can still act inside the open tab.']) },
  { id: 'csrf', ic: '🎣', n: 'CSRF: request from evil.com', f: (s, d) => (s === 'ls' || s === 'mem' ? ['safe', 'The browser never attaches this token by itself.'] : d.same ? ['safe', 'SameSite keeps the cookie at home, and the CSRF token check fails.'] : ['hit', 'The browser attaches the cookie automatically and the transfer goes through.']) },
  { id: 'disk', ic: '💻', n: 'Shared or stolen laptop', f: (s, d) => (s === 'ls' ? ['hit', 'The token sits on disk in plain text after the tab is closed.'] : s === 'mem' ? ['safe', 'Gone when the tab closes.'] : d.short ? ['safe', 'Short idle timeout: the session has already ended on the server.'] : ['part', 'The session still works until it expires.']) },
];
const WORD = { hit: '💥 STOLEN', part: '⚠️ LIMITED', safe: '🛡️ BLOCKED' };
export function ClientSecurityDemo() {
  const [store, setStore] = useState('ls');
  const [d, setD] = useState({ csp: false, same: false, short: false });
  const [auto, setAuto] = useAuto();
  const [i, setI] = useState(0);
  useTick(() => setI((x) => (x + 1) % 4), 2600, auto);
  const res = ATTACKS.map((a) => a.f(store, d));
  const cur = res[i]; const set = (k) => (v) => setD((x) => ({ ...x, [k]: v }));
  return (
    <Demo
      stage={<>
        <div className={`fq-attack ${cur[0]}`} key={`${i}${store}${d.csp}${d.same}${d.short}`}>
          <div className="who"><span>{ATTACKS[i].ic}</span><small>{ATTACKS[i].n}</small></div>
          <div className="fq-track"><i>{ATTACKS[i].ic}</i><b>🛡️</b></div>
          <div className="who vault"><span>{store === 'ls' ? '🗒️' : store === 'mem' ? '🧠' : store === 'cookie' ? '🍪' : '🏦'}</span><small>{STORES[store]}</small></div>
        </div>
        <ul className="fq-out">{ATTACKS.map((a, k) => (
          <li key={a.id} className={`${res[k][0]} ${k === i ? 'cur' : ''}`}><button type="button" onClick={() => { setAuto(false); setI(k); }}><em>{WORD[res[k][0]]}</em><span><b>{a.n}</b><small>{res[k][1]}</small></span></button></li>
        ))}</ul>
        <PlayBtn on={auto} set={setAuto} label="attacks" />
      </>}
      controls={<>
        <Seg label="Where is the login credential?" value={store} onChange={setStore} options={Object.entries(STORES).map(([v, l]) => ({ v, l }))} />
        <Check label="Strict CSP (nonce, connect-src)" checked={d.csp} onChange={set('csp')} hint="Only approved scripts and destinations." />
        <Check label="SameSite cookie + CSRF token" checked={d.same} onChange={set('same')} />
        <Check label="Short sessions, server logout" checked={d.short} onChange={set('short')} />
      </>}
      stats={<>
        <Stat label="Stolen" value={res.filter((r) => r[0] === 'hit').length} tone={res.some((r) => r[0] === 'hit') ? 'bad' : 'ok'} />
        <Stat label="Limited damage" value={res.filter((r) => r[0] === 'part').length} tone={res.some((r) => r[0] === 'part') ? 'warn' : 'ok'} />
        <Stat label="Blocked" value={res.filter((r) => r[0] === 'safe').length} tone="ok" />
      </>}
      note="No storage option wins alone. The strongest common setup is a server-side session (BFF) behind an HttpOnly, Secure, SameSite cookie, plus a strict CSP. A poisoned package is never fully blocked, so also control your dependencies."
    />
  );
}

/* =============== 8 · cross-browser glitches =============== */
const DIMS = {
  browser: { l: 'Browser', o: [['Chrome', 0.5], ['Safari iOS', 0.25], ['Firefox', 0.1], ['Samsung', 0.15]] },
  net: { l: 'Network', o: [['Wi-Fi', 0.55], ['4G/5G', 0.35], ['Slow 3G', 0.1]] },
  page: { l: 'Page state', o: [['Untouched', 0.8], ['Auto-translated', 0.12], ['Ad blocker', 0.08]] },
  rel: { l: 'Release', o: [['v41', 0.4], ['v42', 0.6]] },
};
const CASES = {
  a: { l: '“Pay button is cut off”', dim: 'browser', v: 'Safari iOS', cause: '100vh is taller than the visible area while the mobile browser toolbar is showing.', fix: 'Use 100dvh (or svh) with a 100vh fallback, and respect env(safe-area-inset-bottom).' },
  b: { l: '“Wrong results sometimes”', dim: 'net', v: 'Slow 3G', cause: 'A race condition: an older search response arrives last and overwrites the newer one.', fix: 'Abort the previous request with AbortController and ignore stale responses.' },
  c: { l: '“Page randomly goes blank”', dim: 'page', v: 'Auto-translated', cause: 'The translator replaced text nodes that React still expects to own, so React throws on the next update.', fix: 'Wrap changing text in its own element, add an error boundary, and mark sensitive areas translate="no".' },
};
const makeReports = (c, seed) => {
  const r = rng(seed); const cs = CASES[c];
  const draw = (opts) => { let x = r(); for (const [n, p] of opts) { x -= p; if (x <= 0) return n; } return opts[0][0]; };
  return Array.from({ length: 120 }, (_, i) => { const o = { i }; Object.entries(DIMS).forEach(([k, d]) => { o[k] = draw(d.o); }); if (r() < 0.86) o[cs.dim] = cs.v; return o; });
};
export function BrowserGlitchDemo() {
  const [c, setC] = useState('a');
  const [dim, setDim] = useState('rel');
  const [auto, setAuto] = useAuto();
  const reps = useMemo(() => makeReports(c, c.charCodeAt(0) * 7), [c]);
  const keys = Object.keys(DIMS);
  useTick(() => setDim((x) => keys[(keys.indexOf(x) + 1) % keys.length]), 3200, auto);
  const cs = CASES[c]; const opts = DIMS[dim].o; const W = 600; const col = W / opts.length;
  const count = {}; const pos = reps.map((r) => { const g = opts.findIndex(([n]) => n === r[dim]); const k = count[g] = (count[g] || 0) + 1; const per = 11; const i = k - 1; return { x: g * col + col / 2 + ((i % per) - (per - 1) / 2) * 11, y: 176 - Math.floor(i / per) * 13 }; });
  const lift = opts.map(([, p], g) => ((count[g] || 0) / 120) / p); const found = dim === cs.dim;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">120 bug reports. Each dot is one report. <b>Group them until one column is far bigger than it should be.</b></p>
        <svg className="pb-svg" viewBox={`0 0 ${W} 232`} role="img" aria-label={`Reports grouped by ${DIMS[dim].l}`}>
          {reps.map((r, k) => <circle key={r.i} r="4.4" className="fq-dot" style={{ transform: `translate(${pos[k].x}px, ${pos[k].y}px)` }} fill={lift[opts.findIndex(([n]) => n === r[dim])] >= 2 ? '#ff5a6a' : '#4cc9f0'} />)}
          {opts.map(([n, p], g) => <g key={n} transform={`translate(${g * col + col / 2},0)`}><text y="200" textAnchor="middle" className="fq-nt">{n}</text><text y="218" textAnchor="middle" className="tick" style={lift[g] >= 2 ? { fill: '#ff8a93', fontWeight: 700 } : undefined}>{Math.round(((count[g] || 0) / 120) * 100)}% of bugs · {Math.round(p * 100)}% of users</text></g>)}
        </svg>
        <div className="pb-chips">{keys.map((k) => <button key={k} type="button" className={dim === k ? 'on' : ''} onClick={() => { setAuto(false); setDim(k); }}>Group by {DIMS[k].l.toLowerCase()}</button>)}</div>
        {found ? <Say><b>Found the cluster: {cs.v}.</b> {cs.cause}<br /><b>Fix:</b> {cs.fix}</Say> : <Say tone="warn">Bugs are spread about the same way as your users, so {DIMS[dim].l.toLowerCase()} does not explain it. Try another grouping.</Say>}
      </>}
      controls={<>
        <Seg label="What users say" value={c} onChange={(v) => { setC(v); setDim('rel'); }} options={Object.entries(CASES).map(([v, o]) => ({ v, l: o.l }))} />
        <PlayBtn on={auto} set={setAuto} label="grouping" />
      </>}
      stats={<>
        <Stat label="Strongest signal here" value={`${Math.max(...lift).toFixed(1)}×`} tone={found ? 'bad' : ''} sub="share of bugs ÷ share of users" />
        <Stat label="Can you reproduce it?" value={found ? 'Yes' : 'Not yet'} tone={found ? 'ok' : 'warn'} sub={found ? `test on: ${cs.v}` : 'conditions unknown'} />
      </>}
      note="Always compare with your normal traffic. “60% of the bugs are in Chrome” means nothing if 60% of your users are in Chrome."
    />
  );
}

/* =============== 13 · A/B testing =============== */
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) % 10000 / 100; };
const N = 120;
const blank = () => ({ visit: 0, cur: Array(N).fill('-'), a: Array(N).fill(false), b: Array(N).fill(false), hurt: 0, killed: false });
export function AbTestDemo() {
  const [roll, setRoll] = useState(20);
  const [mode, setMode] = useState('hash');
  const [broken, setBroken] = useState(false);
  const [guard, setGuard] = useState(true);
  const [auto, setAuto] = useAuto();
  const [s, setS] = useState(blank);
  const P = useRef({}); P.current = { roll, mode, broken, guard };
  const visit = () => setS((o) => {
    const p = P.current; const a = o.a.slice(); const b = o.b.slice();
    const cur = o.cur.map((_, i) => {
      const inn = !o.killed && (p.mode === 'hash' ? hash(`enrol:${i}`) : Math.random() * 100) < p.roll;
      if (!inn) return '-';
      const v = (p.mode === 'hash' ? hash(`checkout-v2:${i}`) : Math.random() * 100) < 50 ? 'A' : 'B';
      if (v === 'A') a[i] = true; else b[i] = true;
      return v;
    });
    const nb = cur.filter((x) => x === 'B').length;
    const hurt = o.hurt + (p.broken ? nb : 0);
    return { visit: o.visit + 1, cur, a, b, hurt, killed: o.killed || (p.broken && p.guard && hurt >= 12) };
  });
  useTick(visit, 1100, auto);
  const both = s.a.filter((x, i) => x && s.b[i]).length;
  const na = s.cur.filter((x) => x === 'A').length; const nb = s.cur.filter((x) => x === 'B').length;
  const reset = (fn) => (v) => { fn(v); setS(blank()); };
  return (
    <Demo
      stage={<>
        <div className="fq-users">{s.cur.map((v, i) => <i key={i} className={`${v === 'A' ? 'a' : v === 'B' ? (broken ? 'x' : 'b') : ''} ${s.a[i] && s.b[i] ? 'both' : ''}`} title={`user ${i}`}>{v === '-' ? '' : v}</i>)}</div>
        <Legend items={[{ label: 'not in the test (nothing changes)', color: '#3a4058' }, { label: 'A: control', color: '#4cc9f0' }, { label: 'B: new version', color: '#b57bff' }, { label: 'yellow ring: has seen both', color: '#f5c542' }]} />
        <div className="pb-row"><PlayBtn on={auto} set={setAuto} label="visits" /><Btn small onClick={visit}>Next visit</Btn><Btn small onClick={() => setS(blank())}>↻ Reset</Btn></div>
        {s.killed ? <Say tone="warn"><b>🔌 Kill switch fired on visit {s.visit}.</b> The error guardrail tripped and everyone is back on the current version, with no deploy.</Say>
          : both > 0 && mode === 'random' ? <Say tone="bad"><b>{both} users have seen both versions.</b> Buttons move between visits, and the results mean nothing because no one is truly “in B”.</Say>
            : <Say>Visit {s.visit}: every enrolled user keeps the same version{mode === 'hash' ? ' because the hash of their id never changes' : ''}. Raise the rollout and watch: nobody already enrolled switches.</Say>}
      </>}
      controls={<>
        <Slider label="Users in the experiment" value={roll} min={0} max={100} step={5} onChange={setRoll} fmt={(v) => `${v}%`} hint="Start small. Everyone else sees today’s product." />
        <Seg label="How is a version chosen?" value={mode} onChange={reset(setMode)} options={[{ v: 'hash', l: 'hash(user id)' }, { v: 'random', l: 'random each visit' }]} />
        <Check label="Version B has a bug" checked={broken} onChange={reset(setBroken)} />
        <Check label="Guardrail + kill switch" checked={guard} onChange={reset(setGuard)} hint="Stops B when errors rise." />
      </>}
      stats={<>
        <Stat label="A / B right now" value={`${na} / ${nb}`} />
        <Stat label="Saw both versions" value={both} tone={both ? 'bad' : 'ok'} />
        <Stat label="Bad experiences" value={s.hurt} tone={s.hurt > 12 ? 'bad' : s.hurt ? 'warn' : 'ok'} sub={broken ? (guard ? 'capped by the guardrail' : 'still growing…') : ''} />
        <Stat label="Untouched users" value={`${Math.round(((N - na - nb) / N) * 100)}%`} tone="ok" />
      </>}
      note="Two separate hashes are used: one decides who is enrolled, another decides A or B. That is why raising the rollout adds people without moving anyone."
    />
  );
}
