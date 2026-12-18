import LessonSection from '../reactdive/LessonSection.jsx';
import { NL_LESSONS, NL_CATS } from './content.js';
import { NL_DEMOS } from './demos.jsx';

export default function NodeLab() {
  return (
    <LessonSection ep="nodelab" lessons={NL_LESSONS} cats={NL_CATS} demos={NL_DEMOS} storageKey="scalelab.nodelab.done"
      eyebrow="🟢 Node.js Interview Labs" heading={`${NL_LESSONS.length} Node.js questions, each with a simulator`}
      intro={<>Execution order, <b>blocking the event loop</b> (with real timing and a Worker), streams and backpressure, <b>rate limiting</b> and caching: the Node questions that follow every system-design round.</>} />
  );
}
