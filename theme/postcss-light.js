// Generates the light reading theme from the dark styles at build time,
// so new components get a light version without hand-written overrides.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = ":root[data-theme='light']";
const COLOR = /#[0-9a-fA-F]{3,8}\b|rgba?\([^()]*\)/g;
const INK = [28, 34, 51];
/* The accent variables of styles.css. As text they need more contrast on white than they do as fills. */
const ACCENTS = { cyan: '#4cc9f0', green: '#2ecc71', amber: '#f5c542', violet: '#b57bff' };
const ACCENT_VAR = /var\(--(cyan|green|amber|violet)\)/g;

const parse = (s) => {
  if (s[0] === '#') {
    let h = s.slice(1);
    if (h.length < 6) h = [...h].map((c) => c + c).join('');
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1);
  }
  const n = s.slice(s.indexOf('(') + 1, -1).split(/[\s,/]+/).filter(Boolean).map(Number);
  return n.length >= 3 && n.every((v) => !Number.isNaN(v)) ? [n[0], n[1], n[2], n[3] ?? 1] : null;
};
const fmt = ([r, g, b], a) => `rgba(${[r, g, b].map(Math.round).join(', ')}, ${+a.toFixed(3)})`;
const lum = (c) => {
  const [r, g, b] = c.slice(0, 3).map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const mix = (a, b, t) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t);

// role: 'text' | 'line' | 'surface' | 'shadow'
export function light(str, role) {
  const c = parse(str);
  if (!c) return str;
  const [r, g, b, a] = c;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const L = (max + min) / 510;
  const vivid = max - min > 70 && L > 0.25;
  if (role === 'shadow') return fmt(vivid ? c : INK, a * (vivid ? 0.35 : 0.2));
  if (vivid) {
    if (role === 'surface') return str;
    // Darken accents until they read clearly on white.
    const target = role === 'text' ? 5.5 : 3;
    let out = c.slice(0, 3);
    for (let t = 0; 1.05 / (lum(out) + 0.05) < target && t < 1; t += 0.04) out = mix(c, [0, 0, 0], t);
    return fmt(out, role === 'text' ? Math.max(a, 0.9) : a);
  }
  if (role === 'surface') {
    if (L > 0.7) return fmt(INK, a * 0.8); // white tint on dark -> ink tint on light
    if (a < 1 && max < 12) return fmt(INK, a * 0.12); // black scrim
    if (L < 0.35 && max - min > 10) return fmt(mix([255, 255, 255], c.slice(0, 3).map((x) => (x * 255) / max), 0.14), a); // keep status tints
    const v = 255 - L * 45;
    return fmt([v, v, v + 2].map((x) => Math.min(x, 255)), a);
  }
  if (role === 'line') return fmt(INK, L > 0.7 ? Math.min(1, a * 1.5) : a);
  // Text: mirror lightness, keeping it dark enough to read.
  if (L < 0.35) return str;
  return fmt(mix(INK, [110, 118, 135], Math.min(1, (1 - L) * 2)), Math.max(a, 0.85));
}

const roleOf = (prop) => {
  if (/shadow|filter$/.test(prop)) return 'shadow';
  if (/^(color|fill|-webkit-text-fill-color|caret-color)$/.test(prop)) return 'text';
  if (/border|stroke|outline/.test(prop)) return 'line';
  if (/^--(bg|panel)/.test(prop) || /background/.test(prop)) return 'surface';
  if (/^--(text|muted)/.test(prop)) return 'text';
  if (/^--/.test(prop)) return 'line';
  return null;
};

const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? files(join(dir, e.name)) : /\.jsx?$/.test(e.name) ? [join(dir, e.name)] : []);

// SVG colours live in JSX attributes, so override them with attribute selectors.
function svgRules(postcss, src, source) {
  const found = new Set(files(src).flatMap((f) => readFileSync(f, 'utf8').match(COLOR) ?? []));
  return [...found].sort().flatMap((col) => {
    if (!parse(col)) return [];
    const rule = (selector, prop, role) => {
      const value = light(col, role);
      if (value === col) return [];
      return postcss.rule({ selector: `:where(${ROOT} ${selector})`, source, nodes: [postcss.decl({ prop, value, source })] });
    };
    return [
      rule(`svg :not(text, tspan)[fill='${col}']`, 'fill', 'surface'),
      rule(`svg :is(text, tspan)[fill='${col}']`, 'fill', 'text'),
      rule(`svg [stroke='${col}']`, 'stroke', 'line'),
      rule(`svg stop[stop-color='${col}']`, 'stop-color', 'surface'),
    ].flat();
  });
}

export default function lightTheme({ src }) {
  return {
    postcssPlugin: 'light-theme',
    Once(root, { postcss }) {
      const out = [];
      root.walkRules((rule) => {
        if (rule.selector.includes('data-theme')) return;
        if (rule.parent.type === 'atrule' && /keyframes/.test(rule.parent.name)) return;
        const solid = rule.nodes.some((d) => d.prop?.startsWith('background') && (/^var\(--(red|violet)\)/.test(d.value) ||
          (d.value.match(COLOR) ?? []).some((s) => { const c = parse(s); return c && c[3] === 1 && Math.max(...c.slice(0, 3)) - Math.min(...c.slice(0, 3)) > 70; })));
        const decls = rule.nodes.flatMap((d) => {
          if (d.type !== 'decl') return [];
          let role = roleOf(d.prop);
          // A dark `fill` paints a box, not lettering.
          const first = parse(d.value.match(COLOR)?.[0] ?? 'none');
          if ((d.prop === 'fill' || d.prop.startsWith('--')) && first && Math.max(...first.slice(0, 3)) < 90) role = 'surface';
          if (!role || (solid && role === 'text')) return [];
          let value = d.value.replace(COLOR, (s) => light(s, role));
          if (role === 'text' && !d.prop.startsWith('--')) value = value.replace(ACCENT_VAR, (_, name) => light(ACCENTS[name], 'text'));
          return value === d.value ? [] : [d.clone({ value })];
        });
        if (!decls.length) return;
        const selector = rule.selectors.map((s) => (s === ':root' ? ROOT : `:where(${ROOT}) ${s}`)).join(', ');
        const copy = postcss.rule({ selector, nodes: decls, source: rule.source });
        out.push([rule, copy]);
      });
      out.forEach(([rule, copy]) => rule.after(copy));
      root.walkAtRules('light-svg', (at) => at.replaceWith(svgRules(postcss, src, at.source)));
    },
  };
}
lightTheme.postcss = true;
