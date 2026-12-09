import { lazy, Suspense, useState } from 'react';
import { motion } from 'framer-motion';
import Hero from './components/Hero.jsx';
import NetflixLab from './NetflixLab.jsx';
import WhatsAppLab from './whatsapp/Lab.jsx';
import PhonePeLab from './phonepe/Lab.jsx';
import BookingLab from './booking/Lab.jsx';
import Playbook from './playbook/Playbook.jsx';
import AwsGuide from './aws/AwsGuide.jsx';
import Architectures from './arch/Architectures.jsx';
const JsGuide = lazy(() => import('./js/JsGuide.jsx'));

const MENU = [
  { id: 'playbook', icon: '📘', name: 'Scaling Playbook', tag: '40 lessons · scale, data, reliability, architecture' },
  { id: 'arch', icon: '🏗️', name: 'Architectures', tag: '10 styles, animated · with real examples' },
  { id: 'js', icon: '🟨', name: 'JavaScript', tag: '20 deep dives + ES6 → ES2026 · animated' },
  { id: 'aws', icon: '☁️', name: 'AWS Visual Guide', tag: '30 services · animated “why do we need it?”' },
  { id: 'cases', icon: '🏛️', name: 'Case Studies', tag: 'Netflix, WhatsApp, PhonePe & ticketing' },
];
const CASES = [
  { id: 'netflix', icon: '🎬', name: 'Netflix', tag: 'Streaming at scale' },
  { id: 'whatsapp', icon: '💬', name: 'WhatsApp', tag: 'Messaging at scale' },
  { id: 'phonepe', icon: '💸', name: 'PhonePe', tag: 'UPI payments at scale' },
  { id: 'booking', icon: '🎟️', name: 'Ticket Booking', tag: 'BookMyShow / redBus style' },
];
const JS_PARTS = [
  { id: 'js', icon: '🧠', name: 'Core JavaScript', tag: 'hoisting → promises → classes' },
  { id: 'jses', icon: '🕰️', name: 'ES6 → ES2026', tag: 'every edition, before & after' },
];
const ALL = ['playbook', 'arch', 'aws', 'js', 'jses', ...CASES.map((c) => c.id)];

export default function App() {
  const [ep, setEp] = useState(() => {
    try {
      const p = new URLSearchParams(location.search).get('ep');
      return ALL.includes(p) ? p : 'playbook';
    } catch { return 'playbook'; }
  });
  const pick = (id) => {
    setEp(id);
    try { history.replaceState(null, '', `?ep=${id}`); } catch { /* ignore */ }
  };

  const isCase = CASES.some((c) => c.id === ep);
  const isJs = ep === 'js' || ep === 'jses';
  const group = isCase ? 'cases' : isJs ? 'js' : ep;
  const pickGroup = (g) => pick(g === 'cases' ? (isCase ? ep : 'netflix') : g === 'js' ? (isJs ? ep : 'js') : g);

  return (
    <div className="app">
      <Hero onStart={() => document.getElementById('episodes')?.scrollIntoView({ behavior: 'smooth' })} />

      <div id="episodes" className="menu">
        <nav className="episodes" aria-label="Sections">
          {MENU.map((e) => (
            <button key={e.id} className={`episode ${group === e.id ? 'on' : ''}`} onClick={() => pickGroup(e.id)} aria-current={group === e.id}>
              {group === e.id && <motion.span layoutId="ep-pill" className="ep-pill" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <span className="ep-icon">{e.icon}</span>
              <span className="ep-text"><b>{e.name}</b><small>{e.tag}</small></span>
            </button>
          ))}
        </nav>
        {group === 'js' && (
          <nav className="subnav" aria-label="JavaScript sections">
            {JS_PARTS.map((c) => (
              <button key={c.id} className={ep === c.id ? 'on' : ''} onClick={() => pick(c.id)}>{c.icon} {c.name}<small>{c.tag}</small></button>
            ))}
          </nav>
        )}
        {group === 'cases' && (
          <nav className="subnav" aria-label="Case studies">
            {CASES.map((c) => (
              <button key={c.id} className={ep === c.id ? 'on' : ''} onClick={() => pick(c.id)}>{c.icon} {c.name}<small>{c.tag}</small></button>
            ))}
          </nav>
        )}
      </div>

      {ep === 'playbook' ? <Playbook key="pb" /> : ep === 'arch' ? <Architectures key="ax" /> : ep === 'aws' ? <AwsGuide key="aws" /> : ep === 'js' ? <Suspense fallback={<p className="section">Loading…</p>}><JsGuide key="js" part="core" /></Suspense> : ep === 'jses' ? <Suspense fallback={<p className="section">Loading…</p>}><JsGuide key="jses" part="es" /></Suspense> : ep === 'whatsapp' ? <WhatsAppLab key="wa" /> : ep === 'phonepe' ? <PhonePeLab key="pp" /> : ep === 'booking' ? <BookingLab key="bk" /> : <NetflixLab key="nf" />}

      <footer className="footer">
        ScaleLab · An independent educational project, not affiliated with Amazon Web Services, Netflix, WhatsApp, Meta, PhonePe, NPCI, BookMyShow, redBus or any other company named here. Capacity numbers and simulations are simplified for teaching; check the official documentation for current limits and pricing.
      </footer>
    </div>
  );
}
