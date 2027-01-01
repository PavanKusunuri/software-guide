import { useState } from 'react';
import { motion } from 'framer-motion';
import { Badge, Chapter, EVIDENCE, Slider, Sources, useStudy } from './ui.jsx';
import { shuffled } from '../shuffled.js';

export function Numbers() {
  const { numbers } = useStudy();
  return (
    <div className="ck-numbers">
      {numbers.map((n) => (
        <article key={n.label} className="panel">
          <b>{n.value}</b>
          <span className="ck-num-label">{n.label}</span>
          <Badge level={n.level} />
          <Sources keys={n.src} />
        </article>
      ))}
    </div>
  );
}

export function Problem({ onPlay }) {
  const { problem, name } = useStudy();
  return (
    <Chapter as="h1" id="problem" eyebrow={problem.eyebrow} title={problem.title} lead={problem.lead}>
      <Numbers />
      <div className="ck-two">
        <div className="panel"><h3 className="ck-h3">What {name} must do</h3><ul className="ck-list">{problem.needs.map((x) => <li key={x}>{x}</li>)}</ul></div>
        <div className="panel"><h3 className="ck-h3">Why that is hard</h3><ul className="ck-list">{problem.hard.map((x) => <li key={x}>{x}</li>)}</ul></div>
      </div>
      <div className="legend">{Object.keys(EVIDENCE).map((k) => <Badge key={k} level={k} />)}</div>
      {onPlay && <p className="ck-center"><button className="btn primary" onClick={onPlay}>▶ Skip to the playground</button></p>}
    </Chapter>
  );
}

export function Evolution() {
  const { evolution } = useStudy();
  return (
    <Chapter id="story" eyebrow="🕰️ How it grew" title={evolution.title} lead={evolution.lead}>
      <ol className="ck-timeline">
        {evolution.steps.map((e) => (
          <motion.li key={e.when + e.title} initial={{ opacity: 0, x: -16 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: '-40px' }}>
            <span className="ck-when">{e.when}</span>
            <div className="panel">
              <h3>{e.title} <Badge level={e.level} /></h3>
              <p>{e.text}</p>
              <p className="ck-lesson"><b>Lesson:</b> {e.lesson}</p>
              <Sources keys={e.src} />
            </div>
          </motion.li>
        ))}
      </ol>
    </Chapter>
  );
}

export function Choices() {
  const { choices } = useStudy();
  return (
    <Chapter id="choices" eyebrow="⚖️ Decisions" title="What they chose, and what it cost them" lead="Every architecture decision buys something and gives something up.">
      <div className="ck-grid">
        {choices.map((c) => (
          <article key={c.q} className="panel ck-choice">
            <h3>{c.q}</h3>
            <dl>
              <dt>Chose</dt><dd>{c.picked}</dd>
              <dt>Instead of</dt><dd>{c.instead}</dd>
              <dt>Why</dt><dd>{c.why}</dd>
              <dt>The price</dt><dd>{c.cost}</dd>
            </dl>
            <Badge level={c.level} />
            <Sources keys={c.src} />
          </article>
        ))}
      </div>
    </Chapter>
  );
}

export function DataModel() {
  const { data } = useStudy();
  return (
    <Chapter id="data" eyebrow="🗄️ Data" title={data.title} lead={data.lead}>
      <div className="panel ck-scroll" tabIndex={0} role="region" aria-label="Data stores">
        <table className="ck-table">
          <thead><tr><th>Data</th><th>Where it lives</th><th>Found by</th><th>If it is slightly stale</th><th>Evidence</th></tr></thead>
          <tbody>
            {data.rows.map((r) => <tr key={r.what}><th scope="row">{r.what}</th><td>{r.store}</td><td><code>{r.key}</code></td><td>{r.stale}</td><td><Badge level={r.level} /></td></tr>)}
          </tbody>
        </table>
      </div>
      <div className="ck-two">
        <div className="panel"><h3 className="ck-h3">{data.codeTitle} <Badge level={data.codeLevel} /></h3><pre className="ck-code" tabIndex={0}>{data.code}</pre></div>
        <div className="panel"><h3 className="ck-h3">Reading it</h3><ul className="ck-list">{data.notes.map((x) => <li key={x}>{x}</li>)}</ul><Sources keys={data.src} /></div>
      </div>
    </Chapter>
  );
}

export function Failures() {
  const { failures } = useStudy();
  return (
    <Chapter id="failures" eyebrow="🧯 When it broke" title={failures.title} lead={failures.lead}>
      <div className="ck-incidents">
        {failures.items.map((f) => (
          <article key={f.title} className="panel">
            <span className="ck-when">{f.when}</span>
            <h3>{f.title}</h3>
            <Badge level={f.level} />
            <ol>{f.chain.map((x) => <li key={x}>{x}</li>)}</ol>
            <p className="ck-lesson"><b>Lesson:</b> {f.lesson}</p>
            <Sources keys={f.src} />
          </article>
        ))}
      </div>
    </Chapter>
  );
}

export function Estimate() {
  const { estimate } = useStudy();
  const [v, setV] = useState(() => Object.fromEntries(estimate.inputs.map((i) => [i.key, i.start])));
  return (
    <Chapter id="maths" eyebrow="🧮 Do the maths" title="Back-of-the-envelope sizing" lead={estimate.lead}>
      <div className="ck-two">
        <div className="panel">
          <h3 className="ck-h3">Your assumptions <Badge level="model" /></h3>
          {estimate.inputs.map((i) => (
            <Slider key={i.key} label={i.label} min={i.min} max={i.max} step={i.step} value={v[i.key]} text={i.show(v[i.key])} onChange={(x) => setV((p) => ({ ...p, [i.key]: x }))} />
          ))}
        </div>
        <div className="panel">
          <h3 className="ck-h3">What they imply</h3>
          <div className="ck-sums" aria-live="polite">
            {estimate.rows(v).map((r) => <div key={r.label}><span>{r.label}<small>{r.how}</small></span><b>{r.value}</b></div>)}
          </div>
        </div>
      </div>
      <p className="ck-takeaway"><b>So what?</b> {estimate.takeaway}</p>
    </Chapter>
  );
}

function Question({ q }) {
  const [picked, setPicked] = useState(null);
  const [order] = useState(() => shuffled(q.options.length));
  return (
    <article className="panel ck-q">
      <h3>{q.q}</h3>
      <div className="ck-opts">
        {order.map((i) => {
          const o = q.options[i];
          const state = picked == null ? '' : i === q.answer ? 'right' : i === picked ? 'wrong' : 'dim';
          return <button key={o} className={state} disabled={picked != null} onClick={() => setPicked(i)}>{state === 'right' ? '✓ ' : state === 'wrong' ? '✗ ' : ''}{o}</button>;
        })}
      </div>
      <div aria-live="polite">{picked != null && <p><b>{picked === q.answer ? 'Right.' : 'Not quite.'}</b> {q.why} <button className="ck-again" onClick={() => setPicked(null)}>Try again</button></p>}</div>
    </article>
  );
}

export function Quiz() {
  const { quiz } = useStudy();
  return (
    <Chapter id="quiz" eyebrow="🎯 Check yourself" title="Would you make the same call?" lead="The kind of question a system design interviewer asks.">
      <div className="ck-quiz">{quiz.map((q) => <Question key={q.q} q={q} />)}</div>
    </Chapter>
  );
}

export function FieldGuide() {
  const { parts, glossary, name } = useStudy();
  return (
    <Chapter id="guide" eyebrow="📚 Field guide" title="What each component does" lead="The boxes from the playground diagram, one by one.">
      <div className="defs">
        {Object.entries(parts).map(([id, c]) => (
          <article key={id} id={`ck-def-${id}`} className="def ck-def">
            <header><span className="def-icon">{c.icon}</span><div><h3>{c.title}</h3><span className="real">At {name}: {c.real}</span></div></header>
            <dl>
              <dt>What it is</dt><dd>{c.what}</dd>
              <dt>Why it exists <Badge level={c.level} /></dt><dd>{c.why}</dd>
              <dt>How it scales</dt><dd>{c.scale}</dd>
              <dt>Trade-off</dt><dd>{c.tradeoff}</dd>
            </dl>
            <Sources keys={c.src} />
          </article>
        ))}
      </div>
      <h3 className="ck-sub">Glossary</h3>
      <div className="glossary">{glossary.map(([icon, term, text]) => <div key={term} className="gloss"><span>{icon}</span><div><b>{term}</b><p>{text}</p></div></div>)}</div>
    </Chapter>
  );
}

export function Honesty() {
  const { notPublic, assumptions, src, name } = useStudy();
  return (
    <Chapter id="sources" eyebrow="🔎 Fine print" title="What is real here, and what is not">
      <div className="ck-two">
        <div className="panel">
          <h3 className="ck-h3">Not public</h3>
          <ul className="ck-list">{notPublic.map((x) => <li key={x}>{x}</li>)}</ul>
          {assumptions && <><h3 className="ck-h3 ck-gap">Invented for the playground <Badge level="model" /></h3><ul className="ck-list">{assumptions.map((x) => <li key={x}>{x}</li>)}</ul></>}
        </div>
        <div className="panel"><h3 className="ck-h3">Every source used for {name}</h3><Sources keys={Object.keys(src)} /></div>
      </div>
    </Chapter>
  );
}
