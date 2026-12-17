import { GROUPS } from '../menu.js';

// Home page: everything on offer, grouped exactly like the navbar.
export default function Catalog({ onOpen }) {
  return (
    <section id="catalog" className="catalog" aria-label="All guides">
      {GROUPS.map((g) => (
        <div key={g.id} className="cat-group">
          <h2>{g.icon} {g.name}<span>{g.items.length} {g.items.length === 1 ? 'guide' : 'guides'}</span></h2>
          <p className="cat-blurb">{g.blurb}</p>
          <div className="cat-grid">
            {g.items.map((i) => (
              <button key={i.id} className="cat-card" onClick={() => onOpen(i.id)}>
                <span className="cat-ico">{i.icon}</span>
                <b>{i.name}</b>
                <small>{i.tag}</small>
                <em>Open →</em>
              </button>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
