class Rectangle {
  setWidth(w) { this.w = w; } setHeight(h) { this.h = h; } area() { return this.w * this.h; }
}
class Square extends Rectangle {          // "a square IS-A rectangle" in maths...
  setWidth(w) { this.w = this.h = w; }    // ...but it breaks the contract callers rely on
  setHeight(h) { this.w = this.h = h; }
}
function grow(r) { r.setWidth(4); r.setHeight(5); return r.area(); } // expects 20; a Square returns 25
