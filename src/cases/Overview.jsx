import '../casekit/casekit.css';
import { CASES } from './list.js';

export default function Overview({ onPick }) {
  return (
    <section className="section ck-over">
      <div className="section-head">
        <span className="eyebrow">🏛️ Case studies</span>
        <h2>{CASES.length} systems, {CASES.length} different problems</h2>
        <p>Each one has a playground you can break and real numbers to compare it with. Start with a product you use every day.</p>
      </div>
      <div className="ck-cards">
        {CASES.map((c) => (
          <button key={c.id} className="ck-card" onClick={() => onPick(c.id)}>
            <span aria-hidden="true">{c.icon}</span>
            <h3>{c.name}{c.isNew && <em className="ck-new">New</em>}</h3>
            <small>{c.tag}</small>
            <p>{c.hard}.</p>
          </button>
        ))}
      </div>
      <h3 className="ck-sub">Side by side</h3>
      <div className="panel ck-scroll" tabIndex={0} role="region" aria-label="Comparison of the case studies">
        <table className="ck-table">
          <thead><tr><th>System</th><th>What is hard</th><th>Shape of the load</th><th>The key idea</th><th>Main data store</th></tr></thead>
          <tbody>
            {CASES.map((c) => (
              <tr key={c.id}><th scope="row"><button onClick={() => onPick(c.id)}>{c.icon} {c.name}</button></th><td>{c.hard}</td><td>{c.shape}</td><td>{c.trick}</td><td>{c.store}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="ck-takeaway"><b>The lesson of the table:</b> no two rows have the same answer. Find out what is hard about your system first, and choose the technology after that.</p>
    </section>
  );
}
