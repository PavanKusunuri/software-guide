import Course from '../playbook/Course.jsx';
import { OS } from './content1.js';
import { NET, DB } from './content2.js';
import { CS_DEMOS } from './demos.js';
import './cs.css';

const CATS = {
  os: { id: 'os', label: 'Operating systems & concurrency', icon: '⚙️', color: '#ff9f43', blurb: 'Threads, locks and memory: the questions behind “why is my service slow or stuck?”' },
  net: { id: 'net', label: 'Networking', icon: '🌐', color: '#4cc9f0', blurb: 'What really happens between a click and a response.' },
  db: { id: 'db', label: 'Database internals', icon: '🗄️', color: '#3ddc84', blurb: 'How storage engines keep data fast, correct and safe.' },
};
const LESSONS = [...OS, ...NET, ...DB];

export default function CsFundamentals() {
  return (
    <Course
      ep="cs" storageKey="scalelab.cs.done" lessons={LESSONS} cats={CATS} demos={CS_DEMOS}
      labels={{ use: 'Remember', watch: 'Mistakes candidates make' }}
      eyebrow="⚙️ CS Fundamentals"
      title={`${LESSONS.length} fundamentals interviewers use to test real understanding`}
      intro={<>Frameworks change and these do not. Each lesson has a <b>simulator</b>, a plain explanation, <b>code</b> you should be able to write, and <b>real interview questions</b> with model answers. Say your answer out loud before you open one.</>}
    />
  );
}
