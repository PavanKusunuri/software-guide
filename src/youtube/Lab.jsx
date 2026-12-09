import { useCallback, useState } from 'react';
import Problem from './Problem.jsx';
import Evolution from './Evolution.jsx';
import Playground from './Playground.jsx';
import Choices from './Choices.jsx';
import DatabaseLab from './DatabaseLab.jsx';
import Infra from './Infra.jsx';
import Failures from './Failures.jsx';
import CostLab from './CostLab.jsx';
import Definitions from './Definitions.jsx';
import './youtube.css';

const JUMPS = [
  ['yt-problem', '💼 Problem'],
  ['yt-story', '🕰️ Scaling story'],
  ['yt-playground', '🎮 Simulator'],
  ['yt-choices', '🧰 Tech choices'],
  ['yt-database', '🗄️ Database'],
  ['yt-infra', '🌍 Infra'],
  ['yt-failures', '🧯 Failures'],
  ['yt-cost', '💰 Cost'],
  ['yt-definitions', '📚 Field guide'],
];

const jump = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

export default function YouTubeLab() {
  const [selected, setSelected] = useState('edge');
  const [command, setCommand] = useState(null);
  // chapters send scenarios to the simulator; the timestamp makes repeat clicks count
  const run = useCallback((scenario) => setCommand({ ...scenario, t: Date.now() }), []);

  return (
    <div className="yt">
      <nav className="yt-jump" aria-label="In this case study">
        {JUMPS.map(([id, label]) => <button key={id} onClick={() => jump(id)}>{label}</button>)}
      </nav>
      <Problem onSimulate={() => jump('yt-playground')} />
      <Evolution onRun={run} />
      <Playground command={command} selected={selected} onSelect={setSelected} />
      <Choices />
      <DatabaseLab />
      <Infra />
      <Failures onRun={run} />
      <CostLab />
      <Definitions selected={selected} onSelect={setSelected} />
    </div>
  );
}
