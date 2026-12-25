/* global importScripts, loadPyodide */
/* Code Lab Python runtime: a classic Web Worker script (loaded with ?raw and run from a Blob).
 * Python runs in the browser through Pyodide (CPython compiled to WebAssembly), downloaded
 * from the jsDelivr CDN the first time someone presses Run on a Python snippet. */

var PYODIDE_BASE = 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';
var pyReady = null;

function boot() {
  if (!pyReady) {
    importScripts(PYODIDE_BASE + 'pyodide.js');
    pyReady = loadPyodide({ indexURL: PYODIDE_BASE });
  }
  return pyReady;
}

function trimTrace(msg) {
  var lines = String(msg).replace(/\s+$/, '').split('\n');
  var at = -1;
  for (var i = 0; i < lines.length; i++) { if (lines[i].indexOf('File "<exec>"') >= 0) { at = i; break; } }
  if (at < 0) return lines.slice(-1)[0];
  return ['Traceback (most recent call last):'].concat(lines.slice(at)).join('\n');
}

onmessage = async function (e) {
  var id = e.data.id, code = e.data.code;
  try {
    if (!pyReady) postMessage({ id: id, type: 'status', text: 'loading' });
    var py = await boot();
    py.setStdout({ batched: function (t) { postMessage({ id: id, type: 'out', level: 'log', text: t }); } });
    py.setStderr({ batched: function (t) { postMessage({ id: id, type: 'out', level: 'error', text: t }); } });
    var g = py.globals.get('dict')();
    g.set('__name__', '__main__');
    postMessage({ id: id, type: 'started' });
    try { await py.runPythonAsync(code, { globals: g }); } finally { g.destroy(); }
    postMessage({ id: id, type: 'done' });
  } catch (err) {
    postMessage({ id: id, type: 'error', text: trimTrace((err && err.message) || err) });
  }
};
