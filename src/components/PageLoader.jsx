import { Component, useEffect, useState } from 'react';

const TIPS = [
  'Spinning up servers…',
  'Warming the cache…',
  'Balancing the load…',
  'Replicating the database…',
  'Routing packets…',
];

export default function PageLoader({ icon, name }) {
  const [tip, setTip] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTip((n) => (n + 1) % TIPS.length), 900);
    return () => clearInterval(t);
  }, []);

  return (
    <>
      {/* Outside .page-loader: its fade would trap the bar under the sticky menu. */}
      <div className="loader-bar" aria-hidden="true" />
      <div className="page-loader" role="status">
        <div className="loader-orbit" aria-hidden="true">
          <i /><i /><i />
          <span className="loader-core">{icon}</span>
        </div>
        <p className="loader-name">Loading {name}</p>
        <p className="loader-tip" key={tip} aria-hidden="true">{TIPS[tip]}</p>
      </div>
    </>
  );
}

// A page chunk can fail to download (offline, or a new deploy replaced it).
export class LoadBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="page-loader" role="alert">
        <p className="loader-name">This page didn’t load</p>
        <p className="loader-tip">Check your connection and try again.</p>
        <button className="btn primary" onClick={() => location.reload()}>Reload</button>
      </div>
    );
  }
}
