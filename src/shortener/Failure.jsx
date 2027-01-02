import { motion } from 'framer-motion';
import { DRILLS, FAILURES } from './data.js';
import { ChapterHead, Badge } from './parts.jsx';

export default function Failure({ run }) {
  return (
    <section id="us-failure" className="section">
      <ChapterHead n="5 · Failure handling" title="Keep redirects working, whatever else breaks">
        Each drill loads a scenario into the simulator, breaks it, and lets you watch.
      </ChapterHead>

      <div className="us-drills">
        {DRILLS.map((d, i) => (
          <motion.button key={d.id} className="us-drill" onClick={() => run(d.id)} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 5) * 0.05 }}>
            <span className="def-icon">{d.icon}</span>
            <b>{d.title}</b>
            <small>{d.watch}</small>
            <em>Run drill</em>
          </motion.button>
        ))}
      </div>

      <div className="panel">
        <div className="us-title"><h3>📋 The playbook</h3><Badge level="general" /></div>
        <div className="us-scroll">
          <table className="us-table">
            <thead><tr><th>What fails</th><th>What users see</th><th>What protects them</th><th>How it recovers</th></tr></thead>
            <tbody>{FAILURES.map((f) => <tr key={f.part}><th>{f.part}</th><td>{f.see}</td><td>{f.guard}</td><td>{f.back}</td></tr>)}</tbody>
          </table>
        </div>
        <div className="us-lesson">💡 Rank the features. Redirecting comes first, creating second, counting last. A failure lower down the list must never take out anything above it.</div>
      </div>
    </section>
  );
}
