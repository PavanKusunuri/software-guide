import { SECTIONS } from '../nav/routes.js';
import { Link } from '../nav/NavContext.jsx';
import { ROWS } from './list.js';
import { PageTitle } from '../components/Heading.jsx';

const CASES = ROWS.map((r) => ({ ...SECTIONS[r.id], ...r }));

export default function Overview() {
  return (
    <section className="section ck-over">
      <div className="section-head">
        <span className="eyebrow">🗺️ Case studies</span>
        <PageTitle>{CASES.length} systems side by side</PageTitle>
        <p>Each one has a simulator you can break. Start with a product you use every day.</p>
      </div>
      <div className="ck-cards">
        {CASES.map((c) => (
          <Link key={c.id} ep={c.id} className="ck-card">
            <span aria-hidden="true">{c.icon}</span>
            <h3>{c.name}{c.isNew && <em className="ck-new">New</em>}</h3>
            <p>{c.hard}.</p>
          </Link>
        ))}
      </div>
      <h3 className="ck-sub">What makes each one different</h3>
      <div className="panel ck-scroll" tabIndex={0} role="region" aria-label="Comparison of the case studies">
        <table className="ck-table">
          <thead><tr><th>System</th><th>What is hard</th><th>Shape of the load</th><th>The key idea</th><th>Main data store</th></tr></thead>
          <tbody>
            {CASES.map((c) => (
              <tr key={c.id}><th scope="row"><Link ep={c.id}>{c.icon} {c.name}</Link></th><td>{c.hard}</td><td>{c.shape}</td><td>{c.trick}</td><td>{c.store}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="ck-takeaway"><b>The lesson of the table:</b> find out what is hard about your system first, and choose the technology after that.</p>
    </section>
  );
}
