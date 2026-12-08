import { useState } from 'react';
import Playground from './Playground.jsx';
import RaceLab from './RaceLab.jsx';
import FlowLab from './FlowLab.jsx';
import SegmentLab from './SegmentLab.jsx';
import Design from './Design.jsx';
import Definitions from './Definitions.jsx';
import './booking.css';

const JUMPS = [
  ['bk-playground', '🎮 Scale it'],
  ['bk-race', '🏁 Seat race'],
  ['bk-flows', '🧨 Payment failures'],
  ['bk-bus', '🚌 Bus seats'],
  ['bk-design', '📐 Design sheet'],
  ['bk-definitions', '📚 Field guide'],
];

export default function BookingLab() {
  const [selected, setSelected] = useState('lock');
  return (
    <div className="bk">
      <nav className="bk-jump" aria-label="In this case study">
        {JUMPS.map(([id, label]) => (
          <button key={id} onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })}>{label}</button>
        ))}
      </nav>
      <Playground selected={selected} onSelect={setSelected} />
      <RaceLab />
      <FlowLab />
      <SegmentLab />
      <Design />
      <Definitions selected={selected} onSelect={setSelected} />
    </div>
  );
}
