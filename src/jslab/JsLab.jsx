import LessonSection from '../reactdive/LessonSection.jsx';
import { JL_LESSONS, JL_CATS } from './content.js';
import { JL_DEMOS } from './demos.jsx';

export default function JsLab() {
  return (
    <LessonSection ep="jslab" lessons={JL_LESSONS} cats={JL_CATS} demos={JL_DEMOS} storageKey="scalelab.jslab.done"
      eyebrow="🟨 JavaScript Interview Labs" heading={`${JL_LESSONS.length} JavaScript questions you can run`}
      intro={<>The classic questions (<b>this</b>, the closure loop bug, <b>==</b> vs <b>===</b>, copying, Promise combinators, debounce) with the <b>real code running</b> in the demo, a 30-second answer, follow-ups and a quick check.</>} />
  );
}
