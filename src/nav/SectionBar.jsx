import { SECTIONS, CASE_IDS, groupOf } from './routes.js';
import { Link } from './NavContext.jsx';
import SaveButton from './SaveButton.jsx';

const NOT_SAVEABLE = ['progress', 'about'];

/* Breadcrumb under the navbar on every non-home page; case studies also get tabs. */
export default function SectionBar({ ep }) {
  if (ep === 'home') return null;
  const g = groupOf(ep);
  const s = SECTIONS[ep];
  const isCase = g?.id === 'cases';
  const group = g && g.hub !== ep ? g : null; /* on a group's own hub the group crumb would repeat the page */
  return (
    <div className="sb">
      <nav className="sb-in" aria-label="Breadcrumb">
        <div className="sb-row">
        <ol>
          <li><Link ep="home">Home</Link></li>
          {group && <li>{group.hub ? <Link ep={group.hub}>{group.label}</Link> : <span>{group.label}</span>}</li>}
          <li aria-current="page"><b>{s.icon} {s.name}</b></li>
        </ol>
        {!NOT_SAVEABLE.includes(ep) && <SaveButton ep={ep} />}
        </div>
        {isCase && (
          <div className="sb-tabs" role="tablist" aria-label="Case studies">
            {CASE_IDS.filter((id) => groupOf(id)?.id === 'cases').map((id) => (
              <Link key={id} ep={id} className={ep === id ? 'on' : ''} role="tab" aria-selected={ep === id}>{SECTIONS[id].icon} {SECTIONS[id].name}</Link>
            ))}
          </div>
        )}
      </nav>
    </div>
  );
}
