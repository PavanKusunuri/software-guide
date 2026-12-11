// Logger: levels + pluggable appenders (Observer-ish) + formatters (Strategy) + hierarchical named loggers.
const LEVELS = { DEBUG: 10, INFO: 20, WARN: 30, ERROR: 40 };

class MemoryAppender { constructor(min = 'DEBUG') { this.min = LEVELS[min]; this.lines = []; } write(rec, text) { if (LEVELS[rec.level] >= this.min) this.lines.push(text); } }
const textFormat = (r) => `${r.level} [${r.name}] ${r.msg}`;
const jsonFormat = (r) => JSON.stringify({ level: r.level, logger: r.name, msg: r.msg, ...r.ctx });

class Logger {
  constructor(name, parent = null) { this.name = name; this.parent = parent; this.level = null; this.appenders = []; this.format = null; this.children = new Map(); }
  child(name) { const key = this.name === 'root' ? name : this.name + '.' + name; if (!this.children.has(key)) this.children.set(key, new Logger(key, this)); return this.children.get(key); }
  effectiveLevel() { return this.level ?? this.parent?.effectiveLevel() ?? LEVELS.INFO; } // inherit like java.util.logging
  _format() { return this.format ?? this.parent?._format() ?? textFormat; }
  _emit(rec, fmt) { const text = fmt(rec); this.appenders.forEach((a) => a.write(rec, text)); this.parent?._emit(rec, fmt); } // bubble up to parents
  log(level, msg, ctx = {}) {
    if (LEVELS[level] < this.effectiveLevel()) return; // cheap check first so disabled levels cost almost nothing
    const rec = { level, msg: typeof msg === 'function' ? msg() : msg, name: this.name, ctx };
    this._emit(rec, this._format());
  }
}
for (const l of Object.keys(LEVELS)) Logger.prototype[l.toLowerCase()] = function (m, c) { this.log(l, m, c); };
const rootLogger = () => new Logger('root');
