/* Runs every code sample and puzzle in the JavaScript Interview Prep section on real Node
   and compares the output with what the page claims. Usage: node scripts/verify-jsprep.mjs */
import { LESSONS, PUZZLES, BY_ID } from '../src/jsprep/content/index.js';
import { runCode } from '../src/jsprep/run.js';
import { simulate, PRESETS } from '../src/jsprep/sim.js';

let bad = 0, ok = 0;
const check = (name, got, want) => {
  if (got.trim() === want.trim()) { ok++; return; }
  bad++;
  console.log(`✗ ${name}\n--- expected\n${want}\n--- got\n${got}\n`);
};
// Run each sample from a fresh macrotask so process.nextTick ordering matches a normal script
const fresh = (src) => new Promise((resolve) => setImmediate(() => runCode(src).then(resolve)));

for (const l of LESSONS) {
  for (const c of l.codes) {
    if (c.out === undefined) continue;
    check(`lesson ${l.id} · ${c.title}`, await fresh(c.src), c.out);
  }
}
for (const [i, p] of PUZZLES.entries()) check(`puzzle ${i + 1} (${p.tag})`, await fresh(p.code), p.out);
for (const p of PRESETS) {
  const frames = simulate(p.ops);
  check(`event-loop preset ${p.id}`, frames.at(-1).out.join('\n'), await fresh(p.code));
}

// structure checks
const ids = new Set();
for (const l of LESSONS) {
  if (ids.has(l.id)) { bad++; console.log('✗ duplicate id', l.id); }
  ids.add(l.id);
  for (const r of l.related) if (!BY_ID[r]) { bad++; console.log(`✗ ${l.id}: unknown related "${r}"`); }
  for (const f of ['title', 'tagline', 'ask', 'idea', 'codes', 'traps', 'qa']) if (!l[f]?.length) { bad++; console.log(`✗ ${l.id}: missing ${f}`); }
}
console.log(`\n${LESSONS.length} lessons, ${PUZZLES.length} puzzles · ${ok} checks passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
