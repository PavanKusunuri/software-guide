/* Checks that every topic in system-design-topics.mjs really has a page, and writes SYSTEM-DESIGN-COVERAGE.md.
   `--check` only compares: it fails if a place is missing or the file is out of date. */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import siteData from './site-data-plugin.mjs';
import { ADDED, GROUPS, SKIPPED, SOURCES } from './system-design-topics.mjs';
import { SHEETS } from '../src/interview/cheats.js';
import { TABLE_SHEETS } from '../src/interview/cheatTables.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const plugin = siteData();
plugin.configResolved({ root });
plugin.buildStart();
const code = await plugin.load.call({ addWatchFile() {} }, '\0virtual:site-index');
const { INDEX } = await import(`data:text/javascript,${encodeURIComponent(code)}`);

const pages = Object.fromEntries(INDEX.map((i) => [i.key, [i.title, `/${i.ep}/${i.item || ''}`]]));
for (const s of [...SHEETS, ...TABLE_SHEETS]) pages[`sheet:${s.id}`] = [`Sheet: ${s.title}`, `/interview/cheats?c=${s.id}`];
const tabs = { framework: 'Answer framework', estimate: 'Estimation toolkit', plan: 'Study plan' };
for (const [id, name] of Object.entries(tabs)) pages[`interview/${id}`] = [name, `/interview/${id}`];

const isNew = (ref) => { const [ep, id] = ref.split(':'); return ADDED[ep] === '*' || Boolean(ADDED[ep]?.split(' ').includes(id)); };
const missing = [];
const counts = { had: 0, extended: 0, added: 0 };
const NAMES = { had: 'already here', extended: 'extended', added: '**added**' };
const sections = GROUPS.map(([group, rows]) => {
  const lines = rows.map(([topic, src, refs]) => {
    const places = refs.split(' ');
    places.filter((r) => !pages[r]).forEach((r) => missing.push(`${topic}: ${r}`));
    const fresh = places.filter(isNew).length;
    const status = !fresh ? 'had' : fresh === places.length ? 'added' : 'extended';
    counts[status] += 1;
    return `| ${topic} | ${src.split('').join(' ')} | ${NAMES[status]} | ${places.map((r) => (pages[r] ? `${pages[r][0]} \`${pages[r][1]}\`` : `MISSING ${r}`)).join('<br>')} |`;
  });
  return `## ${group}\n\n| Topic | Found in | Status | Where |\n|---|---|---|---|\n${lines.join('\n')}`;
});
for (const [ep, ids] of Object.entries(ADDED)) if (ids !== '*') ids.split(' ').filter((id) => !pages[`${ep}:${id}`]).forEach((id) => missing.push(`added list: ${ep}:${id}`));

const total = counts.had + counts.extended + counts.added;
const n = (ep) => ADDED[ep].split(' ').length;
const md = `# System-design coverage

> Written by \`node scripts/audit-system-design.mjs\` from \`scripts/system-design-topics.mjs\`. Do not edit by hand.
> Every place below is checked against the real pages of the site.

**${total - missing.length} of ${total} topics covered.** ${counts.had} were already here, ${counts.extended} were extended and ${counts.added} were added in December 2026: ${n('playbook')} Playbook lessons, ${n('problems')} design problems, ${n('lld')} machine-coding problems, ${n('sheet')} trade-off sheets and the Library (${INDEX.filter((i) => i.ep === 'library').length} pages).

The status compares with the guide as it was before the comparison. "Covered" means that there is a page that teaches it, checked twice: first against the list of topics, then row by row against the text of the linked pages. It does not mean that every article linked in a collection was read.

## Sources

| Key | Collection |
|---|---|
${Object.entries(SOURCES).map(([k, [name, url]]) => `| ${k} | [${name}](${url}) |`).join('\n')}

${sections.join('\n\n')}

## Left out on purpose

| Topic | Found in | Reason |
|---|---|---|
${SKIPPED.map(([t, s, why]) => `| ${t} | ${s.split('').join(' ')} | ${why} |`).join('\n')}
`;

const file = `${root}SYSTEM-DESIGN-COVERAGE.md`;
if (missing.length) { console.error(`Missing pages:\n${missing.join('\n')}`); process.exitCode = 1; }
if (process.argv.includes('--check')) {
  if ((await readFile(file, 'utf8').catch(() => '')) !== md) { console.error('SYSTEM-DESIGN-COVERAGE.md is out of date: run node scripts/audit-system-design.mjs'); process.exitCode = 1; }
} else await writeFile(file, md);
console.log(`${total} topics: ${counts.had} already here, ${counts.extended} extended, ${counts.added} added, ${missing.length} missing`);
