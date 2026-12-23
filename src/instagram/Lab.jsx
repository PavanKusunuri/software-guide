import { useCallback, useEffect, useRef, useState } from 'react';
import Playground from './Playground.jsx';
import Story, { Problem } from './Story.jsx';
import Choices from './Choices.jsx';
import RankLab from './RankLab.jsx';
import DataLab from './DataLab.jsx';
import Infra from './Infra.jsx';
import Failure from './Failure.jsx';
import Cost from './Cost.jsx';
import Design from './Design.jsx';
import Definitions from './Definitions.jsx';
import './instagram.css';

const JUMPS = [
  ['ig-problem', '1 · Problem'],
  ['ig-early', '2 · Early design'],
  ['ig-pains', '3 · Pains'],
  ['ig-playground', '🎮 Simulator'],
  ['ig-choices', '4 · Tech choices'],
  ['ig-rank', '🧠 Ranking lab'],
  ['ig-data', '5 · Databases'],
  ['ig-infra', '6 · Infra'],
  ['ig-failure', '7 · Failures'],
  ['ig-cost', '8 · Cost'],
  ['ig-design', '📐 Design sheet'],
  ['ig-definitions', '📚 Field guide'],
];

export default function InstagramLab() {
  // a chapter asks the simulator to load a scenario; the timestamp makes repeats count
  const [request, setRequest] = useState(null);
  const run = useCallback((id) => setRequest({ id, t: Date.now() }), []);

  // the sticky site menu wraps to different heights, so measure it for scroll targets
  const root = useRef(null);
  useEffect(() => {
    const menu = document.querySelector('.menu');
    if (!menu) return undefined;
    const sync = () => root.current?.style.setProperty('--ig-menu', `${menu.offsetHeight}px`);
    sync();
    const watch = new ResizeObserver(sync);
    watch.observe(menu);
    return () => watch.disconnect();
  }, []);

  return (
    <div className="ig" ref={root}>
      <nav className="ig-jump" aria-label="In this case study">
        {JUMPS.map(([id, label]) => (
          <button key={id} onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })}>{label}</button>
        ))}
      </nav>
      <Problem />
      <Story run={run} />
      <Playground request={request} />
      <Choices run={run} />
      <RankLab />
      <DataLab run={run} />
      <Infra run={run} />
      <Failure run={run} />
      <Cost />
      <Design />
      <Definitions />
    </div>
  );
}
