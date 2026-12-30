import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Hero from './components/Hero.jsx';
import NetflixLab from './NetflixLab.jsx';
import WhatsAppLab from './whatsapp/Lab.jsx';
import PhonePeLab from './phonepe/Lab.jsx';
import BookingLab from './booking/Lab.jsx';
import UberLab from './uber/Lab.jsx';
import YouTubeLab from './youtube/Lab.jsx';
import InstagramLab from './instagram/Lab.jsx';
import Playbook from './playbook/Playbook.jsx';
import AwsGuide from './aws/AwsGuide.jsx';
import Architectures from './arch/Architectures.jsx';
import DesignPatterns from './patterns/DesignPatterns.jsx';
import Security from './security/Security.jsx';
import Basics from './basics/Basics.jsx';
import PlainWords from './basics/PlainWords.jsx';
import GlossaryLayer from './basics/GlossaryLayer.jsx';
import { goTo } from './basics/nav.js';

const MENU = [
  { id: 'basics', icon: '🌱', name: 'Start Here', tag: 'CS basics' },
  { id: 'playbook', icon: '📘', name: 'Scaling Playbook', tag: '40 lessons · scale, data, reliability, architecture' },
  { id: 'arch', icon: '🏗️', name: 'Architectures', tag: '10 styles, animated · with real examples' },
  { id: 'aws', icon: '☁️', name: 'AWS Visual Guide', tag: '30 services · animated “why do we need it?”' },
  { id: 'patterns', icon: '🧩', name: 'Design Patterns', tag: '32 patterns · classic GoF + modern, with code' },
  { id: 'security', icon: '🔐', name: 'Cyber Security', tag: '20 lessons · attacks, crypto, identity, defence' },
  { id: 'cases', icon: '🏛️', name: 'Case Studies', tag: 'Netflix, WhatsApp, PhonePe, Uber, YouTube & more' },
];
const CASES = [
  { id: 'netflix', icon: '🎬', name: 'Netflix', tag: 'Streaming at scale' },
  { id: 'whatsapp', icon: '💬', name: 'WhatsApp', tag: 'Messaging at scale' },
  { id: 'phonepe', icon: '💸', name: 'PhonePe', tag: 'UPI payments at scale' },
  { id: 'booking', icon: '🎟️', name: 'Ticket Booking', tag: 'BookMyShow / redBus style' },
  { id: 'uber', icon: '🚕', name: 'Uber', tag: 'Ride hailing, break it yourself' },
  { id: 'youtube', icon: '▶️', name: 'YouTube', tag: 'Video platform, break it yourself' },
  { id: 'instagram', icon: '📸', name: 'Instagram', tag: 'Photo feeds, break it yourself' },
];
const ALL = ['basics', 'playbook', 'arch', 'aws', 'patterns', 'security', ...CASES.map((c) => c.id)];

const SECTIONS = {
  basics: Basics, playbook: Playbook, arch: Architectures, aws: AwsGuide, patterns: DesignPatterns, security: Security,
  netflix: NetflixLab, whatsapp: WhatsAppLab, phonepe: PhonePeLab, booking: BookingLab, uber: UberLab, youtube: YouTubeLab, instagram: InstagramLab,
};
const readEp = () => {
  try {
    const p = new URLSearchParams(location.search).get('ep');
    return ALL.includes(p) ? p : 'playbook';
  } catch { return 'playbook'; }
};

export default function App() {
  const [ep, setEp] = useState(readEp);
  const [visit, setVisit] = useState(0); // bumps so a section re-reads the URL after a jump or Back
  const pick = (id) => {
    setEp(id);
    try { history.replaceState(null, '', `?ep=${id}`); } catch { /* ignore */ }
  };

  useEffect(() => {
    const show = () => { setEp(readEp()); setVisit((v) => v + 1); };
    const go = (e) => {
      const { ep: to, params } = e.detail;
      const query = new URLSearchParams({ ep: to, ...params });
      history.pushState({ from: location.search || '?ep=playbook' }, '', `?${query}`);
      show();
      if (!Object.keys(params).length) document.getElementById('episodes')?.scrollIntoView();
    };
    window.addEventListener('scalelab:go', go);
    window.addEventListener('popstate', show);
    return () => { window.removeEventListener('scalelab:go', go); window.removeEventListener('popstate', show); };
  }, []);

  const isCase = CASES.some((c) => c.id === ep);
  const group = isCase ? 'cases' : ep;
  const pickGroup = (g) => pick(g === 'cases' ? (isCase ? ep : 'netflix') : g);
  const Section = SECTIONS[ep];

  return (
    <div className="app">
      <Hero onStart={() => document.getElementById('episodes')?.scrollIntoView({ behavior: 'smooth' })} onBasics={() => goTo('basics')} />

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
        {group === 'cases' && (
          <nav className="subnav" aria-label="Case studies">
            {CASES.map((c) => (
              <button key={c.id} className={ep === c.id ? 'on' : ''} onClick={() => pick(c.id)}>{c.icon} {c.name}<small>{c.tag}</small></button>
            ))}
          </nav>
        )}
      </div>

      {isCase && <div className="pw-case"><PlainWords area="cases" id={ep} /></div>}
      <Section key={`${ep}-${visit}`} />

      <footer className="footer">
        ScaleLab · An independent educational project, not affiliated with Amazon Web Services, Netflix, WhatsApp, Instagram, Meta, PhonePe, NPCI, BookMyShow, redBus, Uber, YouTube, Google or any other company named here. Capacity numbers and simulations are simplified for teaching; check the official documentation for current limits and pricing.
      </footer>
      <GlossaryLayer />
    </div>
  );
}
