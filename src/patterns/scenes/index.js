import { CREATIONAL_SCENES } from './creational.js';
import { STRUCTURAL_SCENES } from './structural.js';
import { BEHAVIORAL_SCENES } from './behavioral.js';
import { MODERN_SCENES } from './modern.js';

export const SCENES = { ...CREATIONAL_SCENES, ...STRUCTURAL_SCENES, ...BEHAVIORAL_SCENES, ...MODERN_SCENES };

/** Lines of a pattern's snippet that a step points at: 'fragment' or ['fragment', lineCount]. */
export function codeLines(src, ref) {
  const [needle, count] = Array.isArray(ref) ? ref : [ref, 1];
  const lines = src.split('\n');
  const at = lines.findIndex((l) => l.includes(needle));
  if (at < 0) return null;
  const picked = lines.slice(at, at + count);
  const indent = Math.min(...picked.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  return { from: at + 1, text: picked.map((l) => l.slice(indent)) };
}
