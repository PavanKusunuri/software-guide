import { useCallback, useEffect, useRef, useState } from 'react';
import Problem from './Problem.jsx';
import KeyLab from './KeyLab.jsx';
import RedirectLab from './RedirectLab.jsx';
import Playground from './Playground.jsx';
import DataLab from './DataLab.jsx';
import Failure from './Failure.jsx';
import Design from './Design.jsx';
import Definitions from './Definitions.jsx';
import './shortener.css';

const JUMPS = [
  ['us-problem', '1 · Problem'],
  ['us-codes', '2 · Short codes'],
  ['us-redirect', '3 · Redirect'],
  ['us-playground', '🎮 Simulator'],
  ['us-data', '4 · Sharding'],
  ['us-failure', '5 · Failures'],
  ['us-design', '📐 Design sheet'],
  ['us-definitions', '📚 Field guide'],
];

export default function ShortenerLab() {
  // a chapter asks the simulator to load a scenario; the timestamp makes repeats count
  const [request, setRequest] = useState(null);
  const run = useCallback((id) => setRequest({ id, t: Date.now() }), []);

  // the sticky site menu wraps to different heights, so measure it for scroll targets
  const root = useRef(null);
  useEffect(() => {
    const menu = document.querySelector('.menu');
    if (!menu) return undefined;
    const sync = () => root.current?.style.setProperty('--us-menu', `${menu.offsetHeight}px`);
    sync();
    const watch = new ResizeObserver(sync);
    watch.observe(menu);
    return () => watch.disconnect();
  }, []);

  return (
    <div className="us" ref={root}>
      <nav className="us-jump" aria-label="In this case study">
        {JUMPS.map(([id, label]) => (
          <button key={id} onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })}>{label}</button>
        ))}
      </nav>
      <Problem />
      <KeyLab run={run} />
      <RedirectLab run={run} />
      <Playground request={request} />
      <DataLab />
      <Failure run={run} />
      <Design />
      <Definitions />
    </div>
  );
}
