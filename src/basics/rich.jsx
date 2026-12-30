/* **bold** and `code` only: enough for the beginner layer. */
export const rich = (text) => text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((p, i) => {
  if (p.startsWith('**')) return <strong key={i}>{rich(p.slice(2, -2))}</strong>;
  if (p.startsWith('`')) return <code key={i}>{p.slice(1, -1)}</code>;
  return p;
});
