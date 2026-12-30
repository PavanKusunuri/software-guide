/** Jump to another section or topic; App listens for this and keeps the browser Back button working. */
export function goTo(ep, params = {}) {
  window.dispatchEvent(new CustomEvent('scalelab:go', { detail: { ep, params } }));
}
