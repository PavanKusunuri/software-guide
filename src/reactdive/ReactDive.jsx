import LessonSection from './LessonSection.jsx';
import { RD_LESSONS, RD_CATS } from './content.js';
import { RD_DEMOS } from './demos.jsx';

export default function ReactDive() {
  return (
    <LessonSection ep="react" lessons={RD_LESSONS} cats={RD_CATS} demos={RD_DEMOS} storageKey="scalelab.react.done"
      eyebrow="⚛️ React Deep Dive" heading={`${RD_LESSONS.length} React lessons, each one interactive`}
      intro={<>One concept per lesson: the <b>interview question</b>, a <b>30-second answer</b>, a <b>live demo with render counters</b> so you can see what re-renders and why, the code to remember, the <b>follow-ups</b> and a quick check.</>} />
  );
}
