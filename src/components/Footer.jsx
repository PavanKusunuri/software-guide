import { GROUPS, SECTIONS } from '../nav/routes.js';
import { Link } from '../nav/NavContext.jsx';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="ft-in">
        <div className="ft-brand">
          <Link ep="home" className="nb-brand"><span className="nb-logo" aria-hidden="true">⚡</span><b>ScaleLab</b></Link>
          <p>Learn software engineering by playing: system design, patterns, Node.js, AWS and security.</p>
        </div>
        {GROUPS.map((g) => (
          <nav key={g.id} aria-label={g.label}>
            <h4>{g.label}</h4>
            {g.columns.flatMap((c) => c.items).map((id) => <Link key={id} ep={id}>{SECTIONS[id].name}</Link>)}
          </nav>
        ))}
      </div>
      <p className="ft-legal">
        ScaleLab · An independent educational project, not affiliated with Amazon, Amazon Web Services, Netflix, WhatsApp, Instagram, Meta, PhonePe, NPCI, BookMyShow, redBus, Uber, YouTube, Twitter/X, Discord, Dropbox, Razorpay, Google, Spotify or any other company named here. Capacity numbers and simulations are simplified for teaching; check the official documentation for current limits and pricing.
      </p>
    </footer>
  );
}
