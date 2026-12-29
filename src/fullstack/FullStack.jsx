import { Course } from '../playbook/Playbook.jsx';
import { FS_LESSONS, FS_CATS } from './content/index.js';
import { FS_DEMOS } from './demos.js';
import '../security/security.css';
import './fullstack.css';

export default function FullStack() {
  return (
    <Course
      ep="fullstack" storageKey="scalelab.fullstack.done" eyebrow="🧰 Full-Stack Skills"
      title={`${FS_LESSONS.length} everyday skills between “it works on my laptop” and “it works for users”`}
      intro={<><b>ORM</b>, <b>testing</b> and <b>deployment</b>: the parts of the job that tutorials often skip. Every lesson has a problem you will meet, a <b>simulator</b> to break, a plain-English <b>explanation</b>, real <b>code</b> and a <b>quick check</b>.</>}
      lessons={FS_LESSONS} cats={FS_CATS} demos={FS_DEMOS}
    />
  );
}
