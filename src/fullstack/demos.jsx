import { useState } from 'react';
import { Demo, Seg, Check, Btn, Stat } from '../playbook/ui.jsx';
import { CodeBox, Verdict } from '../security/sx.jsx';
import { buildQuery, IMPLS, UNIT_TESTS, runTest, catches, UI_CHANGES, uiVerdict, REFUND_SRC, REFUND_TESTS, coverage, NEEDS, rankHosts } from './logic.js';

const toggleIn = (arr, id) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

/* ───────────── 1 · ORM basics ───────────── */
function OrmDemo() {
  const [o, setO] = useState({ where: 'published', cols: 'all', sort: false, limit: 0, author: false });
  const set = (k) => (v) => setO((x) => ({ ...x, [k]: v }));
  const q = buildQuery(o);
  return (
    <Demo
      stage={<>
        <CodeBox label="What you write (Prisma)">{q.orm}</CodeBox>
        {q.sql.map((s, i) => <CodeBox key={i} label={`SQL query ${i + 1} the ORM sends (simplified)`}>{s}</CodeBox>)}
        {q.params.length > 0 && <CodeBox label="Bound parameters: sent separately, so no SQL injection" tone="ok">{JSON.stringify(q.params)}</CodeBox>}
        <CodeBox label={`What you get back: ${q.result.length} plain object${q.result.length === 1 ? '' : 's'}`}>{q.result.map((r) => JSON.stringify(r)).join('\n') || '[]'}</CodeBox>
      </>}
      controls={<>
        <Seg label="Filter" value={o.where} onChange={set('where')} options={[{ v: 'all', l: 'None' }, { v: 'published', l: 'Published' }, { v: 'popular', l: '100+ views' }]} />
        <Seg label="Columns" value={o.cols} onChange={set('cols')} options={[{ v: 'all', l: 'All' }, { v: 'title', l: 'Only title' }]} />
        <Seg label="Limit" value={o.limit} onChange={set('limit')} options={[{ v: 0, l: 'None' }, { v: 2, l: '2' }, { v: 3, l: '3' }]} />
        <Check label="Sort by views" checked={o.sort} onChange={set('sort')} />
        <Check label="Load the author too" checked={o.author} onChange={set('author')} hint="Follow the relation to another table." />
      </>}
      stats={<>
        <Stat label="SQL queries" value={q.sql.length} />
        <Stat label="Rows returned" value={q.result.length} />
        <Stat label="Limit set?" value={o.limit ? 'Yes' : 'No'} tone={o.limit ? 'ok' : 'warn'} sub={o.limit ? undefined : 'fine for 5 rows, not for 5 million'} />
      </>}
      note="Every option you change on the ORM call changes the SQL. If you cannot predict the SQL, turn on query logging and look."
    />
  );
}

/* ───────────── 2 · Unit tests ───────────── */
function UnitDemo() {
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

/* ───────────── 3 · Component tests ───────────── */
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
function ComponentDemo() {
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

/* ───────────── 4 · Coverage ───────────── */
function CoverageDemo() {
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
/* ───────────── 5 · Where to deploy ───────────── */
const HOST_PRESETS = [
  { l: 'Marketing site', v: [] },
  { l: 'Typical web app', v: ['server'] },
  { l: 'Chat app', v: ['server', 'live'] },
  { l: 'Video converter', v: ['server', 'long', 'custom', 'spiky'] },
];
function HostingDemo() {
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

export const FS_DEMOS = {
  'orm-basics': OrmDemo,
  'unit-testing': UnitDemo,
  'component-testing': ComponentDemo,
  coverage: CoverageDemo,
  'where-to-deploy': HostingDemo,
};
