// The chapter layouts both case studies use. All words and numbers come from each case's chapters.js.
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Badge, Sources, Chapter, Panel, Prose, Tabs, Table, Flow, Sums, bold, jumpTo } from './ui.jsx';

export function Problem({ id, eyebrow, title, lead, playgroundId, note, headlines, story, actors, must, be, children }) {
  return (
    <Chapter id={id} eyebrow={eyebrow} title={title} lead={lead}>
      <div className="dc-intro">
        <div className="legend">{['documented', 'reported', 'general', 'model'].map((l) => <Badge key={l} level={l} />)}</div>
        <p>{bold(note)}</p>
        <button className="btn primary" onClick={() => jumpTo(playgroundId)}>🎮 Skip to the simulator</button>
      </div>

      <div className="dc-headlines">
        {headlines.map((h) => (
          <div key={h.value} className="panel">
            <b>{h.value}</b>
            <span>{h.label}</span>
            <Badge level={h.level} />
            <Sources keys={[h.src]} />
          </div>
        ))}
      </div>

      <Panel title="Why this is harder than it looks">
        <Prose paras={story} />
      </Panel>

      <Panel title={actors.title} level={actors.level}>
        <Flow id={`${id}-actors`} height={actors.height} label={actors.label} nodes={actors.nodes} edges={actors.edges} />
        <p className="dc-blurb">{bold(actors.note)}</p>
        <Sources keys={actors.src} />
      </Panel>

      <div className="dc-two">
        <Panel title="It must do"><ul className="dc-list">{must.map((r) => <li key={r}>{bold(r)}</li>)}</ul></Panel>
        <Panel title="It must be"><ul className="dc-list">{be.map((r) => <li key={r}>{bold(r)}</li>)}</ul></Panel>
      </div>

      {children}
    </Chapter>
  );
}

export function Story({ id, eyebrow, title, lead, stages, pains, onRun }) {
  const [sid, setSid] = useState(stages[0].id);
  const s = stages.find((x) => x.id === sid);
  return (
    <Chapter id={id} eyebrow={eyebrow} title={title} lead={lead}>
      <Tabs label="Snapshots of the architecture" value={sid} onChange={setSid} tabs={stages.map((x) => [x.id, x.label])} />
      <motion.div key={sid} className="panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="dc-head"><h3 className="dc-h3">{s.title}</h3><Badge level={s.level} /></div>
        <Flow id={`${id}-${sid}`} label={s.title} height={s.height} nodes={s.nodes} edges={s.edges} />
        <Prose paras={s.text} />
        <p className="dc-lesson">💡 {s.lesson}</p>
        {s.note && <p className="dc-note">{s.note}</p>}
        <Sources keys={s.src} />
      </motion.div>

      <h3 className="dc-sub">What broke, and what each fix cost</h3>
      <div className="dc-cards two">
        {pains.map((p, i) => (
          <motion.article key={p.title} className="panel" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ delay: (i % 2) * 0.08 }}>
            <header className="dc-cardhead"><span className="def-icon">{p.icon}</span><div><h3>{p.title}</h3><Badge level={p.level} /></div></header>
            <dl className="dc-dl">
              <dt>The pain</dt><dd>{p.pain}</dd>
              <dt>The fix</dt><dd>{p.fix}</dd>
              <dt>The price</dt><dd>{p.price}</dd>
            </dl>
            {p.run && <button className="btn small" onClick={() => onRun(p.run)}>🧪 Feel it in the simulator ↑</button>}
            <Sources keys={p.src} />
          </motion.article>
        ))}
      </div>
    </Chapter>
  );
}

export function Choices({ id, eyebrow, title, lead, choices, children }) {
  return (
    <Chapter id={id} eyebrow={eyebrow} title={title} lead={lead}>
      <div className="dc-cards three">
        {choices.map((c, i) => (
          <motion.article key={c.pick} className="panel" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 3) * 0.07 }}>
            <header className="dc-cardhead"><span className="def-icon">{c.icon}</span><div><h3>{c.pick}</h3><Badge level={c.level} /></div></header>
            <dl className="dc-dl">
              <dt>The job</dt><dd>{c.job}</dd>
              <dt>Why this</dt><dd>{c.why}</dd>
              <dt>What you give up</dt><dd>{c.give}</dd>
              <dt>Alternative</dt><dd>{c.alt}</dd>
            </dl>
            <Sources keys={c.src} />
          </motion.article>
        ))}
      </div>
      {children}
    </Chapter>
  );
}

export function Data({ id, eyebrow, title, lead, intro, inventory, stores, children }) {
  return (
    <Chapter id={id} eyebrow={eyebrow} title={title} lead={lead}>
      <Panel title="Start from the data, not the database">
        <Prose paras={intro} />
      </Panel>
      <Panel title="What is stored, where, and for how long">
        <Table head={inventory.head} rows={inventory.rows.map((r) => [...r.slice(0, -1), <Badge key="b" level={r[r.length - 1]} />])} />
      </Panel>
      {children}
      <h3 className="dc-sub">Each store, explained</h3>
      <div className="dc-cards two">
        {stores.map((s) => (
          <article key={s.title} className="panel">
            <div className="dc-head"><h3 className="dc-h3">{s.icon} {s.title}</h3><Badge level={s.level} /></div>
            <Prose paras={s.text} />
            {s.code && <pre className="dc-code">{s.code}</pre>}
            <Sources keys={s.src} />
          </article>
        ))}
      </div>
    </Chapter>
  );
}

export function Infra({ id, eyebrow, title, lead, layers, facts, children }) {
  const [on, setOn] = useState(0);
  const layer = layers[on];
  return (
    <Chapter id={id} eyebrow={eyebrow} title={title} lead={lead}>
      <div className="dc-infra">
        <div className="dc-layers">
          {layers.map((l, i) => (
            <button key={l.name} className={`dc-layer ${i === on ? 'on' : ''}`} onClick={() => setOn(i)} aria-pressed={i === on}>
              <span>{l.icon}</span><span><b>{l.name}</b><small>{l.short}</small></span>
            </button>
          ))}
        </div>
        <motion.div key={on} className="panel" initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }}>
          <div className="dc-head"><h3 className="dc-h3">{layer.icon} {layer.name}</h3><Badge level={layer.level} /></div>
          <dl className="dc-dl">
            <dt>What runs here</dt><dd>{layer.runs}</dd>
            <dt>How it scales</dt><dd>{layer.scale}</dd>
            <dt>When it fails</dt><dd>{layer.fail}</dd>
            <dt>Watch this number</dt><dd>{layer.metric}</dd>
          </dl>
          <Sources keys={layer.src} />
        </motion.div>
      </div>
      {children}
      <div className="dc-cards three">
        {facts.map((f) => (
          <article key={f.title} className="panel">
            <div className="dc-head"><h3 className="dc-h3">{f.title}</h3><Badge level={f.level} /></div>
            <p className="dc-blurb">{f.text}</p>
            <Sources keys={f.src} />
          </article>
        ))}
      </div>
    </Chapter>
  );
}

export function Failure({ id, eyebrow, title, lead, playgroundId, drills, table, incidents, rules, closing, onRun }) {
  return (
    <Chapter id={id} eyebrow={eyebrow} title={title} lead={lead}>
      <div className="dc-cards three">
        {drills.map((d) => (
          <article key={d.title} className="panel dc-drill">
            <span className="def-icon">{d.icon}</span>
            <h3>{d.title}</h3>
            <p><b>Impact:</b> {d.impact}</p>
            <p><b>Defence:</b> {d.defence}</p>
            <div className="dc-actions">
              <button className="btn small danger" onClick={() => onRun(d.run)}>💥 Break it ↑</button>
              <button className="btn small primary" onClick={() => onRun(d.run, d.fix)}>🩹 {d.fix.label} ↑</button>
            </div>
          </article>
        ))}
      </div>
      <p className="dc-note dc-center">Each drill loads a scenario into <button className="dc-link" onClick={() => jumpTo(playgroundId)}>the simulator</button> and scrolls you there. Break it and try the controls yourself, or apply the fix.</p>

      <Panel title="📋 The playbook" level="general">
        <Table head={['What fails', 'What users see', 'What protects them', 'How it recovers']} rows={table} />
      </Panel>

      <Panel title="🧱 Rules that keep a failure small" level="general">
        <ol className="dc-list">{rules.map((r) => <li key={r}>{bold(r)}</li>)}</ol>
      </Panel>

      <h3 className="dc-sub">📓 Real incidents</h3>
      <div className="dc-cards two">
        {incidents.map((x) => (
          <article key={x.title} className="panel">
            <span className="def-icon">{x.icon}</span>
            <small className="dc-when">{x.when}</small>
            <h3 className="dc-h3">{x.title}</h3>
            <Badge level={x.level} />
            <Prose paras={x.text} />
            <p className="dc-lesson">💡 {x.lesson}</p>
            <Sources keys={x.src} />
          </article>
        ))}
      </div>
      {closing && <p className="dc-note dc-center">{closing}</p>}
    </Chapter>
  );
}

/* inputs: [key, label, min, max, step, format]; levers: [key, label, effect, price]
   compute(values, on) returns { lines: [[label, amount]], facts: [[value, caption]] } */
export function Cost({ id, eyebrow, title, lead, defaults, inputs, levers, compute, money, assumptions, takeaways }) {
  const [v, setV] = useState(defaults);
  const [on, setOn] = useState({});
  const result = compute(v, on);
  const base = compute(v, {});
  const total = result.lines.reduce((n, [, a]) => n + a, 0);
  const baseTotal = base.lines.reduce((n, [, a]) => n + a, 0);
  const top = Math.max(1, ...base.lines.map(([, a]) => a), ...result.lines.map(([, a]) => a));
  const saved = baseTotal - total;
  return (
    <Chapter id={id} eyebrow={eyebrow} title={title} lead={lead}>
      <Panel title="🧮 Cost lab" level="model">
        <div className="dc-two">
          <div>
            {inputs.map(([key, label, min, max, step, fmt]) => (
              <label key={key} className="dc-range">
                <span>{label} <b>{fmt ? fmt(v[key]) : v[key]}</b></span>
                <input type="range" min={min} max={max} step={step} value={v[key]} aria-label={label} onChange={(e) => setV((s) => ({ ...s, [key]: +e.target.value }))} />
              </label>
            ))}
            <div className="dc-levers">
              {levers.map(([key, label, effect, price]) => (
                <label key={key} className={`dc-lever ${on[key] ? 'on' : ''}`}>
                  <input type="checkbox" checked={!!on[key]} onChange={(e) => setOn((s) => ({ ...s, [key]: e.target.checked }))} />
                  <span><b>{label}</b><small>{effect}</small><small className="give">Price you pay: {price}</small></span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <Sums items={[[money(total), 'estimated bill per month'], ...result.facts]} />
            {saved > baseTotal * 0.001 && <p className="dc-saved">Levers save {money(saved)} a month ({Math.round((saved / baseTotal) * 100)}%)</p>}
            <div className="dc-bars">
              {result.lines.map(([label, amount], i) => (
                <div key={label} className="dc-bar">
                  <span>{label}</span>
                  <div><i style={{ width: `${(amount / top) * 100}%` }} /><u style={{ left: `${(base.lines[i][1] / top) * 100}%` }} title="before levers" /></div>
                  <small>{money(amount)}</small>
                </div>
              ))}
            </div>
            <p className="dc-note">The white mark on each bar is the cost with every lever off. {assumptions}</p>
          </div>
        </div>
      </Panel>
      <Panel title="What the lab is teaching">
        <ul className="dc-list">{takeaways.map((t) => <li key={t}>{bold(t)}</li>)}</ul>
      </Panel>
    </Chapter>
  );
}

export function Design({ id, title, lead, compare, compareNote, requirements, numbers, schema, apis, apiNote, script }) {
  const [tab, setTab] = useState('compare');
  return (
    <section id={id} className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">📐 Design sheet</span>
        <h2>{title}</h2>
        <p>{lead}</p>
      </motion.div>
      <Tabs label="Design sheet" value={tab} onChange={setTab} tabs={[['compare', '📺 Interview answer vs record'], ['script', '🗣️ Say it in 8 steps'], ['req', '📋 Requirements'], ['data', '🗄️ Schema'], ['api', '🔌 APIs']]} />
      <motion.div key={tab} className="dc-stack dc-view" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        {tab === 'compare' && (
          <Panel>
            <Table head={['', 'Typical video / interview answer', 'Public record', 'Evidence', 'Takeaway']} rows={compare.map(([what, video, real, level, take]) => [what, video, real, <Badge key="b" level={level} />, take])} />
            <p className="dc-note">{compareNote}</p>
          </Panel>
        )}
        {tab === 'script' && (
          <Panel title="A 45-minute design interview, in order">
            <ol className="dc-steps">{script.map(([t, d]) => <li key={t}><b>{t}</b><p>{bold(d)}</p></li>)}</ol>
          </Panel>
        )}
        {tab === 'req' && (
          <>
            <div className="dc-two">
              <Panel title="Functional"><ul className="dc-list">{requirements.must.map((r) => <li key={r}>{bold(r)}</li>)}</ul></Panel>
              <Panel title="Non-functional, with targets" level="model"><ul className="dc-list">{requirements.be.map((r) => <li key={r}>{bold(r)}</li>)}</ul></Panel>
            </div>
            <Panel title="Choose consistency per kind of data"><Table head={['Data', 'Consistency', 'Why']} rows={numbers} /></Panel>
          </>
        )}
        {tab === 'data' && schema.map((s) => (
          <Panel key={s.title} title={s.title} level="general">
            <pre className="dc-code">{s.code}</pre>
            <p className="dc-blurb">{s.note}</p>
          </Panel>
        ))}
        {tab === 'api' && (
          <Panel title="A reference interface" level="general">
            <Table head={['Call', 'What to know']} rows={apis.map(([call, note]) => [<code key="c">{call}</code>, note])} />
            <p className="dc-note">{apiNote}</p>
          </Panel>
        )}
      </motion.div>
    </section>
  );
}
