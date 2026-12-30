/* Product events through the analytics the site already uses (Vercel Web Analytics: no cookies).
   Nothing personal is sent: only an event name and a short label such as a section id. Events are sent
   only from production builds, and never when the browser asks not to be tracked. */
import { track as send } from '@vercel/analytics';
import { readRoute } from './nav/routes.js';
import { pageKey, visit, doneCounts } from './nav/store.js';

const optedOut = () => typeof navigator === 'undefined' || navigator.doNotTrack === '1' || Boolean(navigator.globalPrivacyControl);
const sent = new Set();

/* `once`: report a given name and label a single time per visit, so dragging a slider is one event. */
export function track(name, props, { once = false } = {}) {
  if (!import.meta.env?.PROD || optedOut()) return;
  if (once) {
    const key = `${name}:${JSON.stringify(props || {})}`;
    if (sent.has(key)) return;
    sent.add(key);
  }
  try { send(name, props); } catch { /* analytics must never break the page */ }
}

/* Recently viewed, lesson starts and completions, and returning visitors, without touching each section.
   A page counts once you have stayed on it briefly; a completion is one more item in any section's done list. */
const SETTLE = 1500;
/* The boxes that hold demos and labs across sections. */
const SIMULATORS = '.pb-demo, .pbl-demo, .pb-stage, .bs-demo, #ck-play, #ck-lab, .al-lab, .panel.controls, .cs .section, .ax-player, .sq-play';

export function startMetrics() {
  let timer;
  const settle = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const { ep, item } = readRoute();
      if (ep === 'home' || ep === 'progress' || ep === 'about') return;
      visit(pageKey(ep, item));
      if (item) track('lesson_start', { section: ep, lesson: item }, { once: true });
    }, SETTLE);
  };
  ['sl:route', 'sl:url', 'popstate'].forEach((e) => window.addEventListener(e, settle));
  settle();

  /* Using a simulator counts once per page and visit: any control inside a demo or lab. */
  const use = (e) => {
    if (!e.target.closest?.(SIMULATORS) || !e.target.closest('button, input, select, textarea')) return;
    const { ep, item } = readRoute();
    track('simulator_interaction', { section: ep, ...(item ? { lab: item } : {}) }, { once: true });
  };
  document.addEventListener('click', use, true);
  document.addEventListener('input', use, true);

  const total = () => doneCounts().reduce((n, [, c]) => n + c, 0);
  let last = total();
  document.addEventListener('click', () => setTimeout(() => {
    const now = total();
    if (now === last + 1) track('lesson_complete', { section: readRoute().ep });
    last = now;
  }, 1200), true);

  try {
    const today = new Date().toISOString().slice(0, 10);
    const seen = localStorage.getItem('scalelab.visit');
    if (seen && seen !== today) track('returning_visit');
    localStorage.setItem('scalelab.visit', today);
  } catch { /* storage unavailable */ }
}
