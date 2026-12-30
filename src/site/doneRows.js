/* Turns completion lists ([storageKey, count]) into named rows, with the section's size where it is known. */
export function doneRows(counts, sections, totals) {
  return counts.filter(([, n]) => n > 0).map(([key, n]) => {
    const id = key.replace(/^scalelab\./, '').replace(/\.done$/, '');
    let name = sections[id]?.name;
    let total = totals[id];
    if (id.startsWith('learn.')) {
      const ep = `dev-${id.slice(6)}`;
      name = sections[ep]?.name;
      total = totals[ep];
    } else if (id === 'sql.quiz') name = 'SQL Course: quizzes';
    else if (id === 'sql.challenges') name = 'SQL Course: challenges';
    else if (id === 'js') { name = 'JavaScript Deep Dive and ES versions'; total = (totals.js || 0) + (totals.jses || 0); }
    return { key, name: name || id, n, total: total && n <= total ? total : null };
  }).sort((a, b) => a.name.localeCompare(b.name));
}
