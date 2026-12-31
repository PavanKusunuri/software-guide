import { useCallback, useState } from 'react';
import Problem from './Problem.jsx';
import Evolution from './Evolution.jsx';
import Playground from './Playground.jsx';
import Choices from './Choices.jsx';
import DataLab from './DataLab.jsx';
import Infra from './Infra.jsx';
import Failures from './Failures.jsx';
import CostLab from './CostLab.jsx';
import Definitions from './Definitions.jsx';
import './netflix.css';

const JUMPS = [
  ['nf-problem', '💼 Problem'],
  ['nf-story', '🕰️ Scaling story'],
  ['nf-playground', '🎮 Simulator'],
  ['nf-choices', '🧰 Tech choices'],
  ['nf-data', '🗄️ Data'],
  ['nf-infra', '🌍 Infra'],
  ['nf-failures', '🧯 Failures'],
  ['nf-cost', '💰 Cost'],
  ['nf-definitions', '📚 Field guide'],
];

const jump = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

export default function NetflixLab() {
  const [selected, setSelected] = useState('api');
  const [command, setCommand] = useState(null);
  // chapters send scenarios to the simulator; the timestamp makes repeat clicks count
  const run = useCallback((scenario) => {
    if (scenario.jump) jump(scenario.jump);
    else setCommand({ ...scenario, t: Date.now() });
  }, []);

  return (
    <div className="nf">
      <nav className="nf-jump" aria-label="In this case study">
        {JUMPS.map(([id, label]) => <button key={id} onClick={() => jump(id)}>{label}</button>)}
      </nav>
      <Problem onSimulate={() => jump('nf-playground')} />
      <Evolution onRun={run} />
      <Playground command={command} selected={selected} onSelect={setSelected} />
      <Choices />
      <DataLab />
      <Infra />
      <Failures onRun={run} />
      <CostLab />
      <Definitions selected={selected} onSelect={setSelected} />
    </div>
  );
}
