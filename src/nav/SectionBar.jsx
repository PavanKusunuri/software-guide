import { SECTIONS, CASE_IDS, groupOf } from './routes.js';
import { Link } from './NavContext.jsx';

/* Breadcrumb under the navbar on every non-home page; case studies also get tabs. */
export default function SectionBar({ ep }) {
  if (ep === 'home') return null;
  const g = groupOf(ep);
  const s = SECTIONS[ep];
  const isCase = CASE_IDS.includes(ep);
  return (
    <div className="sb">
      <nav className="sb-in" aria-label="Breadcrumb">
        <ol>
          <li><Link ep="home">Home</Link></li>
          {g && <li><span>{g.label}</span></li>}
          {isCase && <li><Link ep="casestudies">Case studies</Link></li>}
          <li aria-current="page"><b>{s.icon} {s.name}</b></li>
        </ol>
        {isCase && (
          <div className="sb-tabs" role="tablist" aria-label="Case studies">
            {CASE_IDS.map((id) => (
              <Link key={id} ep={id} className={ep === id ? 'on' : ''} role="tab" aria-selected={ep === id}>{SECTIONS[id].icon} {SECTIONS[id].name}</Link>
            ))}
          </div>
        )}
      </nav>
    </div>
  );
}
