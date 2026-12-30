import PlainWords from './PlainWords.jsx';
import PLAIN from './plain/cases.js';

export default function CaseWords({ id }) {
  return PLAIN[id] ? <div className="pw-case"><PlainWords entry={PLAIN[id]} /></div> : null;
}
