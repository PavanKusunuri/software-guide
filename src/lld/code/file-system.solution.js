// In-memory file system using the Composite pattern: files and directories share one Node interface.
class Node {
  constructor(name, parent) { this.name = name; this.parent = parent; }
  path() { return this.parent ? (this.parent.parent ? this.parent.path() : '') + '/' + this.name : '/'; }
}
class File extends Node { constructor(n, p, content = '') { super(n, p); this.content = content; } size() { return this.content.length; } }
class Dir extends Node {
  constructor(n, p) { super(n, p); this.kids = new Map(); }
  size() { let s = 0; for (const k of this.kids.values()) s += k.size(); return s; } // recursive total: Composite at work
}

class FileSystem {
  constructor() { this.root = new Dir('', null); }
  _walk(path, create = false) {
    let cur = this.root;
    for (const part of path.split('/').filter(Boolean)) {
      if (!(cur instanceof Dir)) throw new Error('not a directory: ' + cur.name);
      let next = cur.kids.get(part);
      if (!next) { if (!create) throw new Error('no such path: ' + path); next = new Dir(part, cur); cur.kids.set(part, next); }
      cur = next;
    }
    return cur;
  }
  mkdir(path) { const d = this._walk(path, true); if (!(d instanceof Dir)) throw new Error('exists as a file'); return d; }
  writeFile(path, content) {
    const parts = path.split('/').filter(Boolean), name = parts.pop();
    const dir = this._walk('/' + parts.join('/'), true);
    const existing = dir.kids.get(name);
    if (existing instanceof Dir) throw new Error('is a directory');
    dir.kids.set(name, new File(name, dir, content)); // overwrite semantics
  }
  readFile(path) { const f = this._walk(path); if (!(f instanceof File)) throw new Error('is a directory'); return f.content; }
  ls(path = '/') { const n = this._walk(path); return n instanceof File ? [n.name] : [...n.kids.keys()].sort(); }
  size(path = '/') { return this._walk(path).size(); }
  rm(path) { const n = this._walk(path); if (!n.parent) throw new Error('cannot remove root'); n.parent.kids.delete(n.name); }
  find(name, from = '/') { // recursive search by name
    const out = [], visit = (n) => { if (n.name === name) out.push(n.path()); if (n instanceof Dir) n.kids.forEach(visit); };
    visit(this._walk(from)); return out.sort();
  }
}
