import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LESSONS, CATS } from './playbook/content/index.js';
import Hero from './components/Hero.jsx';
import NetflixLab from './NetflixLab.jsx';
import WhatsAppLab from './whatsapp/Lab.jsx';
import Playbook from './playbook/Playbook.jsx';

const MENU = [
  { id: 'system', icon: '📘', name: 'System Design', tag: `${LESSONS.length} lessons · scale, data, reliability` },
  { id: 'cases', icon: '🏛️', name: 'Case Studies', tag: 'Real architectures: Netflix & WhatsApp' },
  { id: 'patterns', icon: '🧩', name: 'Design Patterns', tag: 'Reusable solutions · coming soon' },
];
const CASES = [
  { id: 'netflix', icon: '🎬', name: 'Netflix', tag: 'Streaming at scale' },
  { id: 'whatsapp', icon: '💬', name: 'WhatsApp', tag: 'Messaging at scale' },
];
const PATTERNS = ['Singleton', 'Factory', 'Builder', 'Observer', 'Strategy', 'Decorator', 'Adapter', 'Command', 'CQRS', 'Saga'];
const ALL = ['playbook', ...CASES.map((c) => c.id)];
const pad = (n) => String(n).padStart(2, '0');

function Drawer({ open, group, ep, onClose, onLesson, onCase }) {
  const m = MENU.find((x) => x.id === group);
  useEffect(() => {
    if (!open) return undefined;
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && m && (
        <>
          <motion.div className="drawer-scrim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.aside className="drawer" role="dialog" aria-label={m.name} initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 380, damping: 38 }}>
            <header><h3>{m.icon} {m.name}</h3><button onClick={onClose} aria-label="Close menu">✕</button></header>
            <div className="drawer-body">
              {group === 'system' && Object.values(CATS).map((c) => (
                <div key={c.id} className="drawer-group" style={{ '--cc': c.color }}>
                  <small>{c.icon} {c.label}</small>
                  {LESSONS.filter((l) => l.cat === c.id).map((l) => (
                    <button key={l.id} onClick={() => onLesson(l)}><span>{pad(l.n)}</span>{l.title}</button>
                  ))}
                </div>
              ))}
              {group === 'cases' && (
                <div className="drawer-group">
                  {CASES.map((c) => (
                    <button key={c.id} className={ep === c.id ? 'on' : ''} onClick={() => onCase(c.id)}><span>{c.icon}</span>{c.name}<em>{c.tag}</em></button>
                  ))}
                </div>
              )}
              {group === 'patterns' && (
                <div className="drawer-group">
                  <p className="drawer-note">Design patterns are on the way. Planned topics:</p>
                  {PATTERNS.map((t) => <button key={t} disabled><span>🧩</span>{t}<em>soon</em></button>)}
                </div>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

export default function App() {
  const [ep, setEp] = useState(() => {
    try {
      const p = new URLSearchParams(location.search).get('ep');
      return ALL.includes(p) ? p : 'playbook';
    } catch { return 'playbook'; }
  });
  const [pbKey, setPbKey] = useState(0);
  const [drawer, setDrawer] = useState(null);
  const close = useCallback(() => setDrawer(null), []);

  const openCase = (id) => {
    setEp(id); setDrawer(null);
    try { history.replaceState(null, '', `?ep=${id}`); } catch { /* ignore */ }
    window.scrollTo({ top: 0 });
  };
  const openLesson = (l) => {
    setEp('playbook'); setDrawer(null); setPbKey((k) => k + 1);
    try { history.replaceState(null, '', `?ep=playbook&t=${l.n}`); } catch { /* ignore */ }
  };
  const toggle = (g) => setDrawer((d) => (d === g ? null : g));
  const current = ep === 'playbook' ? 'system' : 'cases';

  return (
    <div className="app">
      <Hero onStart={() => document.getElementById('episodes')?.scrollIntoView({ behavior: 'smooth' })} />

      <div id="episodes" className="menu">
        <nav className="episodes" aria-label="Sections">
          {MENU.map((e) => (
            <button key={e.id} className={`episode ${drawer === e.id || (!drawer && current === e.id) ? 'on' : ''}`} onClick={() => toggle(e.id)} aria-expanded={drawer === e.id}>
              {(drawer === e.id || (!drawer && current === e.id)) && <motion.span layoutId="ep-pill" className="ep-pill" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <span className="ep-icon">{e.icon}</span>
              <span className="ep-text"><b>{e.name}</b><small>{e.tag}</small></span>
            </button>
          ))}
        </nav>
      </div>

      <Drawer open={!!drawer} group={drawer} ep={ep} onClose={close} onLesson={openLesson} onCase={openCase} />

      {ep === 'playbook' ? <Playbook key={`pb${pbKey}`} /> : ep === 'whatsapp' ? <WhatsAppLab key="wa" /> : <NetflixLab key="nf" />}

      <footer className="footer">
        ScaleLab · An independent educational project, not affiliated with Netflix, WhatsApp or Meta. Capacity numbers and simulations are simplified for teaching.
      </footer>
    </div>
  );
}
