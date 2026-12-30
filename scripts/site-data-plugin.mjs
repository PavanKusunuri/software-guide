/* Vite plugin: works out the search index, counts and titles from the lessons at build time, so the browser
   gets a small data file instead of every lesson. See src/nav/buildIndex.js. */
import { build } from 'esbuild';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const MODULES = {
  'virtual:tracks': ['TRACK_INFO'],
  'virtual:site-summary': ['COUNTS', 'COUNT_LABEL', 'HOME_STEPS', 'PLAYBOOK'],
  'virtual:site-index': ['INDEX'],
  'virtual:site-meta': ['META'],
  'virtual:site-titles': ['TITLES'],
  'virtual:site-related': ['RELATED'],
};

/* While the index itself is being built, `virtual:tracks` is read straight from the lessons. */
const realTracks = (root) => ({
  name: 'real-tracks',
  setup(b) {
    b.onResolve({ filter: /^virtual:tracks$/ }, () => ({ path: join(root, 'src/learn/tracks.js') }));
  },
});

async function compute(root) {
  const out = await build({
    entryPoints: [join(root, 'src/nav/buildIndex.js')],
    bundle: true, write: false, metafile: true, format: 'esm', platform: 'node', logLevel: 'silent',
    absWorkingDir: root, plugins: [realTracks(root)],
    // Vite-only globs load code samples; titles and counts do not need them.
    define: { 'import.meta.glob': 'noGlob' }, banner: { js: 'const noGlob = () => ({});' },
  });
  // A real file (not a data: URL) keeps error messages readable. The name changes per build because Node caches imports.
  const dir = await mkdtemp(join(tmpdir(), 'site-data-'));
  const file = join(dir, 'index.mjs');
  let data;
  try {
    await writeFile(file, out.outputFiles[0].contents);
    data = await import(pathToFileURL(file).href);
  } finally { await rm(dir, { recursive: true, force: true }); }
  return { data, files: Object.keys(out.metafile.inputs).map((f) => join(root, f)) };
}

export default function siteData() {
  let root;
  let result;
  return {
    name: 'site-data',
    configResolved(c) { root = c.root; },
    buildStart() { result = null; },
    resolveId(id) { return MODULES[id] ? `\0${id}` : null; },
    async load(id) {
      const names = id.startsWith('\0virtual:') && MODULES[id.slice(1)];
      if (!names) return null;
      result ||= compute(root);
      const { data, files } = await result;
      files.forEach((f) => this.addWatchFile(f));
      return names.map((n) => `export const ${n} = JSON.parse(${JSON.stringify(JSON.stringify(data[n]))});`).join('\n');
    },
    /* Dev server: a changed lesson can change a title or a count. */
    async handleHotUpdate({ file, server, modules }) {
      if (!result || !(await result.catch(() => ({ files: [file] }))).files.includes(file)) return undefined;
      result = null;
      const mine = Object.keys(MODULES).map((m) => server.moduleGraph.getModuleById(`\0${m}`)).filter(Boolean);
      return [...new Set([...modules, ...mine])];
    },
  };
}
