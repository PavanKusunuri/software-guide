/* e(label, how, value, unit): the value is calculated here in code, so the numbers in the guide cannot be mistyped.
   unit 'B' prints bytes, '$' prints money, anything else is printed after the number. */
export const e = (label, how, value, unit = '') => ({ label, how, value, unit });
export const p = (name, ...steps) => ({ name, steps });
export const d = (t, text) => ({ t, d: text });
export const f = (q, a) => ({ q, a });
export const DAY = 86400;
export const K = 1e3; export const M = 1e6; export const G = 1e9; export const T = 1e12; export const P = 1e15;

const trim = (n) => String(+n.toFixed(n < 10 ? 1 : 0));
export function show(v, unit) {
  if (unit === 'B') { const u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB']; let i = 0; let x = v; while (x >= 999.5 && i < 6) { x /= 1000; i += 1; } return `${trim(x)} ${u[i]}`; }
  if (unit === 'bit/s') { const u = ['bit/s', 'kbit/s', 'Mbit/s', 'Gbit/s', 'Tbit/s']; let i = 0; let x = v; while (x >= 999.5 && i < 4) { x /= 1000; i += 1; } return `${trim(x)} ${u[i]}`; }
  const s = v >= 999.5e9 ? `${trim(v / 1e12)} trillion` : v >= 999.5e6 ? `${trim(v / 1e9)} billion` : v >= 999.5e3 ? `${trim(v / 1e6)} million` : v >= 10 ? Math.round(v).toLocaleString('en-US') : trim(v);
  return unit === '$' ? `$${s}` : `${s}${unit ? ` ${unit}` : ''}`;
}
