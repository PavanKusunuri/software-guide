import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const fmt = (s) => `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, '0')}s`;

/* =============================================================== pipeline simulator */
const PRESETS = {
  basic: {
    title: 'A typical CI pipeline', cd: false,
    jobs: [
      { id: 'checkout', name: 'Checkout code', icon: '📥', dur: 4, after: [], tip: 'Clone the commit onto a fresh, empty runner machine.' },
      { id: 'install', name: 'Install dependencies', icon: '📦', dur: 45, cacheDur: 6, after: ['checkout'], tip: 'npm ci / pip install. Slow, but identical every run, so it is perfect to cache.' },
      { id: 'lint', name: 'Lint & format', icon: '🧹', dur: 20, after: ['install'], breakable: 'style errors', tip: 'Static checks: catches style problems and obvious bugs in seconds.' },
      { id: 'test', name: 'Unit & integration tests', icon: '🧪', dur: 70, after: ['install'], breakable: 'a failing test', tip: 'Runs the test suite. The main safety net.' },
      { id: 'scan', name: 'Security scan', icon: '🛡️', dur: 35, after: ['install'], breakable: 'a vulnerable dependency', tip: 'Dependency + secret scanning (SAST/SCA).' },
      { id: 'build', name: 'Build & package', icon: '🏗️', dur: 50, after: ['lint', 'test', 'scan'], tip: 'Compile, bundle, build the Docker image. Only runs if every check passed.' },
      { id: 'deploy', name: 'Deploy to staging', icon: '🚀', dur: 25, after: ['build'], tip: 'Ship the one verified artifact to a real environment.' },
    ],
  },
  e2e: {
    title: 'Commit → production, end to end', cd: true,
    jobs: [
      { id: 'checkout', name: 'Checkout', icon: '📥', dur: 4, after: [], tip: 'Fresh runner, exact commit.' },
      { id: 'install', name: 'Install deps', icon: '📦', dur: 45, cacheDur: 6, after: ['checkout'], tip: 'Cached when the lockfile has not changed.' },
      { id: 'lint', name: 'Lint', icon: '🧹', dur: 20, after: ['install'], breakable: 'a lint error', tip: 'Fast feedback first.' },
      { id: 'test', name: 'Unit tests', icon: '🧪', dur: 70, after: ['install'], breakable: 'a failing test', tip: 'The safety net.' },
      { id: 'scan', name: 'Security scan', icon: '🛡️', dur: 35, after: ['install'], breakable: 'a vulnerable dependency', tip: 'Block known-bad dependencies.' },
      { id: 'build', name: 'Build image & push to registry', icon: '🐳', dur: 55, after: ['lint', 'test', 'scan'], tip: 'Build ONE immutable artifact; every environment will reuse it.' },
      { id: 'staging', name: 'Deploy to staging', icon: '🎭', dur: 25, after: ['build'], tip: 'A production-like environment.' },
      { id: 'smoke', name: 'End-to-end tests on staging', icon: '🕹️', dur: 50, after: ['staging'], breakable: 'a broken checkout flow', tip: 'Slow, realistic tests that click through the real app.' },
      { id: 'approve', name: 'Manual approval', icon: '👤', dur: 40, after: ['smoke'], gate: true, tip: 'Continuous DELIVERY keeps a human click here. Continuous DEPLOYMENT removes it.' },
      { id: 'canary', name: 'Canary: 5% of real users', icon: '🐤', dur: 30, after: ['approve', 'smoke'], tip: 'Expose a tiny slice of users first.' },
      { id: 'monitor', name: 'Watch error rate & latency', icon: '📈', dur: 40, after: ['canary'], breakable: 'a bug that only shows in production', tip: 'Automated health checks decide: continue or abort.' },
      { id: 'rollout', name: 'Roll out to 100%', icon: '🌍', dur: 30, after: ['monitor'], tip: 'Everyone gets the new version.' },
      { id: 'rollback', name: 'Automatic rollback', icon: '↩️', dur: 12, after: ['monitor'], runIf: 'monitor', tip: 'Health check failed → previous version restored, no human needed.' },
    ],
  },
};

function plan(jobs, { parallel, cache, approval }, broken) {
  const r = {}; let prev = null;
  for (const j of jobs) {
    if (j.runIf) {
      const trig = r[j.runIf];
      if (trig && trig.status === 'fail') r[j.id] = { ...j, status: 'ok', start: trig.end, end: trig.end + j.dur, rb: true }; else r[j.id] = { ...j, status: 'na', start: 0, end: 0 };
      continue;
    }
    const depIds = parallel ? j.after : prev ? [prev] : [];
    const deps = depIds.map((d) => r[d]).filter(Boolean);
    const startAt = Math.max(0, ...deps.map((d) => d.end));
    if (j.gate && !approval) { r[j.id] = { ...j, status: 'off', start: startAt, end: startAt }; prev = j.id; continue; }
    if (deps.some((d) => d.status === 'fail' || d.status === 'skip')) { r[j.id] = { ...j, status: 'skip', start: startAt, end: startAt }; prev = j.id; continue; }
    const dur = cache && j.cacheDur ? j.cacheDur : j.dur;
    if (broken[j.id]) r[j.id] = { ...j, status: 'fail', start: startAt, end: startAt + dur * 0.6, dur };
    else r[j.id] = { ...j, status: 'ok', start: startAt, end: startAt + dur, dur };
    prev = j.id;
  }
  const list = jobs.map((j) => r[j.id]);
  return { list, total: Math.max(1, ...list.filter((j) => ['ok', 'fail'].includes(j.status)).map((j) => j.end)) };
}

export function PipelineSim({ preset = 'basic', solo = false }) {
  const P = PRESETS[preset];
  const [opt, setOpt] = useState({ parallel: true, cache: true, approval: preset === 'e2e' });
  const [broken, setBroken] = useState({});
  const [t, setT] = useState(null);
  const [runs, setRuns] = useState([]);
  const pl = useMemo(() => plan(P.jobs, opt, broken), [P, opt, broken]);
  const timer = useRef(null);
  const running = t !== null && t < pl.total;
  const finished = t !== null && t >= pl.total;

  useEffect(() => () => clearInterval(timer.current), []);
  const start = () => {
    clearInterval(timer.current); setT(0);
    timer.current = setInterval(() => setT((x) => { const n = (x ?? 0) + 1.6; if (n >= pl.total) { clearInterval(timer.current); return pl.total + 0.01; } return n; }), 40);
  };
  useEffect(() => { if (finished) { const failed = pl.list.find((j) => j.status === 'fail'); setRuns((r) => [{ total: pl.total, failed: failed?.name, opt: { ...opt } }, ...r].slice(0, 4)); } }, [finished]); // eslint-disable-line
  const stat = (j) => {
    if (t === null || t < j.start) return j.status === 'na' || j.status === 'off' ? j.status : 'queued';
    if (['skip', 'na', 'off'].includes(j.status)) return j.status;
    if (t < j.end) return 'running';
    return j.status;
  };
  const failedJob = pl.list.find((j) => j.status === 'fail' && t !== null && t >= j.end);
  const rolled = pl.list.find((j) => j.rb && t !== null && t >= j.end);
  const allOk = finished && !failedJob;
  const tog = (k) => { setOpt((o) => ({ ...o, [k]: !o[k] })); setT(null); };
  const brk = (id) => { setBroken((b) => ({ ...b, [id]: !b[id] })); setT(null); };
  const log = pl.list.filter((j) => t !== null && t >= j.start && !['skip', 'na', 'off'].includes(j.status)).flatMap((j) => [
    { at: j.start, txt: `▶ ${j.name} started` },
    ...(t >= j.end ? [{ at: j.end, txt: j.status === 'fail' ? `✖ ${j.name} FAILED${j.breakable ? ` — ${j.breakable}` : ''}` : `✔ ${j.name} passed (${fmt(j.end - j.start)})` }] : []),
  ]).sort((a, b) => a.at - b.at).slice(-7);

  return (
    <div className={`ci-card ${solo ? 'solo' : ''}`}>
      <div className="ci-head">
        <b>{P.title}</b>
        <span className="gl-spacer" />
        <button type="button" className="gl-btn go" onClick={start} disabled={running}>{running ? '⏳ Running…' : t === null ? '🚀 Push a commit' : '🔁 Push again'}</button>
      </div>
      <div className="ci-opts">
        <label><input type="checkbox" checked={opt.parallel} onChange={() => tog('parallel')} /> ⚡ Run independent jobs in parallel</label>
        <label><input type="checkbox" checked={opt.cache} onChange={() => tog('cache')} /> 💾 Cache dependencies</label>
        {preset === 'e2e' && <label><input type="checkbox" checked={opt.approval} onChange={() => tog('approval')} /> 👤 Require manual approval <small>(Delivery vs Deployment)</small></label>}
      </div>
      <div className="ci-opts brk"><span>💥 Break something:</span>
        {P.jobs.filter((j) => j.breakable).map((j) => <label key={j.id} className={broken[j.id] ? 'on' : ''}><input type="checkbox" checked={!!broken[j.id]} onChange={() => brk(j.id)} /> {j.icon} {j.name.split(' ')[0]}</label>)}
      </div>
      <div className="ci-gantt">
        {pl.list.map((j) => {
          const s = stat(j); const w = ((j.end - j.start) / pl.total) * 100; const l = (j.start / pl.total) * 100;
          const prog = t === null ? 0 : Math.max(0, Math.min(1, (t - j.start) / Math.max(0.001, j.end - j.start)));
          if (j.status === 'off') return null;
          return (
            <div key={j.id} className={`ci-row ${s}`} title={j.tip}>
              <div className="ci-name"><span>{j.icon}</span>{j.name}<em>{{ queued: 'queued', running: 'running', ok: 'passed', fail: 'failed', skip: 'skipped', na: 'not needed' }[s]}</em></div>
              <div className="ci-track">
                {!['skip', 'na'].includes(j.status) && <div className="ci-slot" style={{ left: `${l}%`, width: `${Math.max(w, 1.5)}%` }}><motion.i style={{ width: `${prog * 100}%` }} /></div>}
                {j.status === 'skip' && <span className="ci-skipnote">skipped because an earlier job failed</span>}
                {j.status === 'na' && <span className="ci-skipnote">only runs if production health checks fail</span>}
              </div>
            </div>
          );
        })}
        {t !== null && <div className="ci-now" style={{ left: `calc(260px + (100% - 210px) * ${Math.min(t, pl.total) / pl.total})` }} />}
      </div>
      <div className="ci-foot">
        <div className="ci-time">⏱ Pipeline time: <b>{fmt(pl.total)}</b>{t !== null && !finished && <> · elapsed {fmt(t)}</>}</div>
        <AnimatePresence mode="wait">
          {finished && (
            <motion.div key={String(allOk) + (rolled ? 'r' : '')} className={`ci-verdict ${failedJob ? 'bad' : 'good'}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {rolled ? `↩️ Bug caught in production by the canary. Only 5% of users were affected for ${fmt(pl.list.find((j) => j.id === 'monitor').end - pl.list.find((j) => j.id === 'canary').start)}, then it auto-rolled back. This is why gradual rollouts exist.`
                : failedJob ? `❌ Failed at "${failedJob.name}". Everything after it was skipped, so the broken change never reached users. That is the whole point.`
                  : preset === 'e2e' ? `✅ Live in production in ${fmt(pl.total)}, with ${opt.approval ? 'one human approval' : 'zero human clicks'}.` : `✅ All checks green: artifact built and deployed to staging in ${fmt(pl.total)}.`}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {!!log.length && <pre className="ci-log">{log.map((l) => `[${fmt(l.at)}] ${l.txt}`).join('\n')}</pre>}
      {runs.length > 1 && <div className="ci-hist"><b>Compare your runs:</b> {runs.map((r, i) => <span key={i} className={r.failed ? 'bad' : ''}>{fmt(r.total)}{r.failed ? ' ✖' : ' ✔'}{r.opt.parallel ? '' : ' (serial)'}{r.opt.cache ? '' : ' (no cache)'}</span>)}</div>}
    </div>
  );
}

/* =============================================================== lifecycle (CI vs CDelivery vs CDeployment) */
const STAGES = [['Plan', '📝'], ['Code', '⌨️'], ['Build', '🏗️'], ['Test', '🧪'], ['Release', '📦'], ['Deploy', '🚀'], ['Operate', '⚙️'], ['Monitor', '📈']];
const MODES = {
  ci: { name: 'Continuous Integration', auto: [1, 2, 3], manual: null, text: 'Every push is merged into the shared branch, built and tested automatically. Goal: find integration bugs in minutes, not weeks.' },
  cdel: { name: 'Continuous Delivery', auto: [1, 2, 3, 4], manual: 5, text: 'On top of CI, every passing build is packaged and ready to deploy at any moment. A human presses the button to release.' },
  cdep: { name: 'Continuous Deployment', auto: [1, 2, 3, 4, 5, 6, 7], manual: null, text: 'No button at all: every change that passes the pipeline goes straight to production, guarded by automated checks and instant rollback.' },
};
export function Lifecycle() {
  const [m, setM] = useState('cdel'); const [pos, setPos] = useState(0);
  const M = MODES[m];
  useEffect(() => { const t = setInterval(() => setPos((p) => (p + 1) % STAGES.length), 1100); return () => clearInterval(t); }, []);
  return (
    <div className="ci-card">
      <div className="ci-tabs">{Object.entries(MODES).map(([k, v]) => <button type="button" key={k} className={m === k ? 'on' : ''} onClick={() => setM(k)}>{v.name}</button>)}</div>
      <div className="ci-life">
        {STAGES.map(([n, ic], i) => {
          const auto = M.auto.includes(i); const man = M.manual === i;
          return (
            <div key={n} className={`ci-stage ${auto ? 'auto' : man ? 'man' : 'plain'} ${pos === i ? 'now' : ''}`}>
              <span>{ic}</span><b>{n}</b><small>{auto ? '🤖 automatic' : man ? '👤 human click' : i === 0 ? '👥 people' : '—'}</small>
              {pos === i && <motion.u layoutId="life-tok" />}
            </div>
          );
        })}
      </div>
      <p className="ci-note"><b>{M.name}.</b> {M.text}</p>
      <div className="ci-compare">
        <div><h5>😰 Without CI/CD</h5><ul><li>Merge day: everyone's code collides at once</li><li>“Works on my machine”</li><li>Release = a risky weekend event</li><li>One release every few weeks</li></ul></div>
        <div><h5>😎 With CI/CD</h5><ul><li>Small changes merged many times a day</li><li>Every change tested on a clean machine</li><li>Release = a boring non-event</li><li>Dozens of deploys a day, easy rollback</li></ul></div>
      </div>
    </div>
  );
}

/* =============================================================== YAML walkthrough */
const YAML = [
  { l: ['name: CI/CD'], t: 'Name', e: 'The label shown in the Actions tab. Purely cosmetic.', ic: '🏷️' },
  { l: ['on:', '  push:', '    branches: [main]', '  pull_request:'], t: 'Triggers (events)', e: 'WHEN does this run? On every push to main and on every pull request. Others: schedule (cron), workflow_dispatch (manual button), release…', ic: '⚡' },
  { l: ['jobs:', '  test:', '    runs-on: ubuntu-latest'], t: 'A job + its runner', e: 'A job is a group of steps that runs on ONE fresh virtual machine (the runner). Jobs run in parallel unless one declares needs.', ic: '🖥️' },
  { l: ['    steps:', '      - uses: actions/checkout@v4'], t: 'Step: checkout', e: 'The runner starts empty! uses: pulls a ready-made, reusable action. This one clones your repo at the commit that triggered the run.', ic: '📥' },
  { l: ['      - uses: actions/setup-node@v4', '        with:', '          node-version: 20', '          cache: npm'], t: 'Step: setup + cache', e: 'with: passes inputs to the action. Here: install Node 20 and cache ~/.npm keyed on the lockfile, so the next run skips the download.', ic: '💾' },
  { l: ['      - run: npm ci', '      - run: npm test'], t: 'Steps: run commands', e: 'run: executes shell commands. If any command exits non-zero, the step, the job and (by default) the pipeline FAIL, red ❌, and later steps are skipped.', ic: '🧪' },
  { l: ['  deploy:', '    needs: test', "    if: github.ref == 'refs/heads/main'"], t: 'Dependencies & conditions', e: 'needs: waits for test to succeed. if: only deploy from main. Pull-request runs test but never deploy. This is how CI and CD live in one file.', ic: '🔗' },
  { l: ['    environment: production', '    runs-on: ubuntu-latest'], t: 'Environment (approval gate)', e: 'Tying a job to an environment lets you require reviewers, restrict branches and scope secrets. The job pauses until a human approves.', ic: '🚦' },
  { l: ['    steps:', '      - run: ./deploy.sh', '        env:', '          TOKEN: ${{ secrets.DEPLOY_TOKEN }}'], t: 'Secrets', e: 'Never commit credentials. ${{ secrets.X }} injects an encrypted value at runtime and masks it as *** in logs.', ic: '🔐' },
];
const OTHER = {
  'GitLab CI': `stages: [test, deploy]\n\ntest:\n  stage: test\n  image: node:20\n  cache:\n    paths: [node_modules/]\n  script:\n    - npm ci\n    - npm test\n\ndeploy:\n  stage: deploy\n  script: ./deploy.sh\n  environment: production\n  rules:\n    - if: $CI_COMMIT_BRANCH == "main"`,
  Jenkins: `pipeline {\n  agent any\n  stages {\n    stage('Test') {\n      steps { sh 'npm ci && npm test' }\n    }\n    stage('Deploy') {\n      when { branch 'main' }\n      steps { sh './deploy.sh' }\n    }\n  }\n}`,
};
export function YamlWalk() {
  const [i, setI] = useState(0); const [auto, setAuto] = useState(false); const [tab, setTab] = useState('GitHub Actions');
  useEffect(() => { if (!auto) return undefined; const t = setInterval(() => setI((x) => { if (x >= YAML.length - 1) { setAuto(false); return x; } return x + 1; }), 3600); return () => clearInterval(t); }, [auto]);
  const lines = YAML.flatMap((b, bi) => b.l.map((txt) => ({ txt, bi })));
  const B = YAML[i];
  return (
    <div className="ci-card">
      <div className="ci-tabs">{['GitHub Actions', ...Object.keys(OTHER)].map((k) => <button type="button" key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{k}</button>)}
        {tab === 'GitHub Actions' && <button type="button" className="gl-btn go push" onClick={() => { setI(0); setAuto((a) => !a); }}>{auto ? '⏸ Stop tour' : '▶ Auto tour'}</button>}</div>
      {tab === 'GitHub Actions' ? (
        <div className="ci-yaml">
          <div className="ci-code" role="list"><small>.github/workflows/ci.yml <i>(click any block)</i></small>
            {lines.map((ln, k) => <div key={k} role="listitem" className={ln.bi === i ? 'hl' : ''} onClick={() => setI(ln.bi)}><span>{k + 1}</span>{ln.txt || ' '}</div>)}
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={i} className="ci-expl" initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
              <div className="ci-bigic">{B.ic}</div><h4>{B.t}</h4><p>{B.e}</p>
              <div className="ci-pager"><button type="button" onClick={() => setI(Math.max(0, i - 1))} disabled={!i}>← Prev</button><span>{i + 1}/{YAML.length}</span><button type="button" onClick={() => setI(Math.min(YAML.length - 1, i + 1))} disabled={i === YAML.length - 1}>Next →</button></div>
            </motion.div>
          </AnimatePresence>
        </div>
      ) : (
        <div className="ci-yaml one"><div className="ci-code"><small>{tab} — same ideas, different syntax</small>{OTHER[tab].split('\n').map((l, k) => <div key={k}><span>{k + 1}</span>{l || ' '}</div>)}</div>
          <div className="ci-expl"><div className="ci-bigic">🔁</div><h4>Every CI system = the same 5 ideas</h4><p><b>Trigger</b> → <b>runner</b> → <b>jobs/stages</b> → <b>steps (commands)</b> → <b>conditions & secrets</b>. Learn one, and the rest are just a new dialect.</p></div></div>
      )}
    </div>
  );
}

/* =============================================================== branch protection / PR gates */
const CHECKS = [['lint', '🧹 Lint', 1100], ['tests', '🧪 Unit tests', 2000], ['sec', '🛡️ Security scan', 1500]];
export function GatesSim() {
  const [bug, setBug] = useState(false); const [st, setSt] = useState({ lint: 'idle', tests: 'idle', sec: 'idle' });
  const [review, setReview] = useState('none'); const [stale, setStale] = useState(false); const [merged, setMerged] = useState(false);
  const tm = useRef([]);
  useEffect(() => () => tm.current.forEach(clearTimeout), []);
  const push = () => {
    tm.current.forEach(clearTimeout); setMerged(false); setReview((r) => (r === 'ok' ? 'stale' : r)); setStale(false);
    setSt({ lint: 'run', tests: 'run', sec: 'run' });
    CHECKS.forEach(([k, , ms]) => tm.current.push(setTimeout(() => setSt((s) => ({ ...s, [k]: k === 'tests' && bug ? 'fail' : 'ok' })), ms)));
  };
  const askReview = () => { setReview('wait'); tm.current.push(setTimeout(() => setReview('ok'), 1400)); };
  const green = Object.values(st).every((v) => v === 'ok') && review === 'ok' && !stale;
  const rows = [...CHECKS.map(([k, n]) => [n, st[k]]), ['👀 1 approving review', review === 'ok' ? 'ok' : review === 'wait' ? 'run' : review === 'stale' ? 'fail' : 'idle'], ['🔄 Branch up to date with main', stale ? 'fail' : st.lint === 'idle' ? 'idle' : 'ok']];
  const label = { idle: 'not run', run: 'running…', ok: 'passed', fail: 'blocking' };
  return (
    <div className="ci-card">
      <div className="ci-pr">
        <div className="ci-prhead"><span className="pill">{merged ? '🟣 Merged' : '🟢 Open'}</span><b>feat: add dark mode</b><small>#128 · feature/dark-mode → main</small></div>
        <ul className="ci-checks">
          {rows.map(([n, s]) => <li key={n} className={s}><motion.i animate={s === 'run' ? { rotate: 360 } : { rotate: 0 }} transition={s === 'run' ? { repeat: Infinity, duration: 1, ease: 'linear' } : {}}>{{ idle: '○', run: '◌', ok: '✔', fail: '✖' }[s]}</motion.i>{n}<em>{label[s]}</em></li>)}
        </ul>
        <motion.button type="button" className={`ci-merge ${green ? 'on' : ''}`} disabled={!green || merged} animate={green && !merged ? { scale: [1, 1.04, 1] } : {}} transition={{ repeat: Infinity, duration: 1.4 }} onClick={() => setMerged(true)}>
          {merged ? '✔ Merged into main — the deploy pipeline starts now' : green ? 'Merge pull request' : '🔒 Merging is blocked until every required check is green'}
        </motion.button>
      </div>
      <div className="ci-opts">
        <button type="button" className="gl-btn go" onClick={push}>⬆️ Push a commit (re-run checks)</button>
        <button type="button" className="gl-btn" onClick={askReview} disabled={review === 'wait'}>🙋 Request review</button>
        <button type="button" className="gl-btn" onClick={() => { setStale(true); setMerged(false); }}>📣 Someone else merged to main</button>
        <label className={bug ? 'on' : ''}><input type="checkbox" checked={bug} onChange={() => { setBug(!bug); }} /> 🐞 My change has a bug</label>
      </div>
      <p className="ci-note">Try: push with the bug on → tests turn red and the merge button stays locked. Untick the bug, push again, request a review. Pushing after approval dismisses the old review (“stale”), and a moved main means you must update your branch. These are real <b>branch-protection</b> rules.</p>
    </div>
  );
}

export function Pyramid() {
  const L = [
    { n: 'End-to-end (UI) tests', c: '#ff7a59', w: 34, s: 'minutes', k: 'few · slow · flaky · expensive', d: 'Drive a real browser through whole user journeys. Highest confidence per test, but slow and brittle. Keep only the critical paths.' },
    { n: 'Integration tests', c: '#f5c542', w: 60, s: 'seconds', k: 'some · medium', d: 'Check that pieces work together: API + database, service + queue. Catch wiring mistakes unit tests cannot.' },
    { n: 'Unit tests', c: '#3ddc84', w: 92, s: 'milliseconds', k: 'many · instant · cheap', d: 'Test one function or class in isolation. Thousands run in seconds, so developers run them constantly.' },
  ];
  const [o, setO] = useState(2);
  return (
    <div className="ci-card ci-pyr">
      <div className="ci-pyrbars">{L.map((l, i) => <motion.button type="button" key={l.n} className={o === i ? 'on' : ''} style={{ '--c': l.c, width: `${l.w}%` }} onMouseEnter={() => setO(i)} onClick={() => setO(i)} initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ delay: (2 - i) * 0.15 }}>{l.n}</motion.button>)}</div>
      <div className="ci-pyrinfo"><b style={{ color: L[o].c }}>{L[o].n}</b><small>⏱ {L[o].s} each · {L[o].k}</small><p>{L[o].d}</p></div>
    </div>
  );
}

/* =============================================================== deployment strategies */
const rep = (v, n = 4) => Array(n).fill(v);
const STRATS = {
  recreate: { name: 'Recreate', icon: '💥', detect: 2, speed: 'minutes', down: true, text: 'Stop v1, start v2. Simplest. Users see an outage in between.', frames: [
    { l: 'v1 is serving everyone', g: [{ n: 'Servers', s: rep('v1') }], p: 0 }, { l: 'Stop all v1 servers → DOWNTIME', g: [{ n: 'Servers', s: rep('off') }], p: 0, down: true }, { l: 'Start v2 everywhere', g: [{ n: 'Servers', s: rep('v2') }], p: 100 }],
  rb: [{ l: 'Bug found → stop everything again', g: [{ n: 'Servers', s: rep('off') }], p: 0, down: true }, { l: 'Redeploy v1 (minutes of outage)', g: [{ n: 'Servers', s: rep('v1') }], p: 0 }] },
  rolling: { name: 'Rolling', icon: '🔄', detect: 1, speed: 'a few minutes', text: 'Replace servers one at a time. No downtime, but old and new run side by side.', frames: [
    { l: 'v1 is serving everyone', g: [{ n: 'Servers', s: rep('v1') }], p: 0 }, { l: 'Replace server 1', g: [{ n: 'Servers', s: ['v2', 'v1', 'v1', 'v1'] }], p: 25 }, { l: 'Replace server 2', g: [{ n: 'Servers', s: ['v2', 'v2', 'v1', 'v1'] }], p: 50 }, { l: 'Replace server 3', g: [{ n: 'Servers', s: ['v2', 'v2', 'v2', 'v1'] }], p: 75 }, { l: 'Replace server 4: done', g: [{ n: 'Servers', s: rep('v2') }], p: 100 }],
  rb: [{ l: 'Bug found → roll servers back one by one', g: [{ n: 'Servers', s: rep('v1') }], p: 0 }] },
  bluegreen: { name: 'Blue / Green', icon: '🔵🟢', detect: 3, speed: 'instant', text: 'Build a full second environment, test it with zero users, then flip the router. Rollback = flip back.', frames: [
    { l: 'Blue (v1) is live', g: [{ n: 'Blue', s: rep('v1'), live: 1 }, { n: 'Green', s: rep('off') }], p: 0 }, { l: 'Deploy v2 to idle Green', g: [{ n: 'Blue', s: rep('v1'), live: 1 }, { n: 'Green', s: rep('v2') }], p: 0 }, { l: 'Smoke-test Green with zero real users', g: [{ n: 'Blue', s: rep('v1'), live: 1 }, { n: 'Green', s: rep('v2') }], p: 0 }, { l: 'Flip the router: 100% to Green', g: [{ n: 'Blue', s: rep('v1') }, { n: 'Green', s: rep('v2'), live: 1 }], p: 100 }],
  rb: [{ l: 'Bug found → flip router back to Blue (seconds)', g: [{ n: 'Blue', s: rep('v1'), live: 1 }, { n: 'Green', s: rep('v2') }], p: 0 }] },
  canary: { name: 'Canary', icon: '🐤', detect: 1, speed: 'seconds', text: 'Send a small slice of real traffic to v2, watch the metrics, then widen gradually. Smallest blast radius.', frames: [
    { l: 'v1 is serving everyone', g: [{ n: 'Servers', s: [...rep('v1'), 'off'] }], p: 0 }, { l: 'Canary: 5% of users → v2', g: [{ n: 'Servers', s: [...rep('v1'), 'v2'] }], p: 5 }, { l: 'Metrics healthy → 25%', g: [{ n: 'Servers', s: [...rep('v1'), 'v2'] }], p: 25 }, { l: '50%', g: [{ n: 'Servers', s: ['v2', 'v2', 'v1', 'v1', 'v2'] }], p: 50 }, { l: '100%: done', g: [{ n: 'Servers', s: [...rep('v2'), 'v2'] }], p: 100 }],
  rb: [{ l: 'Error rate spiked → auto-abort, canary removed', g: [{ n: 'Servers', s: [...rep('v1'), 'off'] }], p: 0 }] },
  flags: { name: 'Feature flags', icon: '🚩', detect: 1, speed: 'instant', text: 'Deploy the code switched OFF, then turn the feature on for 1%, 10%, 100% of users at runtime. Deploy ≠ release.', frames: [
    { l: 'v2 code deployed everywhere, flag OFF (dark launch)', g: [{ n: 'Servers (v2 code)', s: rep('v2') }], p: 0, dark: true }, { l: 'Flag ON for 5% of users', g: [{ n: 'Servers (v2 code)', s: rep('v2') }], p: 5 }, { l: 'Flag ON for 25%', g: [{ n: 'Servers (v2 code)', s: rep('v2') }], p: 25 }, { l: 'Flag ON for 100%', g: [{ n: 'Servers (v2 code)', s: rep('v2') }], p: 100 }],
  rb: [{ l: 'Bug found → flip the flag OFF. No redeploy at all', g: [{ n: 'Servers (v2 code)', s: rep('v2') }], p: 0, dark: true }] },
};
export function DeploySim() {
  const [k, setK] = useState('canary'); const [bug, setBug] = useState(true); const [f, setF] = useState(0); const [play, setPlay] = useState(false);
  const S = STRATS[k];
  const frames = useMemo(() => (bug ? [...S.frames.slice(0, S.detect + 1), ...S.rb] : S.frames), [S, bug]);
  useEffect(() => { setF(0); setPlay(false); }, [k, bug]);
  useEffect(() => { if (!play) return undefined; if (f >= frames.length - 1) { setPlay(false); return undefined; } const t = setTimeout(() => setF((x) => x + 1), 1500); return () => clearTimeout(t); }, [play, f, frames.length]);
  const fr = frames[f];
  const peak = Math.max(...frames.slice(0, f + 1).map((x) => x.p));
  const downs = frames.slice(0, f + 1).filter((x) => x.down).length;
  const users = Array.from({ length: 24 }, (_, i) => (fr.down ? 'down' : i < Math.round((fr.p / 100) * 24) ? (bug ? 'err' : 'v2') : 'v1'));
  const rolled = bug && f > S.detect;
  return (
    <div className="ci-card">
      <div className="ci-tabs">{Object.entries(STRATS).map(([id, s]) => <button type="button" key={id} className={k === id ? 'on' : ''} onClick={() => setK(id)}>{s.icon} {s.name}</button>)}</div>
      <p className="ci-note first">{S.text}</p>
      <div className="ci-dep">
        <div className="ci-servers">
          {fr.g.map((g) => (
            <div key={g.n} className={`ci-grp ${g.live ? 'live' : ''}`}><small>{g.n}{g.live ? ' · 🔀 router points here' : ''}</small>
              <div>{g.s.map((v, i) => <motion.div key={i} className={`ci-srv ${v}`} animate={{ scale: v === 'off' ? 0.9 : 1 }}><b>{v === 'off' ? '—' : v}</b><span>{v === 'off' ? 'off' : v === 'v2' && bug ? '🐞' : '✔'}</span></motion.div>)}</div>
            </div>
          ))}
        </div>
        <div className="ci-users"><small>👥 24 users — who gets what?</small>
          <div>{users.map((u, i) => <motion.i key={i} className={u} layout animate={{ scale: [0.7, 1] }} transition={{ delay: i * 0.01 }} title={u} />)}</div>
          <p><span className="v1" /> v1 <span className="v2" /> v2 <span className="err" /> hit by the bug <span className="down" /> down</p>
        </div>
      </div>
      <motion.div key={f} className="ci-cap" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>{rolled ? '↩️ ' : bug && f === S.detect ? '🚨 ' : ''}<b>Step {f + 1}/{frames.length}:</b> {fr.l}</motion.div>
      <div className="ci-dots">{frames.map((_, i) => <button type="button" key={i} className={i === f ? 'on' : i < f ? 'past' : ''} onClick={() => { setPlay(false); setF(i); }} aria-label={`step ${i + 1}`} />)}</div>
      <div className="ci-opts">
        <button type="button" className="gl-btn go" onClick={() => { if (f >= frames.length - 1) setF(0); setPlay((p) => !p); }}>{play ? '⏸ Pause' : f >= frames.length - 1 ? '↺ Replay' : '▶ Deploy v2'}</button>
        <button type="button" className="gl-btn" onClick={() => setF(Math.min(frames.length - 1, f + 1))} disabled={f >= frames.length - 1}>⏭ Step</button>
        <label className={bug ? 'on' : ''}><input type="checkbox" checked={bug} onChange={() => setBug(!bug)} /> 🐞 v2 has a bug</label>
      </div>
      <div className="ci-metrics">
        <div><small>Peak users exposed to v2</small><b className={bug && peak > 30 ? 'bad' : ''}>{peak}%</b></div>
        <div><small>Downtime during deploy</small><b className={downs ? 'bad' : 'good'}>{downs ? 'YES' : 'none'}</b></div>
        <div><small>Rollback speed</small><b>{S.speed}</b></div>
        <div><small>Extra infrastructure</small><b>{{ recreate: 'none', rolling: 'little', bluegreen: '2× capacity', canary: 'small', flags: 'flag service' }[k]}</b></div>
      </div>
    </div>
  );
}

/* =============================================================== environments & promotion */
const ENVS = [['dev', '🧑‍💻 Dev', 'DB_URL = db.dev.internal', 'auto on every merge'], ['staging', '🎭 Staging', 'DB_URL = db.staging.internal', 'auto, then e2e tests'], ['prod', '🌍 Production', 'DB_URL = db.prod.internal', 'needs approval']];
export function PromoteSim() {
  const [at, setAt] = useState(-1); const [approval, setApproval] = useState(true); const [waiting, setWaiting] = useState(false); const [secret, setSecret] = useState(true);
  const [ver, setVer] = useState(1);
  const build = () => { setAt(-1); setWaiting(false); setVer((v) => v + 1); setTimeout(() => setAt(0), 400); };
  const next = () => { if (at === 1 && approval && !waiting) { setWaiting(true); return; } setWaiting(false); setAt((a) => Math.min(2, a + 1)); };
  const art = `app:${(ver * 2654435761 >>> 0).toString(16).slice(0, 7)}`;
  return (
    <div className="ci-card">
      <div className="ci-opts"><button type="button" className="gl-btn go" onClick={build}>🏗️ Build artifact (once!)</button><button type="button" className="gl-btn" onClick={next} disabled={at < 0 || at >= 2}>{waiting ? '…' : '➡️ Promote to next environment'}</button>
        <label className={approval ? 'on' : ''}><input type="checkbox" checked={approval} onChange={() => setApproval(!approval)} /> 👤 Approval before production</label></div>
      <div className="ci-envs">
        {ENVS.map(([id, n, cfg, rule], i) => (
          <div key={id} className={`ci-env ${at === i ? 'here' : ''} ${i === 2 ? 'prod' : ''}`}><h5>{n}</h5><small>{rule}</small>
            <div className="ci-slot2">{at === i && <motion.div layoutId="artifact" className="ci-art" transition={{ type: 'spring', stiffness: 160, damping: 18 }}>📦 {art}</motion.div>}</div>
            <code>{cfg}</code><code>API_KEY = {secret ? '••••••••' : `sk_${id}_9f3a...`}</code>
          </div>
        ))}
      </div>
      <AnimatePresence>{waiting && <motion.div className="ci-gate" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0 }}>🚦 Production deploy is <b>waiting for approval</b>. A reviewer must click “Approve”. <button type="button" className="gl-btn go" onClick={next}>✅ Approve & deploy</button></motion.div>}</AnimatePresence>
      <p className="ci-note">Build <b>once</b>, promote the <i>same</i> artifact (<code>{art}</code>) through every environment. Only the <b>configuration</b> changes. If you rebuild per environment, what you tested is not what you shipped.</p>
      <div className="ci-log2">
        <label className={secret ? 'on' : ''}><input type="checkbox" checked={secret} onChange={() => setSecret(!secret)} /> Store API_KEY as a <b>secret</b></label>
        <pre>{`$ ./deploy.sh --env=${at < 0 ? '…' : ENVS[Math.max(0, at)][0]}\nconnecting with API_KEY=${secret ? '***' : 'sk_live_9f3a7c...LEAKED'}\n${secret ? '✔ the CI system masked the secret in the logs' : '✖ anyone with log access can now read your production key'}`}</pre></div>
    </div>
  );
}
