import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import postcss from 'postcss';
import lightTheme from '../../theme/postcss-light.js';

const run = async (css) => (await postcss([lightTheme({ src: 'src' })]).process(css, { from: undefined })).root;
const lightValue = async (css, prop) => {
  let value = null;
  (await run(css)).walkRules((r) => { if (r.selector.includes('data-theme')) r.walkDecls(prop, (d) => { value = d.value; }); });
  return value;
};
const contrastOnWhite = (rgba) => {
  const [r, g, b] = rgba.match(/[\d.]+/g).slice(0, 3).map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
};

describe('light theme', () => {
  it.each(['cyan', 'green', 'amber', 'violet'])('keeps %s text readable on white', async (name) => {
    expect(contrastOnWhite(await lightValue(`a { color: var(--${name}); }`, 'color'))).toBeGreaterThanOrEqual(4.5);
  });

  it('leaves accent fills as they are', async () => {
    expect(await lightValue('i { background: var(--cyan); }', 'background')).toBe(null);
  });

  it('uses the same accent colours as the stylesheet', () => {
    const styles = readFileSync('src/styles.css', 'utf8');
    const plugin = readFileSync('theme/postcss-light.js', 'utf8');
    for (const name of ['cyan', 'green', 'amber', 'violet']) {
      const hex = styles.match(new RegExp(`--${name}: (#[0-9a-f]{6});`))[1];
      expect(plugin, name).toContain(`${name}: '${hex}'`);
    }
  });
});
