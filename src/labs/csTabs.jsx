import { useState } from 'react';
import { Seg } from '../playbook/ui.jsx';
import { SchedulerDemo, PagingDemo, GcDemo, EventLoopDemo } from './csA.jsx';
import './labs.css';

/* Two related simulators in one lesson. */
function Pair({ items }) {
  const [i, setI] = useState(0);
  const Lab = items[i][1];
  return <><Seg value={i} onChange={setI} options={items.map(([l], v) => ({ v, l }))} /><Lab key={i} /></>;
}
export const MemoryLab = () => <Pair items={[['Page replacement', PagingDemo], ['Garbage collection', GcDemo]]} />;
export const SchedulingLab = () => <Pair items={[['Four jobs, one core', SchedulerDemo], ['Threads or an event loop?', EventLoopDemo]]} />;
