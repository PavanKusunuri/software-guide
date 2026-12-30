/* eslint-disable no-unused-vars -- shared script: loaded as raw text into workers and via new Function by the generator */
/* Code Lab JS runtime.
 * A plain script (no imports/exports) shared by the browser Web Worker (loaded with ?raw)
 * and by scripts/gen-codelab.mjs (evaluated in Node), so the sample output shown on the
 * page is produced by the exact same formatter that the "Run" button uses. */

function clInspect(value, opts) {
  var quoteTop = !opts || opts.quote !== false;
  var stack = [];
  var IDENT = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

  function esc(s, q) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s[i], code = s.charCodeAt(i);
      if (c === '\\') out += '\\\\';
      else if (c === q) out += '\\' + q;
      else if (c === '\n') out += '\\n';
      else if (c === '\t') out += '\\t';
      else if (c === '\r') out += '\\r';
      else if (c === '\b') out += '\\b';
      else if (c === '\f') out += '\\f';
      else if (c === '\v') out += '\\v';
      else if (code < 32 || code === 127) out += '\\x' + ('0' + code.toString(16).toUpperCase()).slice(-2);
      else if (code >= 0xd800 && code <= 0xdbff) {
        var n = s.charCodeAt(i + 1);
        if (n >= 0xdc00 && n <= 0xdfff) { out += c + s[i + 1]; i++; }
        else out += '\\u' + code.toString(16).toUpperCase();
      } else if (code >= 0xdc00 && code <= 0xdfff) out += '\\u' + code.toString(16).toUpperCase();
      else out += c;
    }
    return out;
  }
  function quote(s) {
    if (s.indexOf("'") < 0) return "'" + esc(s, "'") + "'";
    if (s.indexOf('"') < 0) return '"' + esc(s, '"') + '"';
    if (s.indexOf('`') < 0 && s.indexOf('${') < 0) return '`' + esc(s, '`') + '`';
    return "'" + esc(s, "'") + "'";
  }
  function ctorName(o) {
    var p = o;
    while (p) {
      var d = Object.getOwnPropertyDescriptor(p, 'constructor');
      if (d && typeof d.value === 'function' && d.value.name) return d.value.name;
      p = Object.getPrototypeOf(p);
    }
    return null;
  }
  function keyStr(k) {
    if (typeof k === 'symbol') return '[' + k.toString() + ']';
    return IDENT.test(k) ? k : quote(k);
  }
  function ownEnumKeys(o, skipIndex) {
    return Reflect.ownKeys(o).filter(function (k) {
      if (!Object.prototype.propertyIsEnumerable.call(o, k)) return false;
      if (skipIndex && typeof k === 'string' && /^(0|[1-9]\d*)$/.test(k)) return false;
      return true;
    });
  }
  function prop(o, k, depth) {
    var d = Object.getOwnPropertyDescriptor(o, k);
    var v;
    if (d && (d.get || d.set)) v = d.get && d.set ? '[Getter/Setter]' : d.get ? '[Getter]' : '[Setter]';
    else v = fmt(d ? d.value : o[k], depth + 1, false);
    return keyStr(k) + ': ' + v;
  }
  function wrap(prefix, open, items, close) {
    if (!items.length) return prefix + open + close;
    return prefix + open + ' ' + items.join(', ') + ' ' + close;
  }
  function fnStr(f, depth) {
    var src = Function.prototype.toString.call(f);
    var base;
    if (/^class[\s{]/.test(src)) {
      var sup = Object.getPrototypeOf(f);
      var ext = sup && sup !== Function.prototype && sup.name ? ' extends ' + sup.name : '';
      base = '[class ' + (f.name || '(anonymous)') + ext + ']';
    } else {
      var tag = Object.prototype.toString.call(f).slice(8, -1);
      var kind = /Function$/.test(tag) ? tag : 'Function';
      base = '[' + kind + (f.name ? ': ' + f.name : ' (anonymous)') + ']';
    }
    var keys = ownEnumKeys(f, false);
    if (!keys.length) return base;
    return wrap(base + ' ', '{', keys.map(function (k) { return prop(f, k, depth); }), '}');
  }

  function fmt(v, depth, top) {
    var t = typeof v;
    if (v === null) return 'null';
    if (t === 'undefined') return 'undefined';
    if (t === 'boolean') return String(v);
    if (t === 'number') return Object.is(v, -0) ? '-0' : String(v);
    if (t === 'bigint') return v + 'n';
    if (t === 'symbol') return v.toString();
    if (t === 'string') return top && !quoteTop ? v : quote(v);
    if (t === 'function') return fnStr(v, depth);
    if (stack.indexOf(v) >= 0) return '[Circular]';
    if (depth > 6) return Array.isArray(v) ? '[Array]' : '[Object]';
    stack.push(v);
    try { return objStr(v, depth); } finally { stack.pop(); }
  }

  function objStr(v, depth) {
    var tag = Object.prototype.toString.call(v).slice(8, -1);
    var name = ctorName(v);
    var nullProto = Object.getPrototypeOf(v) === null;
    var keys;
    if (Array.isArray(v)) {
      var items = [], holes = 0, shown = 0;
      function flush() { if (holes) { items.push('<' + holes + ' empty item' + (holes > 1 ? 's' : '') + '>'); holes = 0; } }
      for (var i = 0; i < v.length; i++) {
        if (shown >= 100) { flush(); items.push('... ' + (v.length - i) + ' more item' + (v.length - i > 1 ? 's' : '')); break; }
        if (!(i in v)) { holes++; continue; }
        flush(); items.push(fmt(v[i], depth + 1, false)); shown++;
      }
      flush();
      keys = ownEnumKeys(v, true);
      keys.forEach(function (k) { items.push(prop(v, k, depth)); });
      var apx = name && name !== 'Array' ? name + '(' + v.length + ') ' : '';
      return wrap(apx, '[', items, ']');
    }
    if (v instanceof Map) {
      var mi = [];
      v.forEach(function (val, key) { mi.push(fmt(key, depth + 1, false) + ' => ' + fmt(val, depth + 1, false)); });
      return wrap('Map(' + v.size + ') ', '{', mi, '}');
    }
    if (v instanceof Set) {
      var si = [];
      v.forEach(function (val) { si.push(fmt(val, depth + 1, false)); });
      return wrap('Set(' + v.size + ') ', '{', si, '}');
    }
    if (v instanceof Date) return isNaN(v) ? 'Invalid Date' : v.toISOString();
    if (v instanceof RegExp) return String(v);
    if (v instanceof Error) {
      var head = (v.stack && String(v.stack).split('\n')[0]) || (v.name + ': ' + v.message);
      var ek = ownEnumKeys(v, false).filter(function (k) { return k !== 'stack' && k !== 'message'; });
      return ek.length ? wrap(head + ' ', '{', ek.map(function (k) { return prop(v, k, depth); }), '}') : head;
    }
    if (typeof Promise !== 'undefined' && v instanceof Promise) return 'Promise { <pending> }';
    if (typeof WeakMap !== 'undefined' && (v instanceof WeakMap || v instanceof WeakSet)) return name + ' { <items unknown> }';
    if (ArrayBuffer.isView(v) && !(v instanceof DataView)) {
      var ti = Array.prototype.map.call(v, function (x) { return fmt(x, depth + 1, false); });
      return wrap(name + '(' + v.length + ') ', '[', ti, ']');
    }
    if (tag === 'String' || tag === 'Number' || tag === 'Boolean') return '[' + tag + ': ' + fmt(v.valueOf(), depth + 1, false) + ']';
    keys = ownEnumKeys(v, false);
    var prefix = '';
    if (nullProto) prefix = '[Object: null prototype] ';
    else if (name && name !== 'Object') prefix = name + ' ';
    else if (!name) prefix = '[Object: null prototype] ';
    var st = v[Symbol.toStringTag];
    if (typeof st === 'string' && st && st !== name) prefix = (name || 'Object') + ' [' + st + '] ';
    return wrap(prefix, '{', keys.map(function (k) { return prop(v, k, depth); }), '}');
  }

  return fmt(value, 0, true);
}

/* console.log-style formatting of an argument list (supports %s %d %i %f %j %o %O %%) */
function clFormatArgs(args) {
  var a = args.slice();
  var out = [];
  if (typeof a[0] === 'string' && /%[sdifjoOc%]/.test(a[0]) && a.length > 1) {
    var first = a.shift();
    first = first.replace(/%([sdifjoOc%])/g, function (m, c) {
      if (c === '%') return '%';
      if (!a.length) return m;
      var x = a.shift();
      if (c === 's') return typeof x === 'string' ? x : clInspect(x);
      if (c === 'd' || c === 'i') { var n = typeof x === 'object' && x !== null ? NaN : Number(x); return String(c === 'i' ? Math.trunc(n) : n); }
      if (c === 'f') return String(parseFloat(x));
      if (c === 'j') { try { return JSON.stringify(x); } catch (e) { return '[Circular]'; } }
      if (c === 'c') return '';
      return clInspect(x);
    });
    out.push(first);
  }
  a.forEach(function (x) { out.push(typeof x === 'string' ? x : clInspect(x)); });
  return out.join(' ');
}

/* Runs `code` as the body of an async function with a captured `console`.
 * onLog(level, args, markerLine) is called for every console call. */
async function clRunJs(code, onLog) {
  var AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  function emit(level) {
    return function () {
      var args = Array.prototype.slice.call(arguments);
      var line = null;
      if (args.length && args[0] && args[0].__clMark) line = args.shift().line;
      onLog(level, args, line);
    };
  }
  var con = {
    log: emit('log'), info: emit('log'), debug: emit('log'), dir: emit('log'), table: emit('log'),
    trace: emit('log'), warn: emit('warn'), error: emit('error'),
    group: emit('log'), groupEnd: function () {}, assert: function (c) { if (!c) emit('error').apply(null, ['Assertion failed'].concat([].slice.call(arguments, 1))); },
  };
  var mark = function (n) { return { __clMark: true, line: n }; };
  var fn = new AsyncFunction('console', '__m', code);
  await fn(con, mark);
}
