// Turns the research notes in docs/fesd/answers into text for visitors.
// The docs keep their NEEDS SOURCE notes. A sentence that carries a note is dropped here;
// the statement next to it stays.

// Wording that is addressed to the author, not to a reader.
export const NOTE = new RegExp([
  'NEEDS SOURCE', 'Source gaps', 'No public example verified',
  "\\b(?:the|topic|topic's own|this) tip\\b", "\\btip's\\b", '\\btopic text\\b',
  '\\bopened (?:page|passage|essay|lesson|in this|here|SRE|MDN)', '\\bpages? (?:we |I )?opened\\b', '\\b(?:no|not|was|were|we|\\() ?opened\\b',
  "\\bauthor's (?:own|view|reading)\\b", '\\bin this session\\b', '\\bverbatim\\b', '\\bnot (?:been )?verified\\b',
  '\\bcould not be opened\\b', '\\bpaper was not read\\b',
  '\\b(?:markup was|brackets were|backticks (?:were|are|around \\S+ were)|backticks and bold) (?:removed|as the page)', '\\b301 redirect\\b', '\\bquoted as a fragment\\b', '\\b(?:words|reports about GitHub) are not used\\b',
].join('|'), 'i');

// Splits into sentences, but never inside a quotation.
function sentences(text) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    cur += c;
    if (c === '"') quoted = !quoted;
    else if (c === '“') quoted = true;
    else if (c === '”') quoted = false;
    const ends = /[.!?]/.test(c) || (/["”)]/.test(c) && /[.!?]/.test(text[i - 1] || ''));
    if (ends && !quoted && /^\s+[A-Z“"`(]/.test(text.slice(i + 1, i + 4))) { out.push(cur.trim()); cur = ''; }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const PARENS = /\s*\((?:[^()]|\([^()]*\))*\)/g;

export function publicText(text) {
  const noAsides = text.replace(PARENS, (p) => (/NEEDS SOURCE|from the topic tip/.test(p) ? '' : p));
  return sentences(noAsides).filter((s) => !NOTE.test(s)).join(' ').trim();
}

// "No example yet" placeholders become an empty string, and the page hides the section.
export const publicExample = (text) => (/^(?:NEEDS SOURCE|No public example)/.test(text) ? '' : publicText(text));

// A bullet that lost a note stays only if what is left still states a gain or a cost.
export const publicBullets = (list) => list
  .map((raw) => [raw, publicText(raw)])
  .filter(([raw, text]) => text && (text === raw || /^(?:Gain|Cost): \S/.test(text)))
  .map(([, text]) => text);

// "url (opened; title "X"; notes)" becomes [X](url). Pages that failed to load are dropped.
export function publicSource(line) {
  const m = line.match(/^(https?:\/\/\S+)\s+\((.*)\)$/);
  if (!m) return line;
  const [, url, note] = m;
  if (!note.startsWith('opened')) return '';
  const title = note.match(/title (?:as served )?"([^"]+)"/)?.[1];
  return title ? `[${title.replace(/\[/g, '(').replace(/\]/g, ')')}](${url})` : url;
}
