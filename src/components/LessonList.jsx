import { useEffect, useState } from 'react';
import { readRoute } from '../nav/routes.js';

/* A section's full list of lessons. It is long, so it starts closed on a lesson page and on
   phones: the lesson itself should be the first thing you reach. The links stay in the HTML
   either way, so search engines and prerendered pages keep them. */
export default function LessonList({ count, noun = 'lessons', children }) {
  // null = not chosen yet: open on wide screens, closed on phones. CSS decides the phone
  // case, so the prerendered page and the running app agree.
  const [open, setOpen] = useState(() => (readRoute().item ? false : null));
  const phone = typeof matchMedia === 'function' && matchMedia('(max-width: 720px)').matches;
  const shown = open ?? !phone;
  // Below the desktop width the side index is a one-line strip: keep the current lesson in view.
  // Only the strip scrolls, never the page.
  useEffect(() => {
    const strip = document.querySelector('.pb-index');
    const current = strip?.querySelector('button.on');
    if (current && strip.scrollWidth > strip.clientWidth) strip.scrollLeft += current.getBoundingClientRect().left - strip.getBoundingClientRect().left - 8;
  });
  return (
    <div className={`ll ${open === null ? 'll-auto' : open ? 'll-open' : 'll-closed'}`}>
      <button type="button" className="ll-toggle" aria-expanded={shown} onClick={() => setOpen(!shown)}>
        {shown ? 'Hide' : 'Browse'} all {count} {noun} <span aria-hidden="true">{shown ? '▴' : '▾'}</span>
      </button>
      <div className="pb-overview">{children}</div>
    </div>
  );
}
