import { useMemo, useState } from 'react';
import Shell from '../learn/Shell.jsx';
import { Sec, Prose, Bullets, Followups, Callout, Related, rich } from '../learn/parts.jsx';
import { Quiz, Code } from '../playbook/kit.jsx';
import { useNav } from '../nav/NavContext.jsx';
import { LLD_LABS } from '../labs/lld.jsx';
import JavaCode, { JAVA } from '../labs/JavaCode.jsx';
import { runCode } from './runner.js';
import { Lesson } from '../lessons/LessonSection.jsx';
import { PROBLEMS, GROUPS, METHOD, METHOD_GROUP } from './content.js';

function ClassCard({ c }) {
  return (
    <div className={`lld-class ${c.kind || 'class'}`}>
      <header><small>{c.kind === 'interface' ? '«interface»' : c.kind === 'enum' ? '«enum»' : c.kind === 'abstract' ? '«abstract»' : ''}</small><b>{c.name}</b></header>
      {c.fields?.length > 0 && <ul>{c.fields.map((f) => <li key={f}>{f}</li>)}</ul>}
      {c.methods?.length > 0 && <ul className="m">{c.methods.map((f) => <li key={f}>{f}</li>)}</ul>}
      {c.note && <p>{rich(c.note)}</p>}
    </div>
  );
}

function Playground({ p }) {
  const [tab, setTab] = useState('solution');
  const [sol, setSol] = useState(p.solution);
  const [tests, setTests] = useState(p.tests);
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const run = async () => { setBusy(true); setRes(await runCode(`${sol}\n;\n${tests}`)); setBusy(false); };
  const reset = () => { setSol(p.solution); setTests(p.tests); setRes(null); };
  const pass = res?.checks.filter((c) => c.ok).length || 0;
  const fail = res?.checks.filter((c) => !c.ok) || [];
  return (
    <div className="lld-play">
      <div className="lld-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'solution'} className={tab === 'solution' ? 'on' : ''} onClick={() => setTab('solution')}>solution.js</button>
        <button role="tab" aria-selected={tab === 'tests'} className={tab === 'tests' ? 'on' : ''} onClick={() => setTab('tests')}>tests.js</button>
        <span />
        <button className="btn" onClick={reset}>Reset</button>
        <button className="btn primary" onClick={run} disabled={busy}>{busy ? 'Running…' : '▶ Run'}</button>
      </div>
      <textarea className="lld-editor" spellCheck={false} aria-label={tab === 'solution' ? 'Solution code' : 'Test code'} value={tab === 'solution' ? sol : tests}
        onChange={(e) => (tab === 'solution' ? setSol(e.target.value) : setTests(e.target.value))} rows={Math.min(34, (tab === 'solution' ? sol : tests).split('\n').length + 1)} />
      {res && (
        <div className="lld-out" aria-live="polite">
          {res.error && <pre className="err">{res.error}</pre>}
          {res.checks.length > 0 && <p className={`sum ${fail.length ? 'bad' : 'ok'}`}>{fail.length ? `❌ ${fail.length} failing, ${pass} passing` : `✅ All ${pass} checks pass`}</p>}
          <ul className="checks">{res.checks.map((c, i) => <li key={i} className={c.ok ? 'ok' : 'bad'}>{c.ok ? '✓' : '✗'} {c.name}</li>)}</ul>
          {res.logs.length > 0 && <pre className="logs">{res.logs.join('\n')}</pre>}
        </div>
      )}
    </div>
  );
}

function Problem({ p, ctx }) {
  const nav = useNav();
  const Lab = LLD_LABS[p.id];
  return (
    <>
      <section className="pbl-callout">
        <b>🎤 The prompt</b>
        <p>{rich(p.prompt)}</p>
        <div className="ln-meta"><span className="ln-chip hot">{p.freq}</span><span className="ln-chip">~{p.minutes} min</span><span className="ln-chip">{p.level}</span></div>
      </section>

      <Sec icon="❓" title="1. Clarify requirements">
        <div className="ln-cols">
          <div className="ln-card"><h4>Core requirements</h4><Bullets items={p.req} className="tight" /></div>
          <div className="ln-card"><h4>Ask the interviewer</h4><Bullets items={p.ask} className="tight" /></div>
        </div>
      </Sec>

      {Lab && <Sec icon="🎮" title="See the behaviour first"><div className="pbl-demo"><Lab key={p.id} /></div></Sec>}

      <Sec icon="🧱" title="2. Entities and relationships">
        <div className="lld-classes">{p.classes.map((c) => <ClassCard key={c.name} c={c} />)}</div>
        <div style={{ height: 10 }} />
        <ul className="lld-rel">{p.relations.map((r, i) => <li key={i}>{rich(r)}</li>)}</ul>
      </Sec>

      <Sec icon="🧠" title="3. Key design decisions">
        <div className="ln-cols">
          {p.decisions.map((d) => <div className="ln-card" key={d.t}><h4>{d.t}</h4><p>{rich(d.d)}</p></div>)}
        </div>
        {p.patterns?.length > 0 && <p className="ln-related"><b>Patterns used:</b> {p.patterns.map(([id, label]) => <button key={id} className="link" onClick={() => nav.go('patterns', id)}>{label}</button>)}</p>}
      </Sec>

      {p.before && (
        <Sec icon="🚨" title="4. The code smell (before)">
          <Code code={{ title: p.before.title, lang: 'javascript', src: p.before.src }} />
          <div style={{ height: 8 }} />
          <Callout tone="bad" title="What is wrong"><Bullets items={p.before.issues} className="tight" /></Callout>
        </Sec>
      )}

      <Sec icon="⌨️" title={`${p.before ? '5' : '4'}. ${p.before ? 'The refactor (after): run it' : 'Working code: run and edit it'}`}>
        <Prose items={[p.codeIntro]} />
        <Playground key={p.id} p={p} />
        {JAVA[p.id] && <><div style={{ height: 12 }} /><JavaCode id={p.id} intro="A thread-safe version in Java, compiled and tested in this project. Its class names can differ from the JavaScript above." /></>}
      </Sec>

      <Sec icon="⚖️" title="Complexity and trade-offs">
        <Bullets items={p.tradeoffs} />
      </Sec>

      <Sec icon="🔁" title="Extensions interviewers ask for">
        <Followups items={p.followups} />
        <div style={{ height: 12 }} />
        <Callout tone="warn" title="Common mistakes"><Bullets items={p.mistakes} className="tight" /></Callout>
      </Sec>

      <Sec icon="🧠" title="Quick check">
        <Quiz key={p.id} lesson={p} passed={ctx.done.includes(p.id)} onPass={ctx.markDone} />
      </Sec>
      <Related items={p.related} onGo={nav.go} />
    </>
  );
}

export default function Lld() {
  const groups = useMemo(() => [{ ...METHOD_GROUP, items: METHOD }, ...GROUPS.map((g) => ({ ...g, items: PROBLEMS.filter((p) => p.cat === g.id) }))], []);
  return (
    <Shell
      ep="lld" param="k" storeKey="scalelab.lld.done" groups={groups}
      eyebrow="⌨️ Machine coding & OOP"
      heading={`${PROBLEMS.length} low-level design problems with code you can run in the browser`}
      intro="The machine-coding round, practised properly: clarify requirements, draw the entities, justify the design, then run and edit working code against tests. Includes SOLID refactors (before and after) and concurrency problems."
      render={(p, ctx) => (p.solution ? <Problem p={p} ctx={ctx} /> : <Lesson l={p} ctx={ctx} />)}
    />
  );
}
