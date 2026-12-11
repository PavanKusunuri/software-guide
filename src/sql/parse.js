/* Tiny helpers: syntax highlighting tokens, clause splitting, plain-English explanation. */

export const KEYWORDS = new Set(['SELECT','FROM','WHERE','AND','OR','NOT','IN','BETWEEN','LIKE','IS','NULL','ORDER','BY','GROUP','HAVING','LIMIT','OFFSET','DISTINCT','AS','JOIN','INNER','LEFT','RIGHT','FULL','OUTER','CROSS','ON','INSERT','INTO','VALUES','UPDATE','SET','DELETE','CREATE','TABLE','PRIMARY','KEY','INTEGER','TEXT','DEFAULT','ASC','DESC','COUNT','SUM','AVG','MIN','MAX','CASE','WHEN','THEN','ELSE','END','EXISTS','UNION','ALL','DROP','ALTER','ADD','COLUMN','UNIQUE','REFERENCES','FOREIGN','ROUND','COALESCE','LENGTH','UPPER','LOWER']);

/** Split SQL into [{t:'kw'|'str'|'num'|'id'|'op'|'ws', s}] for highlighting. */
export function tokenize(sql) {
  const out = [];
  const re = /('(?:[^']|'')*'?)|(--[^\n]*)|(\s+)|(\d+(?:\.\d+)?)|([A-Za-z_][A-Za-z0-9_]*)|(.)/g;
  let m;
  while ((m = re.exec(sql))) {
    if (m[1]) out.push({ t: 'str', s: m[1] });
    else if (m[2]) out.push({ t: 'cm', s: m[2] });
    else if (m[3]) out.push({ t: 'ws', s: m[3] });
    else if (m[4]) out.push({ t: 'num', s: m[4] });
    else if (m[5]) out.push({ t: KEYWORDS.has(m[5].toUpperCase()) ? 'kw' : 'id', s: m[5] });
    else out.push({ t: 'op', s: m[6] });
  }
  return out;
}

const CLAUSES = [
  ['SELECT', /^SELECT\b/i], ['FROM', /^FROM\b/i],
  ['JOIN', /^((INNER|LEFT(\s+OUTER)?|RIGHT(\s+OUTER)?|FULL(\s+OUTER)?|CROSS)\s+)?JOIN\b/i],
  ['WHERE', /^WHERE\b/i], ['GROUP BY', /^GROUP\s+BY\b/i], ['HAVING', /^HAVING\b/i],
  ['ORDER BY', /^ORDER\s+BY\b/i], ['LIMIT', /^LIMIT\b/i],
];

/** Split a single SELECT into its top-level clauses (ignores anything inside brackets or quotes). */
export function splitClauses(sql) {
  const s = sql.replace(/;\s*$/, '').replace(/--[^\n]*/g, ' ');
  const found = [];
  let depth = 0;
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (c === "'") { i += 1; while (i < s.length && !(s[i] === "'" && s[i + 1] !== "'")) { if (s[i] === "'") i += 1; i += 1; } continue; }
    if (c === '(') depth += 1;
    else if (c === ')') depth -= 1;
    else if (depth === 0 && (i === 0 || /\W/.test(s[i - 1]))) {
      const rest = s.slice(i);
      for (const [name, re] of CLAUSES) {
        const m = rest.match(re);
        if (m) { found.push({ name, at: i, head: m[0] }); i += m[0].length - 1; break; }
      }
    }
  }
  return found.map((f, k) => ({
    name: f.name, head: f.head,
    text: s.slice(f.at + f.head.length, k + 1 < found.length ? found[k + 1].at : s.length).trim(),
  }));
}

const OPS = [
  [/\bIS\s+NOT\s+NULL\b/gi, 'is not empty'], [/\bIS\s+NULL\b/gi, 'is empty (NULL)'],
  [/\bNOT\s+LIKE\b/gi, 'does not match'], [/\bLIKE\b/gi, 'matches the pattern'],
  [/\bNOT\s+IN\b/gi, 'is not one of'], [/\bIN\b/gi, 'is one of'],
  [/\bBETWEEN\b/gi, 'is between'], [/>=/g, 'is at least'], [/<=/g, 'is at most'],
  [/<>|!=/g, 'is not'], [/>/g, 'is greater than'], [/</g, 'is less than'], [/=/g, 'equals'],
];
function sayCond(t) {
  let r = t;
  for (const [re, w] of OPS) r = r.replace(re, ` ${w} `);
  return r.replace(/\s+/g, ' ').replace(/\bAND\b/gi, '**and**').replace(/\bOR\b/gi, '**or**').trim();
}

/** Plain-English walkthrough, one line per clause. Returns [{clause, text}]. */
export function explain(sql) {
  const first = (sql.trim().match(/^\w+/) || [''])[0].toUpperCase();
  const t = sql.trim().replace(/;\s*$/, '');
  if (first === 'INSERT') {
    const m = t.match(/INSERT\s+INTO\s+(\w+)/i);
    return [{ clause: 'INSERT', text: `Add a **new row** to the \`${m ? m[1] : 'table'}\` table, using the values you listed.` }];
  }
  if (first === 'UPDATE') {
    const m = t.match(/UPDATE\s+(\w+)\s+SET\s+([\s\S]*?)(\s+WHERE\s+([\s\S]*))?$/i);
    if (!m) return [];
    const o = [{ clause: 'UPDATE', text: `Change existing rows in \`${m[1]}\`: set ${m[2].trim()}.` }];
    o.push({ clause: 'WHERE', text: m[4] ? `…but **only** rows where ${sayCond(m[4])}.` : '⚠️ No WHERE, so **every row** in the table will change!' });
    return o;
  }
  if (first === 'DELETE') {
    const m = t.match(/DELETE\s+FROM\s+(\w+)(\s+WHERE\s+([\s\S]*))?$/i);
    if (!m) return [];
    return [{ clause: 'DELETE', text: `Remove rows from \`${m[1]}\`.` }, { clause: 'WHERE', text: m[3] ? `…only rows where ${sayCond(m[3])}.` : '⚠️ No WHERE, so **every row** will be deleted!' }];
  }
  if (first === 'CREATE') return [{ clause: 'CREATE', text: 'Build a **new table** with the columns you described.' }];
  if (first !== 'SELECT') return [];
  const out = [];
  for (const c of splitClauses(t)) {
    const x = c.text;
    switch (c.name) {
      case 'FROM': out.push({ clause: 'FROM', text: `Start with the \`${x.split(/\s+/)[0]}\` table${/,/.test(x) ? ' (and the others listed)' : ''}.` }); break;
      case 'JOIN': {
        const kind = c.head.trim().toUpperCase().replace(/\s+JOIN$/, '').replace('JOIN', 'INNER') || 'INNER';
        const [tbl, ...on] = x.split(/\s+ON\s+/i);
        const how = { INNER: 'keep only rows that match on both sides', LEFT: 'keep **every** left row, even with no match', RIGHT: 'keep **every** right row, even with no match', FULL: 'keep **every** row from both sides', CROSS: 'pair every row with every row' }[kind.split(/\s/)[0]] || 'combine rows';
        out.push({ clause: `${kind} JOIN`, text: `Bring in \`${tbl.trim().split(/\s+/)[0]}\`${on.length ? ` where ${sayCond(on.join(' '))}` : ''} and ${how}.` });
        break;
      }
      case 'WHERE': out.push({ clause: 'WHERE', text: `Keep only rows where ${sayCond(x)}.` }); break;
      case 'GROUP BY': out.push({ clause: 'GROUP BY', text: `Bundle rows that share the same **${x}** into groups.` }); break;
      case 'HAVING': out.push({ clause: 'HAVING', text: `Keep only the groups where ${sayCond(x)}.` }); break;
      case 'SELECT': out.push({ clause: 'SELECT', text: x === '*' ? 'Show **all columns**.' : /^DISTINCT/i.test(x) ? `Show ${x.replace(/^DISTINCT\s+/i, '')}, with **duplicates removed**.` : `Show: ${x}.` }); break;
      case 'ORDER BY': out.push({ clause: 'ORDER BY', text: `Sort by ${x.replace(/\bDESC\b/gi, '(biggest first)').replace(/\bASC\b/gi, '(smallest first)')}.` }); break;
      case 'LIMIT': out.push({ clause: 'LIMIT', text: `Stop after **${x.split(/\s+/)[0]}** rows.` }); break;
      default:
    }
  }
  // order the story the way SQL actually thinks
  const rank = { FROM: 1, 'INNER JOIN': 2, 'LEFT JOIN': 2, 'RIGHT JOIN': 2, 'FULL JOIN': 2, 'CROSS JOIN': 2, WHERE: 3, 'GROUP BY': 4, HAVING: 5, SELECT: 6, 'ORDER BY': 7, LIMIT: 8 };
  return out.sort((a, b) => (rank[a.clause] || 2) - (rank[b.clause] || 2));
}

/** For a one-table query with WHERE, return {from, where} so the visual can test every row. */
export function filterParts(sql) {
  const cl = splitClauses(sql);
  const get = (n) => cl.find((c) => c.name === n);
  const from = get('FROM');
  const where = get('WHERE');
  if (!from || !where || get('JOIN') || get('GROUP BY') || /,|\(/.test(from.text)) return null;
  return { from: from.text, where: where.text };
}

/** Split a script into statements on ; (ignoring ; inside quotes). */
export function statements(sql) {
  const out = []; let cur = ''; let q = false;
  for (let i = 0; i < sql.length; i += 1) {
    const c = sql[i];
    if (c === "'") q = !q;
    if (c === ';' && !q) { if (cur.trim()) out.push(cur.trim()); cur = ''; } else cur += c;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
