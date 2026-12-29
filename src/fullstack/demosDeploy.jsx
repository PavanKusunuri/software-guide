import { useState } from 'react';
import { Demo, Seg, Check, Btn, Stat, useTick } from '../playbook/ui.jsx';
import { Verdict } from '../security/sx.jsx';
import { dockerBuild, STAGES, COMMITS, pipeline, CONFIG_VARS, configVerdict, APP, SCHEMA_PLANS, works, schemaState, NEEDS, rankHosts } from './logic.js';

/* ───────────── 10 · Docker ───────────── */
export function DockerDemo() {
  const [o, setO] = useState({ order: 'all', change: 'src', multi: false, slim: false });
  const set = (k) => (v) => setO((x) => ({ ...x, [k]: v }));
  const b = dockerBuild(o);
  return (
    <Demo
      stage={<>
        <div className="fs-layers">
          {b.layers.map((l) => (
            <div key={l.cmd} className={l.cached ? 'cached' : 'built'}>
              <code>{l.cmd}</code><span>{l.cached ? '⚡ from cache' : `🔨 rebuilt · ${l.s} s`}</span>
            </div>
          ))}
          {o.multi && <div className="stage"><code>FROM node:24{o.slim ? '-slim' : ''} + COPY --from=build …</code><span>only the built app and its runtime packages</span></div>}
        </div>
        {o.order === 'all' && o.change === 'src'
          ? <Verdict tone="bad">You changed one line of code and reinstalled every package. <b>COPY . .</b> comes before <b>npm ci</b>, so any file change throws away the install layer.</Verdict>
          : o.change === 'src' ? <Verdict tone="ok">✔ The package files did not change, so <b>npm ci</b> comes from the cache.</Verdict>
            : o.change === 'deps' ? <Verdict tone="info">New dependency: the install has to run again. That is correct in both versions.</Verdict>
              : <Verdict tone="info">First build: nothing is cached yet, so every layer runs.</Verdict>}
      </>}
      controls={<>
        <Seg label="Dockerfile order" value={o.order} onChange={set('order')} options={[{ v: 'all', l: 'Copy everything first' }, { v: 'deps', l: 'Packages first' }]} />
        <Seg label="What changed?" value={o.change} onChange={set('change')} options={[{ v: 'first', l: 'First build' }, { v: 'src', l: 'One source file' }, { v: 'deps', l: 'package.json' }]} />
        <Check label="Slim base image" checked={o.slim} onChange={set('slim')} hint="Leaves out compilers and tools you do not need at runtime." />
        <Check label="Multi-stage build" checked={o.multi} onChange={set('multi')} hint="Build in one image, ship another." />
      </>}
      stats={<>
        <Stat label="Build time" value={`${Math.round(b.seconds)} s`} tone={b.seconds > 60 ? 'bad' : 'ok'} />
        <Stat label="Image size" value={b.mb >= 1000 ? `${(b.mb / 1000).toFixed(1)} GB` : `${b.mb} MB`} tone={b.mb > 1000 ? 'bad' : b.mb > 400 ? 'warn' : 'ok'} />
        <Stat label="Layers from cache" value={`${b.layers.filter((l) => l.cached).length} / ${b.layers.length}`} />
      </>}
      note="Docker reuses layers from the top until one changes, then rebuilds everything below it. Put what changes least at the top. Sizes and times are typical, not exact."
    />
  );
}

/* ───────────── 11 · CI/CD ───────────── */
const ALL_GATES = { lint: true, unit: true, staging: true, watch: true };
export function PipelineDemo() {
  const [commit, setCommit] = useState('logic');
  const [on, setOn] = useState({});
  const [at, setAt] = useState(-1);
  const r = pipeline(commit, on);
  const running = at >= 0 && at < r.path.length;
  const finished = at >= r.path.length;
  useTick(() => setAt((x) => x + 1), 550, running);
  const change = (fn) => { fn(); setAt(-1); };
  const outcome = {
    shipped: ['ok', `✔ Live in ${r.minutes} minutes, with nobody running commands by hand.`],
    blocked: ['ok', `🛑 Stopped at “${STAGES.find((s) => s.id === r.caughtBy)?.name}”. Users never saw the bug.`],
    rolled: ['warn', '↩️ The bug reached production, the health check noticed, and the old version came back within minutes.'],
    users: ['bad', '💥 The bug is live and nothing in the pipeline noticed. Your users will report it.'],
  }[r.outcome];
  return (
    <Demo
      stage={<>
        <div className="fs-pipe">
          {STAGES.map((s) => {
            const enabled = s.fixed || on[s.id];
            const i = r.path.findIndex((p) => p.id === s.id);
            const past = i >= 0 && i < at;
            const cls = !enabled ? 'off' : past ? (r.path[i].stop ? 'fail' : 'pass') : i >= 0 && i === at ? 'now' : '';
            return (
              <div key={s.id} className={cls}>
                <span>{s.icon}</span><b>{s.name}</b>
                <small>{!enabled ? 'not set up' : cls === 'fail' ? '✘ stopped here' : cls === 'pass' ? '✓ passed' : cls === 'now' ? 'running…' : finished ? 'never ran' : `about ${s.min} min`}</small>
              </div>
            );
          })}
        </div>
        <div className="pb-row"><Btn tone="primary" disabled={running} onClick={() => setAt(0)}>▶ Push the commit</Btn></div>
        {finished && <Verdict tone={outcome[0]}>{outcome[1]}</Verdict>}
      </>}
      controls={<>
        <Seg label="What is in the commit?" value={commit} onChange={(v) => change(() => setCommit(v))} options={COMMITS.map((c) => ({ v: c.id, l: c.name }))} />
        <h4 className="pb-h4">Checks in the pipeline</h4>
        {STAGES.filter((s) => !s.fixed).map((s) => <Check key={s.id} label={s.name} checked={!!on[s.id]} onChange={(v) => change(() => setOn((x) => ({ ...x, [s.id]: v })))} />)}
        <Btn small onClick={() => change(() => setOn(ALL_GATES))}>Turn on all checks</Btn>
      </>}
      stats={<>
        <Stat label="Checks on" value={`${Object.values(on).filter(Boolean).length} / 4`} />
        <Stat label="Reached production?" value={finished ? (r.reachedProd ? 'Yes' : 'No') : '—'} tone={!finished || commit === 'good' ? '' : r.reachedProd ? 'bad' : 'ok'} />
        <Stat label="Pipeline time" value={finished ? `${r.minutes} min` : '—'} sub="simulated" />
      </>}
      note="Order checks from fastest to slowest. The earlier a bug is stopped, the cheaper it is, and no single check stops every kind of bug."
    />
  );
}

/* ───────────── 12 · Config ───────────── */
const PLACES = [{ v: 'code', l: 'In the code' }, { v: 'server', l: 'Server env var' }, { v: 'public', l: 'VITE_… var' }];
export function ConfigDemo() {
  const [place, setPlace] = useState({ db: 'code', pay: 'public', api: 'code' });
  const [forgot, setForgot] = useState(true);
  const [validate, setValidate] = useState(false);
  const res = CONFIG_VARS.map((v) => ({ v, r: configVerdict(v, place[v.id]) }));
  const leaked = res.filter((x) => x.v.secret && x.r.tone === 'bad').length;
  return (
    <Demo
      stage={<>
        {res.map(({ v, r }) => (
          <div key={v.id} className="pb-card slim">
            <div className="pb-row spread"><b><code>{v.name}</code></b><small className="pb-dim">{v.what}</small></div>
            <Seg value={place[v.id]} onChange={(p) => setPlace((x) => ({ ...x, [v.id]: p }))} options={PLACES} />
            <Verdict tone={r.tone}>{r.text}</Verdict>
          </div>
        ))}
        <h4 className="pb-h4">Then you deploy to production</h4>
        {!forgot ? <Verdict tone="ok">✔ Every variable is set. The same image that passed staging runs in production.</Verdict>
          : validate ? <Verdict tone="ok">✔ The new version stops at startup: “Missing PAYMENT_SECRET_KEY”. The health check fails, so the old version keeps serving users.</Verdict>
            : <Verdict tone="bad">💥 The app starts and looks healthy. Twenty minutes later the first customer presses “Pay” and gets a 500 error.</Verdict>}
      </>}
      controls={<>
        <Check label="Forget PAYMENT_SECRET_KEY in production" checked={forgot} onChange={setForgot} />
        <Check label="Check config at startup" checked={validate} onChange={setValidate} hint="Refuse to start if a variable is missing or malformed." />
      </>}
      stats={<>
        <Stat label="Secrets leaked" value={leaked} tone={leaked ? 'bad' : 'ok'} />
        <Stat label="In the right place" value={`${res.filter((x) => x.r.tone === 'ok').length} / 3`} tone={res.every((x) => x.r.tone === 'ok') ? 'ok' : 'warn'} />
        <Stat label="Who finds the missing key?" value={!forgot ? 'Not missing' : validate ? 'The deploy' : 'A customer'} tone={forgot && !validate ? 'bad' : 'ok'} />
      </>}
      note="Vite copies every variable that starts with VITE_ into the browser bundle. Next.js does the same with NEXT_PUBLIC_. The prefix means “publish this”."
    />
  );
}

/* ───────────── 13 · Schema change ───────────── */
export function ExpandContractDemo() {
  const [plan, setPlan] = useState('direct');
  const [n, setN] = useState(0);
  const steps = SCHEMA_PLANS[plan];
  const step = steps[n];
  const st = schemaState(step);
  const worst = Math.max(...steps.slice(0, n + 1).map((x) => schemaState(x).errorRate));
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Goal: rename <b>users.name</b> to <b>users.full_name</b> while people are using the app.</p>
        <Verdict tone={st.failing ? 'bad' : 'info'}><b>Step {n + 1} of {steps.length}.</b> {step.t}</Verdict>
        <div className="fs-pods">
          {step.pods.map((p, i) => {
            const ok = works(p, step.cols);
            return <div key={i} className={ok ? 'ok' : 'bad'}><b>{p}</b><small>{APP[p].does}</small><em>{ok ? '200 OK' : '500: no such column'}</em></div>;
          })}
        </div>
        <div className="fs-table"><b>🗄️ users</b><code>id</code>{['name', 'full_name'].map((c) => <code key={c} className={step.cols.includes(c) ? 'on' : 'gone'}>{c}</code>)}</div>
        <div className="pb-row">
          <Btn tone="primary" disabled={n === steps.length - 1} onClick={() => setN(n + 1)}>Next step ▸</Btn>
          <Btn disabled={!n} onClick={() => setN(n - 1)}>◂ Back</Btn>
        </div>
      </>}
      controls={<>
        <Seg label="Plan" value={plan} onChange={(v) => { setPlan(v); setN(0); }} options={[{ v: 'direct', l: 'Rename directly' }, { v: 'expand', l: 'Expand, then contract' }]} />
        <p className="pb-dim small">Four copies of the app are replaced a few at a time, so old and new code always overlap.</p>
      </>}
      stats={<>
        <Stat label="Requests failing now" value={`${st.errorRate * 100}%`} tone={st.failing ? 'bad' : 'ok'} />
        <Stat label="Worst so far" value={`${worst * 100}%`} tone={worst ? 'bad' : 'ok'} />
        <Stat label="Can you roll the app back?" value={st.rollback === null ? (step.final ? 'Not past here' : 'Nothing to roll back') : st.rollback ? 'Yes' : 'No'} tone={st.rollback === false ? 'bad' : step.final ? 'warn' : 'ok'} sub={step.prev ? `to ${step.prev}` : undefined} />
      </>}
      note="The rule: at every step, the database must work with both the version you are deploying and the version you are replacing."
    />
  );
}

/* ───────────── 14 · Where to deploy ───────────── */
const HOST_PRESETS = [
  { l: 'Marketing site', v: [] },
  { l: 'Typical web app', v: ['server'] },
  { l: 'Chat app', v: ['server', 'live'] },
  { l: 'Video converter', v: ['server', 'long', 'custom', 'spiky'] },
];
export function HostingDemo() {
  const [needs, setNeeds] = useState(['server']);
  const ranked = rankHosts(needs);
  const top = ranked[0];
  const toggle = (id) => setNeeds((x) => (x.includes(id) ? x.filter((n) => n !== id) : NEEDS.map((n) => n.id).filter((n) => n === id || x.includes(n))));
  return (
    <Demo
      stage={<ol className="fs-hosts">
        {ranked.map((h, i) => (
          <li key={h.id} className={h.blocked ? 'no' : i === 0 ? 'best' : ''}>
            <span className="ico">{h.icon}</span>
            <div>
              <b>{h.name}</b> <small>{h.eg}</small>
              <p>{h.facts.length ? h.facts.map((f) => <span key={f.n} className={f.score <= -99 ? 'bad' : f.score > 0 ? 'ok' : 'warn'}>{f.score > 0 ? '+' : f.score <= -99 ? '✘' : '−'} {f.why}</span>) : <span>{h.id === 'static' ? '+ files on a CDN: simplest and cheapest' : 'works, but more than you need'}</span>}</p>
            </div>
            <em>{h.blocked ? 'ruled out' : i === 0 ? 'good start' : ''}</em>
          </li>
        ))}
      </ol>}
      controls={<>
        <h4 className="pb-h4">What does your app need?</h4>
        {NEEDS.map((n) => <Check key={n.id} label={n.name} checked={needs.includes(n.id)} onChange={() => toggle(n.id)} />)}
        <div className="pb-row">{HOST_PRESETS.map((p) => <Btn key={p.l} small onClick={() => setNeeds(p.v)}>{p.l}</Btn>)}</div>
      </>}
      stats={<>
        <Stat label="Start with" value={top.name} tone="ok" />
        <Stat label="Server work for you" value={['', 'Almost none', 'Low', 'Medium', 'High', 'High'][top.ops]} tone={top.ops > 3 ? 'warn' : 'ok'} />
        <Stat label="Options left" value={`${ranked.filter((h) => !h.blocked).length} / 5`} />
      </>}
      note="A rule of thumb, not a verdict: price, region and what your team already knows also matter. Pick the simplest option that nothing rules out."
    />
  );
}
