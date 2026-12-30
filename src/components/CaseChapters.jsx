import { useState } from 'react';
import { motion } from 'framer-motion';
import './caseChapters.css';

/* Narrative chapters for a case study, driven entirely by a data object (see src/cases/*.js).
   <CaseNav> – jump chips          <CaseBefore> – problem + scaling story (above the simulator)
   <CaseAfter> – choices, data, failures, cost, design checklist, sources (below it)
   Drill buttons call onTry(set), which loads a scenario into the simulator. */

// Evidence labels. "documented" is deliberately absent: these chapters were written without
// opening the companies' own pages, so nothing here claims first-hand verification.
const EVIDENCE = {
  reported: { label: 'Public knowledge', icon: '📰', hint: 'Widely reported by the company or the press. Check the sources listed at the bottom before quoting it.' },
  general: { label: 'Reference design', icon: '📘', hint: 'Standard practice. Not a claim about what this company runs.' },
  model: { label: 'Teaching model', icon: '🧪', hint: 'A simplification made for this simulator.' },
};

export const Badge = ({ level }) => {
  const e = EVIDENCE[level] ?? EVIDENCE.general;
  return <span className={`badge ${level === 'reported' ? 'reported' : level === 'model' ? 'model' : 'general'}`} title={e.hint}>{e.icon} {e.label}</span>;
};

const jump = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

function Head({ n, title, children, as: Heading = 'h2' }) {
  return (
    <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
      <span className="eyebrow">Chapter {n}</span>
      <Heading>{title}</Heading>
      <p>{children}</p>
    </motion.div>
  );
}

export function CaseNav({ data }) {
  const k = data.key;
  const items = [[`${k}-problem`, '1 · Problem'], [`${k}-story`, '2 · Scaling story'], [data.playgroundId, '🎮 Simulator'], [`${k}-choices`, '3 · Tech choices'], [`${k}-data`, '4 · Data'], [`${k}-failures`, '5 · Failures'], [`${k}-cost`, '6 · Cost'], [`${k}-design`, '7 · Design it'], ...(data.more ?? [])];
  return (
    <nav className="cc-jump" aria-label="In this case study">
      {items.map(([id, label]) => <button key={id} onClick={() => jump(id)}>{label}</button>)}
    </nav>
  );
}

function Problem({ data }) {
  const p = data.problem;
  return (
    <section id={`${data.key}-problem`} className="section cc" style={{ '--cc': data.accent }}>
      <Head as="h1" n="1" title={p.title}>{p.intro}</Head>
      <div className="cc-promises">
        {p.promises.map((x) => (
          <div key={x.t} className="panel cc-promise"><span className="cc-ico">{x.icon}</span><b>{x.t}</b><p>{x.d}</p></div>
        ))}
      </div>
      <div className="panel">
        <div className="cc-title"><h3>📏 Scale, as a teaching model</h3><Badge level="model" /></div>
        <div className="cc-nums">
          {p.numbers.map((n) => (
            <div key={n.label}><b>{n.big}</b><span>{n.label}</span><Badge level={n.level} /></div>
          ))}
        </div>
        <p className="cc-note">{p.note}</p>
      </div>
    </section>
  );
}

function Story({ data }) {
  const [i, setI] = useState(0);
  const s = data.story[i];
  return (
    <section id={`${data.key}-story`} className="section cc" style={{ '--cc': data.accent }}>
      <Head n="2" title="The scaling story">Each step is forced by something that broke. Pick a stage.</Head>
      <div className="cc-stages" role="tablist" aria-label="Scaling stages">
        {data.story.map((x, k) => (
          <button key={x.title} role="tab" aria-selected={k === i} className={k === i ? 'on' : ''} onClick={() => setI(k)}>
            <small>{x.load}</small><b>{x.title}</b>
          </button>
        ))}
      </div>
      <motion.div key={i} className="panel cc-stage" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="cc-title"><h3>{s.icon} {s.title}</h3><Badge level={s.level} /></div>
        <div className="cc-cols">
          <div><h4>😖 What hurts</h4><p>{s.broke}</p></div>
          <div><h4>🛠️ What changes</h4><p>{s.fix}</p></div>
          <div><h4>⚖️ What it costs you</h4><p>{s.cost}</p></div>
        </div>
      </motion.div>
    </section>
  );
}

function Choices({ data }) {
  return (
    <section id={`${data.key}-choices`} className="section cc" style={{ '--cc': data.accent }}>
      <Head n="3" title="Technology choices">For each need: what is picked, what it beat, and what it gives up.</Head>
      <div className="cc-grid">
        {data.choices.map((c, k) => (
          <motion.div key={c.need} className="panel cc-choice" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (k % 3) * 0.06 }}>
            <small className="cc-need">{c.icon} {c.need}</small>
            <h3>{c.pick}</h3>
            <p>{c.why}</p>
            <div className="cc-chips"><span>Instead of:</span>{c.instead.map((x) => <em key={x}>{x}</em>)}</div>
            <p className="cc-trade"><b>Gives up:</b> {c.trade}</p>
            <Badge level={c.level} />
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function Stores({ data }) {
  return (
    <section id={`${data.key}-data`} className="section cc" style={{ '--cc': data.accent }}>
      <Head n="4" title="Where each kind of data lives">There is no single best database. Each kind of data has its own access pattern.</Head>
      <div className="panel">
        <div className="cc-scroll">
          <table className="cc-table">
            <thead><tr><th>Data</th><th>Typical store</th><th>Why that fit</th><th /></tr></thead>
            <tbody>{data.stores.map((s) => <tr key={s.data}><th>{s.data}</th><td>{s.store}</td><td>{s.why}</td><td><Badge level={s.level} /></td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function Failures({ data, onTry }) {
  const [fixed, setFixed] = useState({});
  const run = (d, fix) => { setFixed((f) => ({ ...f, [d.id]: fix })); onTry(fix ? d.fix.set : d.set); };
  return (
    <section id={`${data.key}-failures`} className="section cc" style={{ '--cc': data.accent }}>
      <Head n="5" title="Assume something is always broken">Each drill loads a scenario into the simulator above. Break it, watch, then apply the fix.</Head>
      <div className="cc-drills">
        {data.drills.map((d, k) => (
          <motion.div key={d.id} className="panel cc-drill" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (k % 3) * 0.06 }}>
            <span className="cc-ico">{d.icon}</span>
            <b>{d.title}</b>
            <p>{d.story}</p>
            <small>👀 Watch: {d.watch}</small>
            <div className="cc-actions">
              <button className="btn small" onClick={() => run(d, false)}>💥 Break it ↑</button>
              <button className="btn small primary" onClick={() => run(d, true)}>🩹 {d.fix.label} ↑</button>
            </div>
            {fixed[d.id] !== undefined && <small className="cc-lesson">💡 {fixed[d.id] ? d.fix.lesson : d.lesson}</small>}
          </motion.div>
        ))}
      </div>

      <div className="panel">
        <div className="cc-title"><h3>📋 The failure playbook</h3><Badge level="general" /></div>
        <div className="cc-scroll">
          <table className="cc-table">
            <thead><tr><th>What fails</th><th>What users see</th><th>What protects them</th><th>How it recovers</th></tr></thead>
            <tbody>{data.failures.map((f) => <tr key={f.part}><th>{f.part}</th><td>{f.see}</td><td>{f.guard}</td><td>{f.back}</td></tr>)}</tbody>
          </table>
        </div>
      </div>

      <div className="panel cc-incident">
        <div className="cc-title"><h3>🚨 A real one: {data.incident.title}</h3><Badge level="reported" /></div>
        <p>{data.incident.story}</p>
        <p className="cc-lesson">💡 {data.incident.lesson}</p>
      </div>
    </section>
  );
}

function Cost({ data }) {
  return (
    <section id={`${data.key}-cost`} className="section cc" style={{ '--cc': data.accent }}>
      <Head n="6" title="Where the money goes">{data.cost.intro}</Head>
      <div className="cc-grid">
        {data.cost.levers.map((l, k) => (
          <motion.div key={l.t} className="panel cc-lever" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (k % 3) * 0.06 }}>
            <span className="cc-ico">{l.icon}</span>
            <h3>{l.t}</h3>
            <p>{l.d}</p>
            <p className="cc-save"><b>Saves:</b> {l.saves}</p>
            <p className="cc-trade"><b>Costs you:</b> {l.trade}</p>
          </motion.div>
        ))}
      </div>
      <p className="cc-note center">{data.cost.note}</p>
    </section>
  );
}

function Design({ data }) {
  return (
    <section id={`${data.key}-design`} className="section cc" style={{ '--cc': data.accent }}>
      <Head n="7" title="If you had to design it from scratch">The order of questions that keeps a design discussion on track.</Head>
      <ol className="cc-steps">
        {data.design.map((s) => (
          <li key={s.t} className="panel"><b>{s.t}</b><p>{s.d}</p></li>
        ))}
      </ol>
      <div className="panel cc-sources">
        <h3>📚 Where to check the facts</h3>
        <p>{data.sourcesNote}</p>
        <div className="srcs">
          {data.sources.map((s) => (s.url
            ? <a key={s.name} href={s.url} target="_blank" rel="noreferrer noopener">↗ {s.name}</a>
            : <span key={s.name}>{s.name}</span>))}
        </div>
      </div>
    </section>
  );
}

export const CaseBefore = ({ data }) => (<><Problem data={data} /><Story data={data} /></>);
export const CaseAfter = ({ data, onTry }) => (<><Choices data={data} /><Stores data={data} /><Failures data={data} onTry={onTry} /><Cost data={data} /><Design data={data} /></>);
