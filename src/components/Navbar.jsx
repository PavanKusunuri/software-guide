import { useEffect, useRef, useState } from 'react';
import { GROUPS } from '../menu.js';

// Sticky site navigation: brand/home, one dropdown per group listing every
// guide, and a slide-down drawer on phones.
export default function Navbar({ current, onNavigate, onHome }) {
  const [open, setOpen] = useState(null); // group id of the open dropdown
  const [drawer, setDrawer] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const away = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(null); };
    const esc = (e) => { if (e.key === 'Escape') { setOpen(null); setDrawer(false); } };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, []);

  const go = (id) => { setOpen(null); setDrawer(false); onNavigate(id); };
  const home = () => { setOpen(null); setDrawer(false); onHome(); };

  return (
    <header className="topbar" ref={ref}>
      <div className="topbar-in">
        <button className="brand" onClick={home} aria-label="ScaleLab home">⚡ <b>ScaleLab</b></button>

        <nav className="topnav" aria-label="Main">
          <button className={`navlink ${current === 'home' ? 'on' : ''}`} onClick={home}>Home</button>
          {GROUPS.map((g) => {
            const active = g.items.some((i) => i.id === current);
            return (
              <div key={g.id} className="dd" onMouseEnter={() => setOpen(g.id)} onMouseLeave={() => setOpen(null)}>
                <button className={`navlink ${active ? 'on' : ''}`} aria-haspopup="true" aria-expanded={open === g.id}
                  onClick={() => setOpen(open === g.id ? null : g.id)}>
                  {g.name} <span className="caret">▾</span>
                </button>
                {open === g.id && (
                  <div className="dd-panel" role="menu">
                    <div className="dd-head">{g.blurb}</div>
                    {g.items.map((i) => (
                      <button key={i.id} role="menuitem" className={`dd-item ${current === i.id ? 'on' : ''}`} onClick={() => go(i.id)}>
                        <span className="dd-ico">{i.icon}</span>
                        <span><b>{i.name}</b><small>{i.tag}</small></span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <button className="burger" aria-label="Open menu" aria-expanded={drawer} onClick={() => setDrawer((d) => !d)}>{drawer ? '✕' : '☰'}</button>
      </div>

      {drawer && (
        <nav className="drawer" aria-label="Mobile">
          <button className={`drawer-item ${current === 'home' ? 'on' : ''}`} onClick={home}>🏠 <b>Home</b></button>
          {GROUPS.map((g) => (
            <div key={g.id} className="drawer-group">
              <div className="drawer-title">{g.icon} {g.name}</div>
              {g.items.map((i) => (
                <button key={i.id} className={`drawer-item ${current === i.id ? 'on' : ''}`} onClick={() => go(i.id)}>
                  <span>{i.icon}</span><span><b>{i.name}</b><small>{i.tag}</small></span>
                </button>
              ))}
            </div>
          ))}
        </nav>
      )}
    </header>
  );
}
