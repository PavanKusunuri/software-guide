import { useCallback, useEffect, useRef, useState } from 'react';
import Problem from './Problem.jsx';
import Evolution from './Evolution.jsx';
import Playground from './Playground.jsx';
import Tech from './Tech.jsx';
import DataChapter from './DataChapter.jsx';
import InfraChapter from './InfraChapter.jsx';
import FailureChapter from './FailureChapter.jsx';
import CostChapter from './CostChapter.jsx';
import Definitions from './Definitions.jsx';
import './uber.css';

const JUMPS = [
  ['ub-problem', '💼 Problem'],
  ['ub-story', '🕰️ Scaling story'],
  ['ub-playground', '🎮 Simulator'],
  ['ub-choices', '🧰 Tech choices'],
  ['ub-database', '🗄️ Database'],
  ['ub-infra', '🌍 Infra'],
  ['ub-failures', '🧯 Failures'],
  ['ub-cost', '💰 Cost'],
  ['ub-guide', '📚 Field guide'],
];

const jump = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

export default function UberLab() {
  const [selected, setSelected] = useState('match');
  const [command, setCommand] = useState(null);
  // chapters send scenarios to the simulator; the timestamp makes repeat clicks count
  const run = useCallback((id, target) => setCommand({ id, target, t: Date.now() }), []);

  // The site navbar above is sticky and wraps differently at each width: scroll targets must clear it.
  const root = useRef(null);
  useEffect(() => {
    const menu = document.querySelector('.nb') || document.getElementById('episodes');
    if (!menu) return undefined;
    const watch = new ResizeObserver(() => root.current?.style.setProperty('--ub-menu', `${menu.offsetHeight}px`));
    watch.observe(menu);
    return () => watch.disconnect();
  }, []);

  return (
    <div className="ub" ref={root}>
      <nav className="ub-jump" aria-label="In this case study">
        {JUMPS.map(([id, label]) => <button key={id} onClick={() => jump(id)}>{label}</button>)}
      </nav>
      <Problem onSimulate={() => jump('ub-playground')} />
      <Evolution onRun={run} />
      <Playground command={command} selected={selected} onSelect={setSelected} />
      <Tech />
      <DataChapter onTry={run} />
      <InfraChapter onTry={run} />
      <FailureChapter onTry={run} />
      <CostChapter />
      <Definitions selected={selected} onSelect={setSelected} />
    </div>
  );
}
