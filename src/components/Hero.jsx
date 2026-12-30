import { Link } from '../nav/NavContext.jsx';
import { track } from '../analytics.js';
import HeroLab from './HeroLab.jsx';

export default function Hero() {
  const cta = (name) => () => track('cta_click', { cta: name, from: 'hero' });
  return (
    <header className="hero">
      <div className="hero-copy">
        <span className="eyebrow">ScaleLab · interactive engineering labs</span>
        <h1>Learn engineering by <span>breaking things.</span></h1>
        <p>An interactive engineering platform where developers learn frontend, backend, system design and distributed systems through practical simulations, real-world case studies and engineering challenges.</p>
        <div className="hero-cta">
          <Link ep="labs" className="btn primary" onClick={cta('explore-labs')}>Explore Engineering Labs</Link>
          <Link ep="interview" className="btn" onClick={cta('prepare-interviews')}>Prepare for Interviews</Link>
        </div>
        <p className="hero-note">No account needed. Your progress is saved in this browser. No CS degree? <Link ep="basics">Start here</Link>.</p>
      </div>
      <HeroLab />
    </header>
  );
}
