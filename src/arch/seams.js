/* The runnable "seam" example for each architecture, in JavaScript and Python.
   Files live in ./seams as <id>.js and <id>.py and run as-is (node / python3). */
const raw = import.meta.glob('./seams/*.{js,py}', { query: '?raw', import: 'default', eager: true });

export const SEAMS = {};
for (const [path, src] of Object.entries(raw)) {
  const [, id, ext] = path.match(/\.\/seams\/(.+)\.(js|py)$/);
  (SEAMS[id] ??= {})[ext === 'js' ? 'src' : 'py'] = src.trimEnd();
}
