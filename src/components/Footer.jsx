import { GROUPS, SECTIONS } from '../nav/routes.js';
import { SITE } from '../config.js';
import { Link } from '../nav/NavContext.jsx';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="ft-in">
        <div className="ft-brand">
          <Link ep="home" className="nb-brand"><span className="nb-logo" aria-hidden="true">⚡</span><b>ScaleLab</b></Link>
          <p>Learn engineering by breaking things: interactive labs, real-world case studies and interview practice.</p>
        </div>
        {GROUPS.map((g) => (
          <nav key={g.id} aria-label={g.label}>
            <h4>{g.label}</h4>
            {g.columns.flatMap((c) => c.items).map((id) => <Link key={id} ep={id}>{SECTIONS[id].name}</Link>)}
            {g.columns.flatMap((c) => c.links || []).map((l) => <a key={l.href} href={l.href}>{l.name}</a>)}
          </nav>
        ))}
      </div>
      <p className="ft-legal">
        ScaleLab · An independent educational project, not affiliated with Amazon, Amazon Web Services, Netflix, WhatsApp, Instagram, Meta, PhonePe, NPCI, BookMyShow, redBus, Uber, YouTube, Twitter/X, Discord, Dropbox, Razorpay, Google, Spotify or any other company named here. Descriptions of real products are simplified from public information, with each claim labelled by evidence where it matters, and are not statements about their internal systems. Capacity numbers and simulations are simplified for teaching; check the official documentation for current limits and pricing. Content last reviewed {SITE.reviewed}.
        {SITE.dsaUrl && <> · <a href={SITE.dsaUrl} rel="noopener noreferrer" target="_blank">DSA practice site</a></>}
        {SITE.repoUrl && <> · <a href={SITE.repoUrl} rel="noopener noreferrer" target="_blank">Report a mistake</a></>}
      </p>
    </footer>
  );
}
