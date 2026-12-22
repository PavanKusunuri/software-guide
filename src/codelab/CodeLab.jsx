import Methods from './Methods.jsx';
import PyTypes from './PyTypes.jsx';
import Oop from './Oop.jsx';
import { JS_TYPES, PY_TYPES } from './catalog.js';

const JS_NOTE = '▶ Every example runs right in your browser, in an isolated Web Worker. Edit the code and press Run (or Ctrl/⌘ + Enter).';
const PY_NOTE = '▶ Python runs in your browser too, using Pyodide (CPython compiled to WebAssembly). The first Run downloads about 10 MB, then it is instant.';

/* The four Code Lab pages. Loaded lazily from App.jsx so none of this weighs on the other sections. */
export default function CodeLab({ ep }) {
  if (ep === 'pymethods') {
    return (
      <Methods key="py" ep="pymethods" lang="py" types={PY_TYPES}
        eyebrow="🐍 Python methods, animated"
        title="Every list, str, dict, tuple and set method, with a picture of what it does"
        lead="Pick a type, pick a method, press play and watch the boxes move. Then edit the example and run it. Includes the operators and built-ins you use with each type every day."
        runtimeNote={PY_NOTE} />
    );
  }
  if (ep === 'pytypes') return <PyTypes key="pt" />;
  if (ep === 'oop') return <Oop key="oop" />;
  return (
    <Methods key="js" ep="jsmethods" lang="js" types={JS_TYPES}
      eyebrow="🟨 JavaScript methods, animated"
      title="Every Array, String and Object method: press play and watch it work"
      lead="Pick a type, pick a method, press play and watch what it does to the data. No magic: just boxes moving. Then edit the example and run it yourself."
      runtimeNote={JS_NOTE} />
  );
}
