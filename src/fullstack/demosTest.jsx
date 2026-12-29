import { useState } from 'react';
import { Demo, Seg, Check, Btn, Stat, Slider, Meter, fmtMs } from '../playbook/ui.jsx';
import { CodeBox, Verdict } from '../security/sx.jsx';
import { IMPLS, UNIT_TESTS, runTest, catches, doublesModel, pyramid, UI_CHANGES, uiVerdict, REFUND_SRC, REFUND_TESTS, coverage } from './logic.js';

const pct = (v) => `${Math.round(v * 100)}%`;
const toggleIn = (arr, id) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

/* ───────────── 05 · Unit tests ───────────── */
export function UnitDemo() {
  const [impl, setImpl] = useState('edge');
  const [on, setOn] = useState(['typical', 'large']);
  const code = IMPLS.find((i) => i.id === impl);
  const tests = UNIT_TESTS.filter((t) => on.includes(t.id));
  const results = tests.map((t) => runTest(t, code));
  const failed = results.filter((r) => !r.pass);
  const bugs = IMPLS.filter((i) => i.id !== 'good');
  const caught = bugs.filter((b) => catches(b, tests)).length;
  return (
    <Demo
      stage={<>
        <CodeBox label="Code under test: 10% off when you buy 10 or more" tone={impl === 'good' ? '' : 'bad'}>{`function totalPrice(qty, unitPrice) {\n  ${impl === 'guard' ? code.line : "if (qty < 0) throw new Error('qty must be positive');"}\n  let total = qty * unitPrice;\n  ${['edge', 'rate'].includes(impl) ? code.line : 'if (qty >= 10) total *= 0.9;'}\n  ${impl === 'round' ? code.line : 'return Math.round(total * 100) / 100;'}\n}`}</CodeBox>
        <ul className="sx-outcomes">
          {results.map((r) => (
            <li key={r.id} className={r.pass ? 'safe' : 'hit'}>
              <span className="sx-badge">{r.pass ? 'PASS' : 'FAIL'}</span>
              <div><b>{r.name}</b><small>totalPrice({r.args.join(', ')}) → expected {String(r.want)}, got {String(r.got)}</small></div>
            </li>
          ))}
        </ul>
        {!tests.length ? <Verdict tone="warn">No tests selected. A suite with no tests always passes.</Verdict>
          : failed.length ? <Verdict tone="bad">✘ {failed.length} failed. {impl === 'good' ? '' : 'The bug was caught before anyone else saw it.'}</Verdict>
            : impl === 'good' ? <Verdict tone="ok">✔ All green, and the code is correct.</Verdict>
              : <Verdict tone="bad">😱 All green, but the code is wrong. No test looks where the bug is.</Verdict>}
      </>}
      controls={<>
        <Seg label="Which version of the code?" value={impl} onChange={setImpl} options={IMPLS.map((i) => ({ v: i.id, l: i.name }))} />
        <h4 className="pb-h4">Tests in your suite</h4>
        {UNIT_TESTS.map((t) => <Check key={t.id} label={t.name} checked={on.includes(t.id)} onChange={() => setOn((x) => toggleIn(x, t.id))} />)}
      </>}
      stats={<>
        <Stat label="Tests passing" value={`${results.length - failed.length} / ${results.length}`} tone={failed.length ? 'bad' : 'ok'} />
        <Stat label="Known bugs this suite catches" value={`${caught} / ${bugs.length}`} tone={caught === bugs.length ? 'ok' : caught ? 'warn' : 'bad'} />
      </>}
      note="These tests really run in your browser against the version you chose. Breaking code on purpose to see if a test notices is called mutation testing."
    />
  );
}

/* ───────────── 06 · Test doubles ───────────── */
export function DoublesDemo() {
  const [o, setO] = useState({ db: 'real', email: 'real', clock: 'real', broken: false });
  const set = (k) => (v) => setO((x) => ({ ...x, [k]: v }));
  const m = doublesModel(o);
  const suite = 200;
  const alarm = 1 - (1 - m.flaky) ** suite;
  const opts = [{ v: 'real', l: 'Real' }, { v: 'fake', l: 'Fake' }];
  return (
    <Demo
      stage={<>
        <div className="fs-cards">
          <div className="pb-card slim"><b>🗄️ Database</b><small className="pb-dim">{o.db === 'real' ? 'A real test database. Slower, but it checks your SQL and constraints.' : 'An in-memory Map. Fast, but accepts anything you save.'}</small></div>
          <div className={`pb-card slim ${o.email === 'real' ? 'danger' : ''}`}><b>📧 Email provider</b><small className="pb-dim">{o.email === 'real' ? 'A network call to someone else’s server. Slow, sometimes down, and it sends real email.' : 'A fake that records what would have been sent.'}</small></div>
          <div className={`pb-card slim ${o.clock === 'real' ? 'danger' : ''}`}><b>🕐 Clock</b><small className="pb-dim">{o.clock === 'real' ? 'The result depends on when the test runs, such as just before midnight.' : 'Frozen at 1 Jan, 12:00. Same result every time.'}</small></div>
        </div>
        <Meter label={`Chance that a suite of ${suite} such tests fails for no real reason`} right={pct(alarm)} value={alarm} tone={alarm > 0.3 ? 'bad' : alarm > 0.05 ? 'warn' : 'ok'} />
        {m.missed && <Verdict tone="bad">😱 The provider renamed a field. Your fake still accepts the old one, so tests pass while production sign-ups fail. A few tests against the provider’s sandbox would catch this.</Verdict>}
        {m.caught && <Verdict tone="ok">✔ The real call failed, so you found the provider’s change.</Verdict>}
        {!o.broken && (o.db === 'real' && o.email === 'fake' && o.clock === 'fake'
          ? <Verdict tone="ok">✔ A common sweet spot: fake what you do not control, keep your own database real in integration tests.</Verdict>
          : o.db === 'fake' && o.email === 'fake' && o.clock === 'fake' ? <Verdict tone="info">Fast and fully repeatable: a true unit test. Remember that it proves nothing about your SQL.</Verdict>
            : <Verdict tone="warn">This test depends on things you do not control. Which ones should be faked?</Verdict>)}
      </>}
      controls={<>
        <Seg label="Database" value={o.db} onChange={set('db')} options={opts} />
        <Seg label="Email provider" value={o.email} onChange={set('email')} options={opts} />
        <Seg label="Clock" value={o.clock} onChange={set('clock')} options={opts} />
        <Check label="Provider changes its API" checked={o.broken} onChange={set('broken')} hint="“to” becomes “recipient”." />
      </>}
      stats={<>
        <Stat label="Time per test" value={fmtMs(m.ms)} tone={m.ms > 200 ? 'bad' : m.ms > 20 ? 'warn' : 'ok'} />
        <Stat label={`Time for ${suite} tests`} value={fmtMs(m.ms * suite)} tone={m.ms > 200 ? 'bad' : 'ok'} />
        <Stat label="Real emails sent" value={m.sent * suite} tone={m.sent ? 'bad' : 'ok'} />
      </>}
      note="Timings and failure rates are illustrative. The shape is what matters: tiny failure rates add up fast across a large suite."
    />
  );
}

/* ───────────── 07 · Pyramid ───────────── */
const SHAPES = { pyramid: { unit: 400, integ: 60, e2e: 8 }, cone: { unit: 20, integ: 10, e2e: 150 }, unitOnly: { unit: 600, integ: 0, e2e: 0 } };
export function PyramidDemo() {
  const [n, setN] = useState(SHAPES.cone);
  const set = (k) => (v) => setN((x) => ({ ...x, [k]: v }));
  const m = pyramid(n);
  const bar = (v) => ({ width: `${Math.max(6, Math.min(100, Math.sqrt(v / 600) * 100))}%` });
  return (
    <Demo
      stage={<>
        <div className="fs-pyramid">
          <div className="e2e" style={bar(n.e2e)}><b>{n.e2e}</b></div><small>end-to-end: a real browser drives the whole app</small>
          <div className="integ" style={bar(n.integ)}><b>{n.integ}</b></div><small>integration: API route + real test database</small>
          <div className="unit" style={bar(n.unit)}><b>{n.unit}</b></div><small>unit: one function, no network</small>
        </div>
        <Meter label="Logic bugs caught" right={pct(m.logic)} value={m.logic} tone={m.logic > 0.8 ? 'ok' : 'warn'} />
        <Meter label="Wiring bugs caught (wrong SQL, wrong JSON shape)" right={pct(m.wiring)} value={m.wiring} tone={m.wiring > 0.8 ? 'ok' : m.wiring > 0.4 ? 'warn' : 'bad'} />
        <Meter label="Broken user journeys caught" right={pct(m.journey)} value={m.journey} tone={m.journey > 0.7 ? 'ok' : m.journey > 0.4 ? 'warn' : 'bad'} />
      </>}
      controls={<>
        <div className="pb-row">
          <Btn small onClick={() => setN(SHAPES.pyramid)}>Pyramid</Btn>
          <Btn small onClick={() => setN(SHAPES.cone)}>Ice-cream cone</Btn>
          <Btn small onClick={() => setN(SHAPES.unitOnly)}>Unit only</Btn>
        </div>
        <Slider label="Unit tests" value={n.unit} onChange={set('unit')} min={0} max={600} step={10} />
        <Slider label="Integration tests" value={n.integ} onChange={set('integ')} min={0} max={200} step={5} />
        <Slider label="End-to-end tests" value={n.e2e} onChange={set('e2e')} min={0} max={150} step={1} />
      </>}
      stats={<>
        <Stat label="Wait on every push" value={m.seconds < 60 ? `${Math.round(m.seconds)} s` : `${(m.seconds / 60).toFixed(1)} min`} tone={m.seconds > 300 ? 'bad' : m.seconds > 90 ? 'warn' : 'ok'} sub="4 parallel workers" />
        <Stat label="False alarms" value={pct(m.falseAlarm)} tone={m.falseAlarm > 0.25 ? 'bad' : m.falseAlarm > 0.1 ? 'warn' : 'ok'} sub="runs that fail with no bug" />
      </>}
      note="An illustrative model. Real numbers vary, but the trade-off does not: higher tests see more of the system and cost more time and stability."
    />
  );
}

/* ───────────── 08 · Component tests ───────────── */
const SELECTORS = [
  { id: 'css', name: 'CSS class', code: "container.querySelector('.btn-primary')" },
  { id: 'testid', name: 'Test id', code: "screen.getByTestId('signup')" },
  { id: 'role', name: 'Role + name', code: "screen.getByRole('button', { name: /sign up/i })" },
];
const UI_V = {
  right: ['safe', 'PASS', 'Correct: nothing is broken.'],
  caught: ['safe', 'CAUGHT', 'The test failed, and it should have.'],
  alarm: ['warn', 'FALSE ALARM', 'The test failed, but users notice nothing wrong.'],
  missed: ['hit', 'MISSED', 'The test passed, but some users can no longer sign up.'],
};
export function ComponentDemo() {
  const [cid, setCid] = useState('class');
  const change = UI_CHANGES.find((c) => c.id === cid);
  const score = (s, v) => UI_CHANGES.filter((c) => uiVerdict(c, s) === v).length;
  return (
    <Demo
      stage={<>
        <CodeBox label="What the component renders now" tone={change.bug ? 'bad' : ''}>{change.html}</CodeBox>
        <p className="pb-hintline">The same test, “clicking sign up submits the form”, written with three ways to find the button:</p>
        <ul className="sx-outcomes">
          {SELECTORS.map((s) => {
            const [cls, badge, why] = UI_V[uiVerdict(change, s.id)];
            return <li key={s.id} className={cls}><span className="sx-badge">{badge}</span><div><b>{s.name}</b> <code className="small">{s.code}</code><small>{why}</small></div></li>;
          })}
        </ul>
      </>}
      controls={<Seg label="What changed in the component?" value={cid} onChange={setCid} options={UI_CHANGES.map((c) => ({ v: c.id, l: c.name }))} />}
      stats={SELECTORS.map((s) => (
        <Stat key={s.id} label={s.name} value={`${score(s.id, 'missed')} missed`} sub={`${score(s.id, 'alarm')} false alarm across all changes`} tone={score(s.id, 'missed') ? 'bad' : 'ok'} />
      ))}
      note="Finding elements by role checks accessibility for free: if the test cannot find the button by name, a screen reader user probably cannot either."
    />
  );
}

/* ───────────── 09 · Coverage ───────────── */
export function CoverageDemo() {
  const [on, setOn] = useState(['a']);
  const [asserts, setAsserts] = useState(true);
  const [bug, setBug] = useState(true);
  const tests = REFUND_TESTS.filter((t) => on.includes(t.id));
  const c = coverage(tests, asserts, bug);
  const src = REFUND_SRC.map((l, i) => (i === 3 && bug ? l.replace('ok = false', 'ok = true') : l));
  const branches = { 2: ['paid', '!paid'], 3: ['old', '!old'] };
  return (
    <Demo
      stage={<>
        <div className="fs-cov" role="table" aria-label="Coverage by line">
          {src.map((l, i) => {
            const b = branches[i];
            const hit = b ? b.filter((x) => c.br.has(x)).length : 0;
            const cls = !tests.length ? 'none' : b && hit < 2 ? 'part' : 'full';
            return <div key={i} className={cls} role="row"><i role="cell">{i + 1}</i><code role="cell">{l}</code><small role="cell">{b ? `${hit}/2 branches` : ''}</small></div>;
          })}
        </div>
        {bug && (c.failed
          ? <Verdict tone="ok">✔ Bug caught: the test “paid, 60 days old” expected false and got true.</Verdict>
          : <Verdict tone="bad">😱 {c.line}% line coverage{c.branch === 100 ? ' and 100% branch coverage' : ''}, and nobody noticed that line 4 lets people refund old orders.</Verdict>)}
        {!bug && <Verdict tone="ok">✔ The code is correct and the suite is green.</Verdict>}
      </>}
      controls={<>
        <h4 className="pb-h4">Tests</h4>
        {REFUND_TESTS.map((t) => <Check key={t.id} label={t.name} checked={on.includes(t.id)} onChange={() => setOn((x) => toggleIn(x, t.id))} />)}
        <Check label="Tests contain assertions" checked={asserts} onChange={setAsserts} hint="Off: tests call the function but never check the answer." />
        <Check label="Bug on line 4" checked={bug} onChange={setBug} hint="Old orders should not be refundable." />
      </>}
      stats={<>
        <Stat label="Line coverage" value={`${c.line}%`} tone={c.line === 100 ? 'ok' : 'warn'} />
        <Stat label="Branch coverage" value={`${c.branch}%`} tone={c.branch === 100 ? 'ok' : 'warn'} />
        <Stat label="Failing tests" value={c.failed} sub={bug ? 'there is a real bug' : 'no bug'} tone={bug ? (c.failed ? 'ok' : 'bad') : 'ok'} />
      </>}
      note="Coverage tells you which code no test has run. It cannot tell you that the code which did run gave the right answer."
    />
  );
}
