import { useEffect, useState } from 'react';

const TIPS = [
  'Spinning up servers…',
  'Warming the cache…',
  'Balancing the load…',
  'Replicating the database…',
  'Routing packets…',
];

/* Shown only while a section's code is still downloading. It fades in after a moment, so quick loads do not flash. */
export default function PageLoader({ icon = '⚡', name = 'page' }) {
  const [tip, setTip] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTip((n) => (n + 1) % TIPS.length), 900);
    return () => clearInterval(t);
  }, []);

  return (
    <>
      <div className="loader-bar" aria-hidden="true" />
      <div className="page-loader">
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
