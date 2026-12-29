// Liskov Substitution: a subtype must be usable anywhere its base type is, without surprising callers.
// Fix: stop forcing Square to inherit mutation it cannot honour. Share a read-only Shape contract instead; make shapes immutable.
class Shape { area() { throw new Error('implement'); } }
class Rect extends Shape { constructor(w, h) { super(); this.w = w; this.h = h; } area() { return this.w * this.h; } withWidth(w) { return new Rect(w, this.h); } withHeight(h) { return new Rect(this.w, h); } }
class Sq extends Shape { constructor(s) { super(); this.s = s; } area() { return this.s * this.s; } }
const totalArea = (shapes) => shapes.reduce((s, x) => s + x.area(), 0); // works for ANY Shape, no type checks
