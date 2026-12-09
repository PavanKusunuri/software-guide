import { motion } from 'framer-motion';
import { DRILLS, FAILURES, OUTAGE_CHAIN } from './data.js';
import { Badge, Sources } from './Badge.jsx';
import { ArchSvg, ChapterHead, TryIt } from './boxes.jsx';

export default function Failure({ run }) {
  return (
    <section id="ig-failure" className="section">
      <ChapterHead n="7 · Failure handling" title="Assume something is always broken">
        Each drill loads a scenario into the simulator above, breaks it, and lets you watch.
      </ChapterHead>

      <div className="ig-drills">
        {DRILLS.map((d, i) => (
          <motion.button key={d.id} className="ig-drill" onClick={() => run(d.id)} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 5) * 0.05 }}>
            <span className="def-icon">{d.icon}</span>
            <b>{d.title}</b>
            <small>{d.watch}</small>
            <em>Run drill ↑</em>
          </motion.button>
        ))}
      </div>

      <div className="panel">
        <div className="ig-title"><h3>📋 The playbook</h3><Badge level="general" /></div>
        <div className="ig-scroll">
          <table className="ig-table">
            <thead><tr><th>What fails</th><th>What users see</th><th>What protects them</th><th>How it recovers</th></tr></thead>
            <tbody>{FAILURES.map((f) => <tr key={f.part}><th>{f.part}</th><td>{f.see}</td><td>{f.guard}</td><td>{f.back}</td></tr>)}</tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <div className="ig-title"><h3>📵 A real one: 4 October 2021</h3><Badge level="documented" /></div>
        <ArchSvg id="outage" label="How a maintenance command made Meta’s services unreachable" {...OUTAGE_CHAIN} />
        <p className="ig-blurb">During maintenance, a command meant to assess backbone capacity took down all backbone connections; a bug in the audit tool failed to stop it. Meta’s DNS servers are built to withdraw their own BGP routes when they cannot reach the data centres, so they became unreachable even though they were running. Instagram went dark along with Facebook and WhatsApp. Recovery was slow because the normal and out-of-band network access were down and internal tools broke too, so engineers had to go on site.</p>
        <div className="ig-lesson">💡 Redundant servers do not help when the thing that fails is shared by all of them. Keep a way in that does not depend on what you are repairing, and rehearse the big failures.</div>
        <div className="ig-foot">
          <TryIt run={run} id="dns">Cut DNS in the simulator</TryIt>
          <Sources keys={['outage']} />
        </div>
      </div>
    </section>
  );
}
