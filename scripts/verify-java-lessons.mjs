/* Compiles and runs every Java example in the Core CS concurrency and Java lessons, and compares what it prints with its
   "// Output:" lines: `node scripts/verify-java-lessons.mjs` (needs JDK 21+). */
import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { CS_CONC2 } from '../src/lessons/csMore/conc.js';
import { CS_JAVA } from '../src/lessons/gapFill/java.js';

const run = promisify(execFile);
let bad = 0;
async function verify(l) {
  const src = l.example.code.src;
  const want = [...src.matchAll(/^\/\/ Output: (.*)$/gm)].map((m) => m[1]).join('\n');
  const main = [...src.matchAll(/^class (\w+)/gm)].map((m) => ({ n: m[1], i: m.index })).filter((c) => c.i < src.indexOf('public static void main')).at(-1).n;
  const dir = mkdtempSync(join(tmpdir(), 'jl-'));
  try {
    writeFileSync(join(dir, `${main}.java`), src);
    await run('javac', ['-Xlint:all', '-Werror', '-d', dir, join(dir, `${main}.java`)]);
    const got = (await run('java', ['-cp', dir, main], { timeout: 60000 })).stdout.trim();
    if (!want || got !== want) throw new Error(`expected:\n${want}\ngot:\n${got}`);
    console.log(`ok   ${l.id}`);
  } catch (e) {
    bad += 1;
    console.log(`FAIL ${l.id}\n${e.stderr || e.message}`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
/* Two at a time: several examples check timing, so do not overload the machine. */
const todo = [...CS_JAVA, ...CS_CONC2].filter((l) => l.example?.code);
await Promise.all([0, 1].map(async () => { while (todo.length) await verify(todo.shift()); }));
process.exit(bad ? 1 : 0);
