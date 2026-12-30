/* Product events through the analytics the site already uses (Vercel Web Analytics: no cookies).
   Nothing personal is sent: only an event name and a short label such as a section id. Events are sent
   only from production builds, and never when the browser asks not to be tracked. */
import { track as send } from '@vercel/analytics';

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
