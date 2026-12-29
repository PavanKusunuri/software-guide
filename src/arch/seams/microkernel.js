class Core {                                       // the kernel: small, stable, knows no plugin by name
  #hooks = {};
  register(plugin) { plugin.init(this); }
  hook(point, fn) { (this.#hooks[point] ??= []).push(fn); }
  run(point, data) { return (this.#hooks[point] ?? []).reduce((d, fn) => fn(d), data); }
}

// Plugins: independent, added or removed without touching the core.
const upperTitle = { init: (core) => core.hook('save', (doc) => ({ ...doc, title: doc.title.toUpperCase() })) };
const wordCount  = { init: (core) => core.hook('save', (doc) => ({ ...doc, words: doc.body.split(/\s+/).length })) };

const core = new Core();
[upperTitle, wordCount].forEach((p) => core.register(p));   // in real systems: read from config or a folder

console.log(core.run('save', { title: 'hello', body: 'one two three' }));
// { title: 'HELLO', body: 'one two three', words: 3 }
