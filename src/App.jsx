import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import Hero from './components/Hero.jsx';
import NetflixLab from './netflix/Lab.jsx';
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

const MENU = [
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
const ALL = ['playbook', 'arch', 'aws', 'patterns', 'security', ...CASES.map((c) => c.id)];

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

  const menu = useRef(null);
  // the menu stays on screen and its height varies with width, so jumps need to measure it
  useEffect(() => {
    const watch = new ResizeObserver(() => document.documentElement.style.setProperty('--menu-h', `${menu.current.offsetHeight}px`));
    watch.observe(menu.current);
    return () => watch.disconnect();
  }, []);
  // on phones the case study row scrolls sideways, so keep the current one in view
  useEffect(() => {
    const on = menu.current.querySelector('.subnav .on');
    if (on) on.parentElement.scrollLeft = on.offsetLeft - (on.parentElement.clientWidth - on.offsetWidth) / 2;
  }, [ep]);

  const isCase = CASES.some((c) => c.id === ep);
  const group = isCase ? 'cases' : ep;
  const pickGroup = (g) => pick(g === 'cases' ? (isCase ? ep : 'netflix') : g);

  return (
    <div className="app">
      <Hero onStart={() => document.getElementById('episodes')?.scrollIntoView({ behavior: 'smooth' })} />

      <div id="episodes" className="menu" ref={menu}>
        <nav className="episodes" aria-label="Sections">
          {MENU.map((e) => (
            <button key={e.id} className={`episode ${group === e.id ? 'on' : ''}`} onClick={() => pickGroup(e.id)} aria-current={group === e.id} title={e.tag}>
              {group === e.id && <motion.span layoutId="ep-pill" className="ep-pill" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <span className="ep-icon">{e.icon}</span>
              <span className="ep-text"><b>{e.name}</b></span>
            </button>
          ))}
        </nav>
        {group === 'cases' && (
          <nav className="subnav" aria-label="Case studies">
            {CASES.map((c) => (
              <button key={c.id} className={ep === c.id ? 'on' : ''} onClick={() => pick(c.id)} title={c.tag}>{c.icon} {c.name}</button>
            ))}
          </nav>
        )}
      </div>

      {ep === 'playbook' ? <Playbook key="pb" /> : ep === 'arch' ? <Architectures key="ax" /> : ep === 'aws' ? <AwsGuide key="aws" /> : ep === 'patterns' ? <DesignPatterns key="dp" /> : ep === 'security' ? <Security key="sec" /> : ep === 'whatsapp' ? <WhatsAppLab key="wa" /> : ep === 'phonepe' ? <PhonePeLab key="pp" /> : ep === 'booking' ? <BookingLab key="bk" /> : ep === 'uber' ? <UberLab key="ub" /> : ep === 'youtube' ? <YouTubeLab key="yt" /> : ep === 'instagram' ? <InstagramLab key="ig" /> :<NetflixLab key="nf" />}

      <footer className="footer">
        ScaleLab · An independent educational project, not affiliated with Amazon Web Services, Netflix, WhatsApp, Instagram, Meta, PhonePe, NPCI, BookMyShow, redBus, Uber, YouTube, Google or any other company named here. Capacity numbers and simulations are simplified for teaching; check the official documentation for current limits and pricing.
      </footer>
    </div>
  );
}
