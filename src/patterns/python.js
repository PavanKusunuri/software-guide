/* Python versions of every pattern example.
   Each file in ./py is named after the pattern id and is plain, runnable-style Python,
   so it can be linted and tried outside the site. Vite inlines them as strings. */
const files = import.meta.glob('./py/*.py', { query: '?raw', import: 'default', eager: true });

export const PYTHON = Object.fromEntries(
  Object.entries(files).map(([path, src]) => [path.replace('./py/', '').replace('.py', ''), src.trimEnd()]),
);
