import { useEffect, useMemo, useRef, useState } from 'react';
import Shell from '../learn/Shell.jsx';
import { Sec, Prose, Bullets, Table, Followups, Callout, Related, rich } from '../learn/parts.jsx';
import { Quiz } from '../playbook/kit.jsx';
import { useNav } from '../nav/NavContext.jsx';
import { PROBLEM_LABS } from '../labs/design.jsx';
import JavaCode, { JAVA } from '../labs/JavaCode.jsx';
import { PROBLEMS, PROBLEM_GROUPS } from './content.js';

function Diagram({ arch }) {
  const [pi, setPi] = useState(0);
  const [si, setSi] = useState(0);
  const [auto, setAuto] = useState(false);
  const path = arch.paths[pi];
  const step = path.steps[si];
  const timer = useRef(null);
  useEffect(() => { setSi(0); setAuto(false); }, [pi, arch]);
  useEffect(() => {
    if (!auto) return undefined;
    timer.current = setInterval(() => setSi((s) => { if (s >= path.steps.length - 1) { setAuto(false); return s; } return s + 1; }), 2600);
    return () => clearInterval(timer.current);
  }, [auto, path]);
  const hot = new Set(step.nodes);
  return (
    <div>
      <div className="ln-diagram" role="img" aria-label="Architecture diagram">
        {arch.tiers.map((t, ti) => (
          <div key={t.n}>
            {ti > 0 && <div className="ln-arrow" aria-hidden="true">↓</div>}
            <div className="ln-tier">
              <small>{t.n}</small>
              <div className="ln-nodes">
                {t.nodes.map(([id, label, sub]) => <div key={id} className={`ln-node ${hot.has(id) ? 'hot' : hot.size ? 'dim' : ''}`}>{label}{sub && <small>{sub}</small>}</div>)}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="ln-paths" role="tablist" aria-label="Request flows">
        {arch.paths.map((p, i) => <button key={p.name} role="tab" aria-selected={i === pi} className={i === pi ? 'on' : ''} onClick={() => setPi(i)}>{p.name}</button>)}
      </div>
      <div className="ln-stepper">
        <div className="ln-step-text" aria-live="polite"><b>Step {si + 1}.</b> {rich(step.text)}</div>
        <div className="ln-step-ctl">
          <button onClick={() => setSi((s) => Math.max(0, s - 1))} disabled={si === 0}>← Back</button>
          <button onClick={() => setSi((s) => Math.min(path.steps.length - 1, s + 1))} disabled={si === path.steps.length - 1}>Next →</button>
          <button onClick={() => { if (si >= path.steps.length - 1) setSi(0); setAuto((a) => !a); }}>{auto ? '⏸ Pause' : '▶ Auto-play'}</button>
          <span>{si + 1} / {path.steps.length}</span>
        </div>
      </div>
    </div>
  );
}

function Deep({ d, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="pr-deep">
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open}>{d.t}<i aria-hidden="true">{open ? '−' : '+'}</i></button>
      {open && (
        <div className="body">
          <Prose items={d.body} />
          {d.options && <Table head={['Option', 'Pros', 'Cons']} rows={d.options} className="wrapfirst" />}
          {d.pick && <div className="pr-pick"><b>What I would pick.</b> {rich(d.pick)}</div>}
        </div>
      )}
    </div>
  );
}

function Problem({ p, ctx }) {
  const nav = useNav();
  const [labTitle, Lab] = PROBLEM_LABS[p.id] || [];
  return (
    <>
      <section className="pbl-callout">
        <b>🎤 The interview prompt</b>
        <p>{rich(p.prompt)}</p>
        <div className="ln-meta"><span className="ln-chip hot">{p.freq}</span><span className="ln-chip">Typical level: {p.level}</span><span className="ln-chip">~{p.minutes} min round</span></div>
      </section>

      <Sec icon="❓" title="1. Requirements">
        <div className="ln-cols">
          <div className="ln-card"><h4>Functional</h4><Bullets items={p.req.functional} className="tight" /></div>
          <div className="ln-card"><h4>Non-functional</h4><Bullets items={p.req.nonfunctional} className="tight" /></div>
          <div className="ln-card"><h4>Out of scope (say it out loud)</h4><Bullets items={p.req.out} className="tight" /></div>
        </div>
      </Sec>

      <Sec icon="🧮" title="2. Scale estimates">
        <Bullets items={p.estimate.assume} className="tight" />
        <div style={{ height: 10 }} />
        <Table head={['Quantity', 'Estimate', 'How']} rows={p.estimate.rows} className="wrapfirst" />
        <div style={{ height: 10 }} />
        <Callout tone="good" title="What the numbers tell us">{rich(p.estimate.takeaway)}</Callout>
        <p className="ln-related"><button className="link" onClick={() => nav.go('interview', 'estimate')}>Open the estimation calculator →</button></p>
      </Sec>

      <Sec icon="🔌" title="3. API">
        <div className="pr-api">
          {p.api.map((a, i) => (
            <div key={i}><span className={`m ${a.m}`}>{a.m}</span><code>{a.p}</code><p>{rich(a.d)}</p></div>
          ))}
        </div>
      </Sec>

      <Sec icon="🗄️" title="4. Data model">
        <div className="ln-cols">
          {p.data.map((d) => (
            <div className="ln-card" key={d.name}><h4>{d.name} <small>· {d.store}</small></h4><p><code>{d.fields}</code></p><p>{rich(d.why)}</p></div>
          ))}
        </div>
      </Sec>

      <Sec icon="🗺️" title="5. High-level design">
        <Prose items={[p.arch.intro]} />
        <Diagram arch={p.arch} />
      </Sec>

      {Lab && <Sec icon="🎮" title={`Lab: ${labTitle}`}><div className="pbl-demo"><Lab /></div>{JAVA[p.id] && <><div style={{ height: 12 }} /><JavaCode id={p.id} intro="The core of a single scheduler node: a heap, one timer thread that sleeps exactly as long as needed, and a worker pool." /></>}</Sec>}

      <Sec icon="🔬" title="6. Deep dives">
        {p.deep.map((d, i) => <Deep key={d.t} d={d} defaultOpen={i === 0} />)}
      </Sec>

      <Sec icon="💥" title="7. What breaks, and the fix">
        <Table head={['Failure', 'Impact', 'Mitigation']} rows={p.failures} className="wrapfirst" />
      </Sec>

      <Sec icon="⚖️" title="8. Trade-offs you should state">
        <Table head={['We chose', 'Over', 'Because']} rows={p.tradeoffs} className="wrapfirst" />
      </Sec>

      <Sec icon="📈" title="9. How it evolves with scale">
        <div className="pr-evo">{p.evolve.map(([k, v]) => <div key={k}><b>{k}</b><p>{rich(v)}</p></div>)}</div>
      </Sec>

      <Sec icon="🎙️" title="10. Your 3-minute answer">
        <div className="pr-answer">{p.answer.map((t, i) => <p key={i}>{rich(t)}</p>)}</div>
        <div style={{ height: 12 }} />
        <Callout tone="warn" title="Common mistakes"><Bullets items={p.mistakes} className="tight" /></Callout>
      </Sec>

      <Sec icon="🔁" title="Follow-up questions to rehearse">
        <Followups items={p.followups} />
      </Sec>

      <Sec icon="🧠" title="Quick check">
        <Quiz key={p.id} lesson={p} passed={ctx.done.includes(p.id)} onPass={ctx.markDone} />
      </Sec>
      <Related items={p.related} onGo={nav.go} />
    </>
  );
}

export default function Problems() {
  const groups = useMemo(() => PROBLEM_GROUPS.map((g) => ({ ...g, items: PROBLEMS.filter((p) => p.cat === g.id) })), []);
  return (
    <Shell
      ep="problems" param="q" storeKey="scalelab.problems.done" groups={groups}
      eyebrow="🧩 Design problems"
      heading={`${PROBLEMS.length} classic system-design interview problems, solved the way you should answer them`}
      intro="Every problem follows the same seven-step structure interviewers expect: requirements, estimates, API, data model, high-level design, deep dives and trade-offs. Step through the request flows, study what breaks, then rehearse the follow-ups."
      render={(p, ctx) => <Problem p={p} ctx={ctx} />}
    />
  );
}
