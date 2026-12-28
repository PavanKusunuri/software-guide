/* Real-time questions, seventh batch: Node.js. */
export const NODE7 = [
  {
    id: 'regex-freezes-server', icon: '🧨', short: 'One request, 100% CPU for minutes',
    q: 'Your Node server suddenly stands still, with one core at 100%. The last request in the log is a normal registration with an odd display name of 40 characters. There is no loop in the code, only a check with a regular expression. What happened?',
    testing: 'Whether you know that a regular expression can be a **program with an exponential running time**.',
    say: "I suspect the regular expression. This one is probably built like `^(\\w+\\s?)*$`: something that repeats, inside something that repeats. For a text that does *almost* fit, there are a huge number of ways to divide it up, and the engine tries every single one before it says no. Each additional character doubles the time. With 40 characters, that is hours. And because Node has one thread, everyone stands still. This is called ReDoS, and one request is enough. First aid: restart, and limit the length of the field. Then I rewrite the expression without nested repetition. And I check the length *before* the expression, for each input. If users may enter their own expressions, for example in a search, I use an engine like RE2, which cannot get into this trap.",
    plain: 'You are looking for the way out of a maze, and at each crossing there are two paths that look the same and meet again later. With 10 crossings that is a thousand ways, with 40 a trillion. A reasonable maze does not have two paths to the same place.',
    deep: [
      { t: 'How to recognise it', d: 'A repetition within a repetition: `(a+)+`, `(\\w+\\s?)*`, `(a|a)*`. Or two that follow each other and match the same: `\\s*\\s*$`. The question is: can the same text be divided up in several ways?' },
      { t: 'It needs a “no”', d: 'With a matching text, everything is fast. That is why no test finds it. Only the wrong last character makes the engine try everything.' },
      { t: 'It also happens to the best', d: 'In 2019, a single expression in a firewall rule stopped a large part of Cloudflare worldwide for almost half an hour.' },
      { t: 'It also hides in packages', d: 'Many security reports from `npm audit` say “ReDoS”. If the input comes from outside, take them seriously. If it is only in a build tool, it is not urgent.' },
      { t: 'What does not help', d: 'A timeout around it with `setTimeout`. The timer cannot fire, since the thread is busy. Only a worker that you end from outside would help.' },
    ],
    code: { title: 'See it grow, then remove the ambiguity', lang: 'js', src: `const bad = /^(\\w+\\s?)*$/;

for (const n of [16, 20, 24]) {
  const text = 'a'.repeat(n) + '!';             // almost fits
  const start = performance.now();
  bad.test(text);
  console.log(n, 'characters:', Math.round(performance.now() - start), 'ms');
}                                                // four more characters: about 16 times as long

// Unambiguous: words, separated by exactly one space. Only one way to divide it up
const good = /^\\w+(?: \\w+)*$/;

export function isValidName(input) {
  if (typeof input !== 'string' || input.length > 80) return false;   // length first
  return good.test(input.trim());
}

const start = performance.now();
isValidName('a'.repeat(79) + '!');
console.log('good:', (performance.now() - start).toFixed(2), 'ms');` },
    weak: '“We start more instances.” Each of them stops at the next name like this. An attacker needs one request per instance.',
    strong: 'You recognise the **nested repetition**, limit the length first, and explain why everybody stands still.',
    follow: [
      { q: 'How do you prove during the incident that it is the regular expression?', a: 'I take a CPU profile, or send the process `SIGUSR1` and connect the inspector. The stack then shows the same line again and again, with “(regexp)”. A look at the last request without an end line in the log also points to it.' },
      { q: 'Do you validate email addresses with a regular expression?', a: 'Only roughly: something, an @, something with a dot, at most 254 characters. The perfect expression is long, slow and still wrong. Whether the address really exists is only shown by a confirmation email, and we send that anyway.' },
    ],
  },
  {
    id: 'node-container-killed', icon: '📦', short: 'Killed at 1 GB, but the heap is only 400 MB',
    q: 'Your Node container has a limit of 1 GB and is killed every few hours with exit code 137. The heap graph shows a calm 400 MB. A colleague sets --max-old-space-size=1024, and then it happens even more often. Explain this.',
    testing: 'Whether you know that a Node process needs **more memory than its heap**.',
    say: "Exit code 137 means that the operating system killed the process because the *container* went over its limit. And the container counts everything, not only the JavaScript heap. There are also buffers, which lie outside it, for example files, images and TLS data. Then thread stacks, the code itself and native libraries such as sharp. So 400 MB of heap plus 600 MB of other things is over the limit. The colleague allowed the heap to take up the entire container. So Node cleans up later, and there is no room for the rest. I would do the opposite: heap at about 70% of the limit, and then look at what is outside. `process.memoryUsage()` shows `external` and `arrayBuffers`. If those are growing, I look for the place where whole files are loaded into memory.",
    plain: 'A lorry may weigh a tonne in total. You look only at the freight: 400 kilos, all fine. But the scales also weigh the driver, the fuel and the lorry itself. If you now allow a full tonne of freight, you will certainly be over.',
    deep: [
      { t: 'Two different deaths', d: '**137**: killed from outside, no message in your log. **134** with “JavaScript heap out of memory”: Node itself gave up because the heap limit was reached.' },
      { t: 'What Node takes by default', d: 'In a container it reads the limit, and takes about half of it for the heap, up to around 2 GB. With 8 GB you waste a lot if you do not set anything. Newer versions also accept a share: `--max-old-space-size-percentage=70`.' },
      { t: 'The figures', d: '`rss`: everything, and this is what counts. `heapUsed`: JavaScript objects. `external` and `arrayBuffers`: buffers outside. Show all four in the same graph.' },
      { t: 'Memory that is not given back', d: 'If `rss` is high, but everything else is low, the memory allocator is often keeping pieces for itself, above all with image processing on Linux. A different one, `jemalloc`, helps astonishingly often.' },
      { t: 'Several processes', d: 'With `cluster` or PM2, each worker has its own heap. Four workers with 700 MB each do not fit into 1 GB.' },
    ],
    code: { title: 'Look at all parts, not only the heap', lang: 'js', src: `import v8 from 'node:v8';

const MB = 1024 * 1024;

export function memoryReport() {
  const m = process.memoryUsage();
  return {
    rss: Math.round(m.rss / MB),                 // this is what the container counts
    heapUsed: Math.round(m.heapUsed / MB),
    heapLimit: Math.round(v8.getHeapStatistics().heap_size_limit / MB),
    buffers: Math.round(m.arrayBuffers / MB),    // outside the heap
    other: Math.round((m.rss - m.heapTotal - m.external) / MB),
  };
}

console.log('before:', memoryReport());
const files = Array.from({ length: 20 }, () => Buffer.alloc(10 * MB, 1));   // 20 "uploads"
console.log('after: ', memoryReport(), files.length);   // heapUsed hardly changes, rss + 200

// Dockerfile, container with 1 GB:
//   CMD ["node", "--max-old-space-size=700", "server.js"]` },
    weak: '“Then we give it 2 GB.” Perhaps that is even right. But without knowing what is growing, you only postpone the next crash.',
    strong: 'You separate **137 from 134**, look at `rss` instead of the heap, and leave room for the rest.',
    follow: [
      { q: 'How do you find out which code creates the buffers?', a: 'First I compare the graph with the log: do the peaks fit the uploads or the exports? Then I look for `readFile`, `Buffer.concat`, `res.arrayBuffer()` and image processing. I replace these with streams, and limit how many run at the same time.' },
      { q: 'Should you set the limit so tightly at all?', a: 'A limit protects the neighbours on the same machine, so yes. But I choose it by measurement: the peak under load plus about a quarter. And I set the request equal to the limit for memory, or the node promises more than it has.' },
    ],
  },
  {
    id: 'global-request-state', icon: '🎭', short: 'Customer A gets customer B’s name',
    q: 'Rarely, and only under load, a customer sees another person’s name in their order confirmation. In the middleware it says: currentUser = req.user, with let currentUser at the top of the module. Why does it never happen on your computer?',
    testing: 'Whether you know that a Node process handles **many requests at once** in the same memory.',
    say: "The variable at the top of the module exists only once for the whole process, and all requests share it. Request A writes “Asha” into it and then waits for the database. In this pause, request B arrives and writes “Ben”. Then A continues, reads the variable, and gets Ben. On my computer there is only one request at a time, so nobody ever gets in between. Anything that belongs to a request must also hang on the request. The simplest way is to pass it on as an argument. If I do not want to pass it through ten functions, there is `AsyncLocalStorage` in Node: a storage that belongs to one request and also stays with it after an `await`. And as customers saw data of others, I report it to the data protection team at once.",
    plain: 'A waiter has one single notepad with room for one order. He writes down table 5, goes to the kitchen and waits. In the meantime he takes the order of table 9, on the same sheet. Now table 5 gets the fish from table 9. In a quiet restaurant with one table it never happens.',
    deep: [
      { t: 'Where the switch takes place', d: 'At every `await`. Between two of them, nobody can get in, as Node has one thread. But as soon as you wait, others have their turn.' },
      { t: 'Hidden versions', d: 'A class created once with `this.user = …`. A shared API client whose headers get changed: `client.defaults.headers.Authorization = …`. A cache without the user in the key.' },
      { t: 'Server-side rendering', d: 'The same error in Next.js or Remix: a store at the top of a module is shared by all visitors on the server. In the browser it was harmless, because there everyone has their own.' },
      { t: 'What may be global', d: 'Connection pools, configuration, compiled templates: everything that is the same for all users.' },
      { t: 'Test it with two', d: 'Start two requests at the same time, and let the first wait longer. This test takes ten lines, and would have found the bug.' },
    ],
    code: { title: 'The bug, and storage per request', lang: 'js', src: `import { AsyncLocalStorage } from 'node:async_hooks';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let currentUser;                                  // one variable for ALL requests
async function broken(user, ms) {
  currentUser = user;
  await wait(ms);                                 // others have their turn here
  return \`Hello \${currentUser}\`;
}
console.log(await Promise.all([broken('Asha', 20), broken('Ben', 5)]));
// [ 'Hello Ben', 'Hello Ben' ]                   <- Asha sees Ben's name

const context = new AsyncLocalStorage();
export const user = () => {
  const store = context.getStore();
  if (!store) throw new Error('No request context');   // loud instead of the wrong person
  return store.user;
};
async function fixed(name, ms) {
  return context.run({ user: name }, async () => {
    await wait(ms);
    return \`Hello \${user()}\`;
  });
}
console.log(await Promise.all([fixed('Asha', 20), fixed('Ben', 5)]));
// [ 'Hello Asha', 'Hello Ben' ]

// Express: app.use((req, res, next) => context.run({ user: req.user }, next));` },
    weak: '“I cannot reproduce it, probably a cache in the customer’s browser.” The name of a stranger does not come from their own browser.',
    strong: 'You see the **pause at the await**, find the shared variable, and treat it as a data protection incident.',
    follow: [
      { q: 'Should you then use AsyncLocalStorage for everything?', a: 'No. Hidden parameters make code hard to read and to test. I use it for things that are needed everywhere and that nobody makes decisions with: request ID, language, trace. The user I prefer to pass on visibly, above all where rights are checked.' },
      { q: 'How do you find other places like this?', a: 'I search for `let` at the top level of modules and look at each one: is something of a request written into it? Usually there are only a few. In reviews I watch for it, and with the test of two simultaneous requests I check the important endpoints.' },
    ],
  },
  {
    id: 'require-esm-error', icon: '🧷', short: 'After npm update: ERR_REQUIRE_ESM',
    q: 'You update a small package from version 4 to 5. The server no longer starts: “require() of ES Module not supported”. The new version works the same, says the changelog. What is the problem, and what are your options?',
    testing: 'Whether you understand the **two module systems** of Node, and find a calm way instead of rebuilding everything.',
    say: "Node has two ways to load modules. The old one, CommonJS, uses `require` and loads immediately. The new one, ES modules, uses `import` and may load asynchronously. The package now contains only the new form, and our project uses the old one. In older Node versions, `require` cannot load that. So I have four options. The best one is often to update Node: since versions 20.19 and 22.12, `require` can load ES modules directly, as long as they do not use `await` at the top level. If that is not possible today, I load the package with `await import()`, which also works in CommonJS. Or I stay on version 4 for the time being, if it still gets security updates. And moving the whole project to ES modules is good for the long term, but not as a reaction to one package.",
    plain: 'Your house has old sockets, and the new lamp has a new plug. You can have the wiring renewed, use an adapter for this one lamp, or keep the old lamp for now. What you do not do is tear down the house because of a lamp.',
    deep: [
      { t: 'How Node decides', d: '`"type": "module"` in the nearest `package.json` makes `.js` files ES modules. `.mjs` is always ESM, `.cjs` always CommonJS. This lets you mix both in one project.' },
      { t: 'What is different in ESM', d: 'No `__dirname`: use `import.meta.dirname`. File extensions in relative imports are compulsory. Imports are read before the code runs, so you cannot set an environment variable “just before” in the same file.' },
      { t: 'The default trap', d: '`const pkg = require("esm-package")` gives you an object with the exports. The default export is then in `pkg.default`. This is the second error after the first one has been solved.' },
      { t: 'Transpiled is not ESM', d: 'In TypeScript you write `import`, but depending on the setting, the build turns it into `require`. So look into the built file, and not into the source code.' },
      { t: 'If you publish packages yourself', d: 'Today, ESM only is enough for all supported Node versions. Shipping both forms can lead to a class existing twice, and `instanceof` is then suddenly false.' },
    ],
    table: { head: ['Option', 'When'], rows: [
      ['Update Node (20.19+, 22.12+ or newer)', 'Almost always the best way'],
      ['`await import("pkg")`', 'Node cannot be updated today'],
      ['Stay on the old version', 'Short term, if it is still maintained'],
      ['Move the project to ESM', 'Planned, folder by folder'],
    ] },
    code: { title: 'Works in a CommonJS file on every Node version', lang: 'js', src: `// report.cjs
let slugifyPromise;                       // loaded once, on first use

function loadSlugify() {
  slugifyPromise ??= import('./slugify.mjs').then((m) => m.default);
  return slugifyPromise;
}

async function reportName(title) {
  const slugify = await loadSlugify();
  return slugify(title) + '.pdf';
}

module.exports = { reportName };

// With Node 20.19+ / 22.12+ this is enough:
//   const { default: slugify } = require('./slugify.mjs');` },
    weak: '“I write type: module into the package.json.” Now *all* your files with `require` are broken, instead of just one.',
    strong: 'You explain **both systems**, weigh up four options, and take the smallest one that lasts.',
    follow: [
      { q: 'With the new Node version, one package still fails with ERR_REQUIRE_ASYNC_MODULE. Why?', a: 'It uses `await` at the top level, itself or in something it imports. `require` must return at once and cannot wait. So only `import()` works there. The error message says so, and there is a Node flag that shows the exact place.' },
      { q: 'And why do the tests fail, although the server runs?', a: 'Because the test tool loads modules in its own way. Jest traditionally converts everything to CommonJS, and often skips `node_modules` while doing so. I either let it convert this one package, or move to Vitest or the built-in `node --test`, which can deal with ESM directly.' },
    ],
  },
  {
    id: 'node-version-end-of-life', icon: '⏫', short: 'Your Node version gets no more updates',
    q: 'Your service still runs on Node 18. A customer’s security questionnaire asks whether all the software you use still receives security updates. How do you upgrade without a surprise in production?',
    testing: 'Whether you treat an upgrade as **routine with a plan**, and not as an adventure.',
    say: "The honest answer to the customer is: no, but we have a date for it. Node 18 has received no updates since April 2025, and Node 20 none since April 2026. I would go straight to a version with long-term support, now 24 or 26, so that we have peace for a while. First, I look at what depends on it: native packages such as bcrypt or sharp, the base image, the CI, Lambda. Then I let CI run with the old and the new version at the same time. As soon as both are green, staging, and then one of ten servers in production, comparing errors, memory and response time. The first upgrade is the hardest. After that, I do one a year, on a fixed date, and an automatic pull request reminds us.",
    plain: 'If you have your car serviced every year, it takes an hour. If you wait for eight years, every screw is rusty. The rust comes not from the service, but from the waiting.',
    deep: [
      { t: 'How long a version lives', d: 'So far: even numbers become LTS in October, and get updates for about 30 months. Node 22 ends in April 2027, 24 in April 2028, 26 in April 2029. From Node 27 on, there will be one major version a year, and each one becomes LTS.' },
      { t: 'What usually breaks', d: 'Native packages (have to be compiled again), old OpenSSL algorithms, removed functions that have been reporting “deprecated” for years, and test tools. Rarely your own code.' },
      { t: 'Listen beforehand', d: '`node --pending-deprecation --trace-deprecation` shows with the old version already what will go, and which package is to blame.' },
      { t: 'One place for the version', d: '`.nvmrc`, `engines`, Dockerfile, CI, Lambda: if they say different things, you are testing something else than you run. Let CI read it from the file.' },
      { t: 'Do not do two things at once', d: 'Only the Node version in this change. If the framework is updated at the same time and something is slow, you do not know which of the two it was.' },
    ],
    flow: ['Update native packages', 'CI with both versions', 'Staging', '1 of 10 servers', 'All, remove the old one'],
    code: { title: 'Both versions in the pipeline', lang: 'yaml', src: `name: test
on: [pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false                 # show the result of both
      matrix:
        node: ["18", "24"]
    # The new version may still fail at first, without blocking the team
    continue-on-error: \${{ matrix.node == '24' }}
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: \${{ matrix.node }}
          cache: npm
      - run: npm ci
      - run: npm test
        env:
          NODE_OPTIONS: --trace-deprecation

# As soon as 24 is green: remove 18 and continue-on-error, and change
# .nvmrc, "engines" and the Dockerfile in the same pull request` },
    weak: '“It is running, so we do not touch it.” Until a hole is found in this version. Then you make the big jump at night and under pressure.',
    strong: 'A date, **two versions in parallel**, one server first, and then a rhythm.',
    follow: [
      { q: 'One package has no version for the new Node, and nobody maintains it any more. What do you do?', a: 'I first look at what we really use of it. Often it is one function that Node can do itself today: `fetch`, `crypto.randomUUID`, `node:test`, `structuredClone`. Otherwise I look for a maintained successor. Only as the last resort do I copy it into our project, because then it belongs to us.' },
      { q: 'After the upgrade, memory use is 15% higher. Do you roll back?', a: 'Not immediately. A new V8 version often has different defaults for the garbage collector. If response times are good and there is enough reserve, I accept it and adjust the limit. If it rises steadily, on the other hand, it is a leak, and then I roll back and search in peace.' },
    ],
  },
  {
    id: 'ssrf-link-preview', icon: '🎣', short: 'The link preview reads your internal servers',
    q: 'In your chat, users can post a link, and your server loads the page to show a preview. A security tester posts http://169.254.169.254/… and gets back AWS credentials. How does this work, and how do you close it properly?',
    testing: 'Whether you know that your server sits **behind the wall**, and that a simple check of the address is not enough.',
    say: "This is called SSRF: the attacker makes *my* server send the request. From outside, nobody reaches the internal addresses. But my server is inside. That special address gives every EC2 machine its temporary credentials. A list of forbidden words does not help, because the same address can be written in many ways, a harmless name can point to an internal IP, and a redirect can lead there. So I check the *resolved* IP address, at the moment of connecting, and block all private ranges. I do not follow redirects automatically, but check each step again. Only http and https, a short timeout, a maximum size. And best of all, I put this function on its own: a small service without any rights, in a network that cannot reach anything internal.",
    plain: 'You cannot get into the bank’s vault. But the bank has a friendly messenger who fetches anything you write on a slip. You write: “the blue folder from the vault”. The messenger has the key. It does not help to forbid the word “vault”. The messenger must not have that key.',
    deep: [
      { t: 'Why a text check fails', d: '`2130706433`, `0x7f.1` and `[::ffff:127.0.0.1]` are all your own computer. And `preview.attacker.example` can simply point to `10.0.0.5` in the DNS.' },
      { t: 'The gap between check and use', d: 'If you first resolve the name, check it, and then call `fetch`, it is resolved a second time. The attacker answers harmlessly the first time and internally the second (DNS rebinding). So check in the `lookup` of the connection itself.' },
      { t: 'IMDSv2', d: 'It requires a token fetched with a PUT request. A simple preview cannot do that. Enforce it on all machines, as a second layer.' },
      { t: 'Where else it hides', d: 'Webhooks (“enter your URL”), import from a link, PDF from HTML, profile picture by URL, SVG processing. Everything where a user determines an address.' },
      { t: 'What the preview shows', d: 'Only title, description and image from the page, and never the content or the exact error message. “Connection refused” and “timeout” are enough for an attacker to map your network.' },
    ],
    code: { title: 'Check the address the socket really uses', lang: 'js', src: `import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';

const blocked = new net.BlockList();
for (const [ip, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16],
  ['198.18.0.0', 15], ['224.0.0.0', 3]]) blocked.addSubnet(ip, bits, 'ipv4');

// IPv6: allow only normal public addresses (2000::/3), without the ranges that wrap an IPv4
const publicV6 = new net.BlockList();
publicV6.addSubnet('2000::', 3, 'ipv6');
for (const [ip, bits] of [['2001::', 32], ['2002::', 16], ['2001:db8::', 32]]) blocked.addSubnet(ip, bits, 'ipv6');

export function isPublic(ip) {
  if (net.isIPv4(ip)) return !blocked.check(ip, 'ipv4');
  return net.isIPv6(ip) && publicV6.check(ip, 'ipv6') && !blocked.check(ip, 'ipv6');
}

// Used by the socket itself: what is checked is exactly what is connected
function safeLookup(host, options, done) {
  dns.lookup(host, { ...options, all: true }, (err, list) => {
    if (err) return done(err);
    if (!list.length || !list.every((a) => isPublic(a.address))) return done(new Error('Address not allowed'));
    if (options.all) done(null, list);
    else done(null, list[0].address, list[0].family);
  });
}

export function fetchPublic(input, { maxBytes = 500_000, hops = 3 } = {}) {
  const url = new URL(input);                      // also normalises 2130706433 and 0x7f.1
  if (!['http:', 'https:'].includes(url.protocol)) return Promise.reject(new Error('Protocol not allowed'));
  const host = url.hostname.replace(/^\\[|\\]$/g, '');
  if (net.isIP(host) && !isPublic(host)) return Promise.reject(new Error('Address not allowed'));   // lookup is skipped for IPs

  return new Promise((resolve, reject) => {
    const lib = url.protocol === 'https:' ? https : http;
    const req = lib.get(url, { lookup: safeLookup, signal: AbortSignal.timeout(5000) }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.destroy();
        if (hops === 0) return reject(new Error('Too many redirects'));
        return Promise.resolve()                   // every step is checked again
          .then(() => fetchPublic(new URL(res.headers.location, url), { maxBytes, hops: hops - 1 }))
          .then(resolve, reject);
      }
      const parts = []; let size = 0;
      res.on('data', (d) => {
        size += d.length;
        if (size > maxBytes) req.destroy(new Error('Too large')); else parts.push(d);
      });
      res.on('end', () => resolve(Buffer.concat(parts).toString('utf8')));
      res.on('error', reject);
    });
    req.on('error', reject);
  });
}` },
    weak: '“I check whether the URL contains localhost or 169.254.” The next message contains `http://2852039166/`. That is the same address, only written as a number.',
    strong: 'You check **the resolved address at the moment of connecting**, each redirect again, and take the rights away from the service.',
    follow: [
      { q: 'You really have to call internal addresses for some customers, for their own webhooks. What now?', a: 'Then not with a list of what is forbidden, but of what is allowed: exactly these hosts, entered by an administrator. And the calls go out through a separate proxy that enforces this list. Then the rule is in one place, and applies even if a developer forgets it.' },
      { q: 'The credentials were stolen in the test. What do you do with them?', a: 'I treat them as if it had been a real attacker. The role’s sessions issued so far are revoked, I search CloudTrail for calls with them from foreign addresses, and check what rights the role had. A preview service should have had none at all.' },
    ],
  },
  {
    id: 'mass-assignment-admin', icon: '🎩', short: 'A user made themselves an admin',
    q: 'A normal user suddenly has admin rights. In the log you see only a call to “change profile”, with the fields name and … role: “admin”. In the code it says: db.users.update(id, { ...req.body }). How do you fix it, and what else do you check?',
    testing: 'Whether you ask for every input **who may set this field**, not only whether it has the right type.',
    say: "The code takes everything the browser sends and writes it into the database. The form has only a name field, but nobody is forced to use my form. With one line of `curl` you can add any field. This is called mass assignment. The fix is a list of allowed fields: for this endpoint, name and language, and nothing else. I use a schema, for example with Zod, and the database only gets what comes out of it. Then I check the damage: which users have changed `role`, `email_verified` or `balance` in this way? I take the rights away and look at what the account did. And I search for the same pattern everywhere, since `...req.body` is rarely alone. Changing roles gets its own endpoint, with its own check.",
    plain: 'You hand in a form to change your address. At the bottom, you have written by hand: “Salary: 9,000”. The clerk types in everything that is on the sheet. They should copy only the two fields this form is for, no matter what else is written on it.',
    deep: [
      { t: 'Allow, do not forbid', d: 'With `delete body.role`, you protect one field. Next month, somebody adds the column `credit_limit`, and nobody thinks of this line. With a list of allowed fields, new columns are closed by default.' },
      { t: 'Reject or ignore?', d: 'Zod removes unknown fields by default. With a strict schema, it reports an error. For your own frontend I prefer strict: then I notice typing mistakes, and attempts appear in the log.' },
      { t: 'The same in the other direction', d: '`res.json(user)` sends *all* columns, including the password hash and internal notes. Here too, choose the fields on purpose.' },
      { t: 'The type is not enough', d: '`name: {"$gt": ""}` with MongoDB, or a list instead of a text. The schema checks that as well. TypeScript does not, as it no longer exists at runtime.' },
      { t: 'Whose record is it?', d: 'Take the ID from the session and not from the body or the URL. Otherwise someone changes the profile of a stranger with the same endpoint.' },
    ],
    code: { title: 'Only these fields, in and out', lang: 'js', src: `import { z } from 'zod';

// What a user may change about themselves. New columns stay closed by default
const ProfileUpdate = z.strictObject({
  name: z.string().trim().min(1).max(80).optional(),
  language: z.enum(['en', 'de', 'hi']).optional(),
});

const publicUser = ({ id, name, language }) => ({ id, name, language });

export function makeUpdateProfile(users) {
  return async function updateProfile(req, res) {
    const input = ProfileUpdate.safeParse(req.body);
    if (!input.success) {
      return res.status(400).json({ error: 'Invalid input', problems: input.error.issues.map((i) => i.message) });
    }
    // The ID comes from the session, never from the request
    const user = await users.update(req.session.userId, input.data);
    return res.json(publicUser(user));
  };
}

// Changing a role is something else: own endpoint, own permission, own log entry
// POST /admin/users/:id/role` },
    weak: '“The field is not in the form, so nobody can send it.” The form is a suggestion. The endpoint is the door.',
    strong: '**A list of allowed fields**, the ID from the session, a look at the damage, and a search for the same pattern.',
    follow: [
      { q: 'How do you search for this in a large project?', a: 'I search for `req.body` that goes directly into a database call, above all with three dots or `Object.assign`. A Semgrep rule finds that and runs in CI from then on. Then I go through the tables with sensitive columns, and look at who writes to them.' },
      { q: 'Can the database protect you as well?', a: 'Yes, as a second layer. The application’s database user gets no right to update the column `role`, and only the admin service may do so. Then the mistake in the code would have become an error message, and not an administrator.' },
    ],
  },
  {
    id: 'too-many-open-files', icon: '🗃️', short: '“EMFILE: too many open files”',
    q: 'After a few hours, your service reports “EMFILE: too many open files”. It cannot read a template, cannot open a database connection, and does not even accept new requests. But you hardly work with files at all. What is going on?',
    testing: 'Whether you know that in Linux **a connection is a file too**, and look for the place where nobody closes it.',
    say: "In Linux, every network connection counts as an open file: every customer, every database connection, every call to another service. The process may only have a certain number of them, often 1,024 by default. If that is used up, nothing works any more, and that explains the three completely different errors. First, I look at what is open: `lsof` on the process, grouped by type. If there are thousands of connections to the same service, someone is creating a new HTTP client for each request and never closing it. Or answers are never read to the end, so the connection stays occupied. If the number rises steadily, it is a leak, and a higher limit only postpones the crash. If it rises with traffic and falls again, the limit is simply too low, and I raise it.",
    plain: 'A coat check has 1,024 hooks. Whether coat, umbrella or bag, everything needs a hook. If things are handed in but never collected, then at some point nothing fits any more, not even a tiny scarf. More hooks help for an evening. Finding out who does not collect theirs helps for ever.',
    deep: [
      { t: 'Look in two steps', d: 'How many: `ls /proc/PID/fd | wc -l`. What: `lsof -p PID` and group by target. Usually one line stands out immediately.' },
      { t: 'CLOSE_WAIT', d: 'Many connections in this state mean: the other side has hung up, but *your* program has not noticed or closed. That is almost always a bug of your own.' },
      { t: 'The usual culprits', d: 'A new `Agent`, `PrismaClient` or AWS client per request. A `fetch` whose answer nobody reads. `createReadStream` where the user cancels the download, with `pipe` instead of `pipeline`.' },
      { t: 'The real file case', d: '`Promise.all(files.map(readFile))` with 20,000 files opens all of them at once. Work with a fixed number at the same time.' },
      { t: 'Set the limit on purpose', d: 'For a service with many connections, 65,535 is usual. In containers it is set by the runtime, and in systemd it is called `LimitNOFILE`. Show the number of open files in the monitoring, and you see it days in advance.' },
    ],
    code: { title: 'Create once, close reliably', lang: 'js', src: `import fs from 'node:fs';
import { opendir, readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';

// ONE agent for the whole process, with an upper limit. Not one per request
export const agent = new http.Agent({ keepAlive: true, maxSockets: 50 });

// pipeline closes the file even if the customer cancels the download
export async function sendFile(file, res) {
  try {
    await pipeline(fs.createReadStream(file), res);
  } catch (err) {
    if (err.code !== 'ERR_STREAM_PREMATURE_CLOSE') throw err;   // customer has left: normal
  }
}

// Read many files, but at most 20 at the same time
export async function readAll(dir, onFile, limit = 20) {
  const entries = await opendir(dir);
  const iterator = entries[Symbol.asyncIterator]();
  async function worker() {
    for (let next = await iterator.next(); !next.done; next = await iterator.next()) {
      if (next.value.isFile()) await onFile(next.value.name, await readFile(path.join(dir, next.value.name)));
    }
  }
  await Promise.all(Array.from({ length: limit }, worker));
}

// Number for the monitoring (Linux)
export const openFiles = () => fs.readdirSync('/proc/self/fd').length;` },
    weak: '“I set ulimit to one million.” The service then runs for a week instead of a few hours, and takes the database’s connections with it.',
    strong: 'You know that **connections are files**, look at what is open, and separate a leak from real load.',
    follow: [
      { q: 'You have many connections in TIME_WAIT. Is that the same problem?', a: 'No. These were closed properly by us, and the kernel keeps them for a minute as a precaution. They do not count as open files. If there are tens of thousands, we open a new connection for each call, and free ports can run out. The solution is keep-alive.' },
      { q: 'Does it matter if I use fetch and only look at the status?', a: 'It can. As long as the answer has not been read or cancelled, the connection cannot be used again. With small answers you hardly notice. For calls in a loop, I read the body or cancel it with `await res.body?.cancel()`.' },
    ],
  },
];
