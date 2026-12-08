/* Scenes are laid out on a grid: 4 columns (0–3) and 3 rows (0–2). Fractions are allowed. */
const X = (c) => 80 + c * 210;
const Y = (r) => 70 + r * 120;

/** A node (box with an icon). */
export const N = (id, c, r, icon, label, sub, extra) => ({ id, x: X(c), y: Y(r), icon, label, sub, ...extra });

/** A dashed area behind nodes, covering grid cells (c0,r0) to (c1,r1). */
export const Z = (c0, r0, c1, r1, label, tone, extra = {}) => {
  const { px = 74, top = 54, bottom = 48, ...rest } = extra;
  return { x: X(c0) - px, y: Y(r0) - top, w: X(c1) - X(c0) + px * 2, h: Y(r1) - Y(r0) + top + bottom, label, tone, ...rest };
};

/** Official AWS documentation page for a topic. */
export const docs = (path) => `https://docs.aws.amazon.com/${path}`;
