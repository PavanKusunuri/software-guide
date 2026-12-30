import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { GROUPS, SECTIONS, groupOf } from './routes.js';
import { COUNT_LABEL } from 'virtual:site-summary';
import { Link } from './NavContext.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';

const SearchIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>;
const Chevron = () => <svg className="nb-chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>;
const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || '');

function Item({ id, ep, onPick }) {
  const s = SECTIONS[id];
  return (
    <Link ep={id} className={`nb-item ${ep === id ? 'on' : ''}`} onClick={onPick} aria-current={ep === id ? 'page' : undefined}>
      <span className="nb-item-icon" aria-hidden="true">{s.icon}</span>
      <span className="nb-item-text">
        <b>{s.name}{COUNT_LABEL[id] && <em>{COUNT_LABEL[id]}</em>}</b>
        <small>{s.blurb}</small>
      </span>
    </Link>
  );
}

function ExtLink({ l, onPick }) {
  return (
    <a href={l.href} className="nb-item" onClick={onPick}>
      <span className="nb-item-icon" aria-hidden="true">{l.icon}</span>
      <span className="nb-item-text"><b>{l.name}<em>New</em></b><small>{l.blurb}</small></span>
    </a>
  );
}

export default function Navbar({ ep, openSearch }) {
  const [open, setOpen] = useState(null);
  const [drawer, setDrawer] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const timer = useRef(null);
  const ref = useRef(null);
  const active = ep === 'home' ? 'home' : groupOf(ep)?.id;

  useEffect(() => { setOpen(null); setDrawer(false); }, [ep]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) { setOpen(null); } };
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(null); setDrawer(false); } };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, []);

  useEffect(() => {
    document.body.style.overflow = drawer ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [drawer]);

  const hoverOpen = (id) => { if (window.matchMedia?.('(hover: hover)').matches) { clearTimeout(timer.current); setOpen(id); } };
  const hoverClose = () => { if (window.matchMedia?.('(hover: hover)').matches) { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(null), 140); } };

  const arrows = (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const els = [...e.currentTarget.querySelectorAll('a')];
    const i = els.indexOf(document.activeElement);
    e.preventDefault();
    els[(i + (e.key === 'ArrowDown' ? 1 : -1) + els.length) % els.length]?.focus();
  };

  return (
    <>
    <header className={`nb ${scrolled ? 'scrolled' : ''}`} ref={ref}>
      <div className="nb-in">
        <Link ep="home" className="nb-brand" aria-label="ScaleLab home">
          <span className="nb-logo" aria-hidden="true">⚡</span><b>ScaleLab</b>
        </Link>

        <nav className="nb-links" aria-label="Primary">
          <Link ep="home" className={`nb-link ${active === 'home' ? 'on' : ''}`} aria-current={ep === 'home' ? 'page' : undefined}>
            Home{active === 'home' && <motion.i layoutId="nb-underline" className="nb-underline" />}
          </Link>
          {GROUPS.map((g) => (
            <div key={g.id} className="nb-dd" onMouseEnter={() => hoverOpen(g.id)} onMouseLeave={hoverClose}>
              <button
                className={`nb-link ${active === g.id ? 'on' : ''} ${open === g.id ? 'open' : ''}`}
                aria-haspopup="true" aria-expanded={open === g.id}
                onClick={() => setOpen(open === g.id ? null : g.id)}
                onKeyDown={(e) => { if (e.key === 'ArrowDown') { setOpen(g.id); setTimeout(() => ref.current?.querySelector('.nb-panel a')?.focus(), 30); } }}
              >
                {g.label}<Chevron />
                {active === g.id && <motion.i layoutId="nb-underline" className="nb-underline" />}
              </button>
              <AnimatePresence>
                {open === g.id && (
                  <motion.div className={`nb-panel${g.columns.length > 1 ? ' wide' : ''}${g.columns.length > 2 ? ' compact' : ''}`} style={{ '--cols': g.columns.length }} onKeyDown={arrows} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.14 }}>
                    <p className="nb-panel-lead">{g.icon} {g.blurb}</p>
                    <div className="nb-cols">
                      {g.columns.map((c) => (
                        <div key={c.heading} className="nb-col">
                          {g.columns.length > 1 && <h4>{c.heading}</h4>}
                          {c.items.map((id) => <Item key={id} id={id} ep={ep} onPick={() => setOpen(null)} />)}
                          {c.links?.map((l) => <ExtLink key={l.href} l={l} onPick={() => setOpen(null)} />)}
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </nav>

        <button className="nb-search" onClick={openSearch} aria-label="Search all topics" aria-keyshortcuts="Control+K Meta+K">
          <SearchIcon /><span>Search</span><kbd>{isMac ? '⌘' : 'Ctrl'} K</kbd>
        </button>
        <button className="nb-iconbtn nb-search-sm" onClick={openSearch} aria-label="Search all topics"><SearchIcon /></button>
        <ThemeToggle />
        <button className={`nb-iconbtn nb-burger ${drawer ? 'open' : ''}`} onClick={() => setDrawer((d) => !d)} aria-label={drawer ? 'Close menu' : 'Open menu'} aria-expanded={drawer} aria-controls="nb-drawer">
          <i /><i /><i />
        </button>
      </div>

    </header>
    {createPortal(
      <AnimatePresence>
        {drawer && (
          <motion.div id="nb-drawer" className="nb-drawer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
            <button className="nb-drawer-search" onClick={() => { setDrawer(false); openSearch(); }}><SearchIcon /> Search all topics…</button>
            <Link ep="home" className={`nb-drawer-home ${ep === 'home' ? 'on' : ''}`} onClick={() => setDrawer(false)}>🏠 Home</Link>
            {GROUPS.map((g) => (
              <details key={g.id} className="nb-drawer-group" open={active === g.id}>
                <summary>{g.icon} {g.label}</summary>
                {g.columns.map((c) => (
                  <div key={c.heading}>
                    {g.columns.length > 1 && <h4>{c.heading}</h4>}
                    {c.items.map((id) => <Item key={id} id={id} ep={ep} onPick={() => setDrawer(false)} />)}
                    {c.links?.map((l) => <ExtLink key={l.href} l={l} onPick={() => setDrawer(false)} />)}
                  </div>
                ))}
              </details>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      , document.body)}
    </>
  );
}
