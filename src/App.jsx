import { useEffect, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import Catalog from './components/Catalog.jsx';
import { findItem } from './menu.js';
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

const HOME = 'home';

const readRoute = () => {
  try {
    const p = new URLSearchParams(location.search).get('ep');
    return findItem(p) ? p : HOME;
  } catch { return HOME; }
};

export default function App() {
  const [ep, setEp] = useState(readRoute);

  // Real browser history: the back/forward buttons (and swipe-back) work.
  useEffect(() => {
    const onPop = () => { setEp(readRoute()); window.scrollTo(0, 0); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const pick = (id) => {
    if (id === ep) return;
    setEp(id);
    try { history.pushState({ app: true }, '', id === HOME ? location.pathname : `?ep=${id}`); } catch { /* ignore */ }
    window.scrollTo(0, 0);
  };
  const back = () => {
    if (history.state && history.state.app) history.back();
    else pick(HOME);
  };

  const item = findItem(ep);

  return (
    <div className="app">
      <Navbar current={ep} onNavigate={pick} onHome={() => pick(HOME)} />

      {ep === HOME ? (
        <>
          <Hero onStart={() => document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' })} />
          <Catalog onOpen={pick} />
        </>
      ) : (
        <div className="crumbs">
          <button className="back" onClick={back} aria-label="Go back">← Back</button>
          <nav aria-label="Breadcrumb">
            <button onClick={() => pick(HOME)}>Home</button><span>›</span>
            <span>{item.group.name}</span><span>›</span>
            <b>{item.name}</b>
          </nav>
        </div>
      )}

      {ep === HOME ? null : ep === 'playbook' ? <Playbook key="pb" /> : ep === 'arch' ? <Architectures key="ax" /> : ep === 'aws' ? <AwsGuide key="aws" /> : ep === 'patterns' ? <DesignPatterns key="dp" /> : ep === 'security' ? <Security key="sec" /> : ep === 'whatsapp' ? <WhatsAppLab key="wa" /> : ep === 'phonepe' ? <PhonePeLab key="pp" /> : ep === 'booking' ? <BookingLab key="bk" /> : ep === 'uber' ? <UberLab key="ub" /> : ep === 'youtube' ? <YouTubeLab key="yt" /> : ep === 'instagram' ? <InstagramLab key="ig" /> :<NetflixLab key="nf" />}

      <footer className="footer">
        ScaleLab · An independent educational project, not affiliated with Amazon Web Services, Netflix, WhatsApp, Instagram, Meta, PhonePe, NPCI, BookMyShow, redBus, Uber, YouTube, Google or any other company named here. Capacity numbers and simulations are simplified for teaching; check the official documentation for current limits and pricing.
      </footer>
    </div>
  );
}
