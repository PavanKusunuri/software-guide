/* Animated storyboards for lessons 1–10, played by the same engine as the AWS guide.
   attack = what happens with no protection, defend = the same attack against a protected system.
   go: [from, to, label, tone, order]   tone 'block' stops half-way with a ✖ */
import { N, Z } from '../aws/content/helpers.js';

export const SCENES1 = {
  'owasp-top-10': {
    attack: {
      nodes: [N('m', 0, 0, '👩', 'Maya', 'a customer'), N('a', 0, 2, '🦹', 'Attacker', 'also a customer'), N('api', 1.5, 1, '🖥️', 'Shop API', 'login only'), N('db', 3, 1, '🗄️', 'Invoices', 'all customers')],
      steps: [
        { say: 'Maya logs in and opens her invoice, number 1002. Everything works as planned.', go: [['m', 'api', '/invoice/1002', 'info', 0], ['api', 'db', 'get 1002', 'info', 1], ['db', 'api', 'invoice', 'ok', 2]], set: { api: 'ok' } },
        { say: 'The attacker has a normal account too, and opens their own invoice, number 1001.', go: [['a', 'api', '/invoice/1001', 'info', 0], ['api', 'db', 'get 1001', 'info', 1]], set: { a: 'hot' } },
        { say: 'Now they change one digit in the address bar. The API checks that they are logged in, but never asks “is this invoice yours?”', go: [['a', 'api', '/invoice/1002', 'bad', 0], ['api', 'db', 'get 1002', 'bad', 1]], set: { api: { s: 'warn', sub: 'no owner check' } } },
        { say: 'Maya’s invoice goes to a stranger. A small script can now walk through every number. This is Broken Access Control, number 1 on the list.', go: [['db', 'api', '1002, 1003, 1004…', 'bad', 0], ['api', 'a', 'everyone’s invoices', 'bad', 1]], set: { db: 'bad', api: 'bad', m: { s: 'bad', sub: 'data stolen' } } },
      ],
    },
    defend: {
      nodes: [N('a', 0, 1, '🦹', 'Attacker', 'logged in as #1001'), N('api', 1.5, 1, '🛡️', 'Shop API', 'checks the owner'), N('db', 3, 1, '🗄️', 'Invoices', 'all customers'), N('log', 1.5, 2, '🚨', 'Security log', 'watching')],
      steps: [
        { say: 'Same trick, same request: the attacker asks for invoice 1002.', go: [['a', 'api', '/invoice/1002', 'bad']], set: { a: 'hot' } },
        { say: 'This time the server compares the invoice’s owner with the logged-in user. They do not match.', go: [['api', 'db', 'who owns 1002?', 'info', 0], ['db', 'api', 'Maya', 'ok', 1]], set: { api: 'hot' } },
        { say: 'Access is refused, and the attempt is written to the security log.', go: [['api', 'a', '403 Forbidden', 'ok', 0], ['api', 'log', 'denied', 'warn', 1]], set: { api: 'ok', a: 'dim' } },
        { say: 'Fifty refusals in a minute is not a typo. The log raises an alert, and a person looks at it today, not in six months.', set: { log: { s: 'hot', sub: 'alert sent', badge: '🔔' }, db: 'ok' } },
      ],
    },
  },

  'sql-injection': {
    attack: {
      nodes: [N('a', 0, 1, '🦹', 'Attacker', 'at the login form'), N('app', 1.5, 1, '🖥️', 'Web app', 'glues text together'), N('db', 3, 1, '🗄️', 'Database', 'runs any SQL'), N('q', 1.5, 2, '📝', 'The query', "name = '…'")],
      steps: [
        { say: "The attacker types admin'-- as the username. The quote mark is the weapon.", go: [['a', 'app', "admin'--", 'bad']], set: { a: 'hot' } },
        { say: 'The app pastes that text straight into its SQL. The quote closes the name early, and -- turns the rest of the line into a comment.', go: [['app', 'q', 'paste', 'bad']], set: { q: { s: 'bad', sub: "name = 'admin'--…" }, app: 'warn' } },
        { say: 'The password check is now only a comment. The database sees a valid query and finds the admin row.', go: [['app', 'db', 'modified query', 'bad', 0], ['db', 'app', 'admin row', 'bad', 1]], set: { db: 'warn' } },
        { say: 'Logged in as admin without a password. From here they can go on to read other tables.', go: [['app', 'a', 'Welcome, admin', 'bad']], set: { app: 'bad', db: 'bad', a: { badge: '👑' } } },
      ],
    },
    defend: {
      nodes: [N('a', 0, 1, '🦹', 'Attacker', 'same trick'), N('app', 1.5, 1, '🖥️', 'Web app', 'uses parameters'), N('db', 3, 0, '🗄️', 'Database', 'SQL is fixed first'), N('v', 3, 2, '📦', 'The value', 'only ever data')],
      steps: [
        { say: 'The app first sends the SQL with a ? where the name goes. The database parses it now, so its shape is locked.', go: [['app', 'db', 'WHERE name = ?', 'ok']], set: { db: 'ok' } },
        { say: "The attacker types admin'-- again.", go: [['a', 'app', "admin'--", 'bad']], set: { a: 'hot' } },
        { say: 'The text travels separately, as a value. It can fill the ? but it can never become SQL.', go: [['app', 'v', "admin'--", 'info', 0], ['v', 'db', 'as data', 'ok', 1]], set: { v: { s: 'ok', sub: "“admin'--”" } } },
        { say: "The database looks for a person literally named admin'-- and finds nobody. Login refused.", go: [['db', 'app', '0 rows', 'ok', 0], ['app', 'a', 'Login failed', 'ok', 1]], set: { app: 'ok', a: 'dim' } },
      ],
    },
  },

  xss: {
    attack: {
      nodes: [N('a', 0, 0, '🦹', 'Attacker', ''), N('site', 1.5, 0, '🖥️', 'Blog', 'prints raw HTML'), N('m', 3, 0, '👩', 'Maya’s browser', 'logged in 🍪'), N('evil', 1.5, 2, '☠️', 'evil.test', 'collects cookies')],
      steps: [
        { say: 'The attacker posts a “comment” that is really a piece of JavaScript.', go: [['a', 'site', '<script>…', 'bad']], set: { a: 'hot', site: { sub: 'comment saved', badge: '📜' } } },
        { say: 'Maya opens the page. The blog sends the comment exactly as it was written.', go: [['m', 'site', 'open page', 'info', 0], ['site', 'm', 'page + script', 'bad', 1]], set: { site: 'warn' } },
        { say: 'Her browser cannot tell your code from the attacker’s. It came from your site, so it runs with your site’s powers.', set: { m: { s: 'bad', sub: 'script is running', badge: '📜' } } },
        { say: 'The script quietly sends her session cookie away. The same thing happens to every visitor who opens the page.', go: [['m', 'evil', 'cookie 🍪', 'bad', 0], ['evil', 'a', 'cookie 🍪', 'bad', 1]], set: { evil: 'hot' } },
        { say: 'The attacker uses the cookie and is now logged in as Maya.', go: [['a', 'site', 'I am Maya 🍪', 'bad']], set: { site: 'bad' } },
      ],
    },
    defend: {
      nodes: [N('a', 0, 0, '🦹', 'Attacker', ''), N('site', 1.5, 0, '🖥️', 'Blog', 'escapes output'), N('m', 3, 0, '👩', 'Maya’s browser', 'HttpOnly cookie'), N('evil', 1.5, 2, '☠️', 'evil.test', 'waiting…')],
      steps: [
        { say: 'The attacker posts the same script as a comment.', go: [['a', 'site', '<script>…', 'bad']], set: { a: 'hot' } },
        { say: 'When the blog prints the comment, it escapes it: < becomes &lt;. Now it is only text.', go: [['site', 'm', '&lt;script&gt;…', 'ok']], set: { site: 'ok' } },
        { say: 'Maya sees some odd-looking text in the comments. Nothing runs.', set: { m: { s: 'ok', sub: 'sees plain text' } } },
        { say: 'If one spot is ever missed, a Content Security Policy blocks the script, and HttpOnly hides the cookie from JavaScript.', go: [['m', 'evil', 'cookie', 'block']], set: { evil: 'dim', a: 'dim' } },
      ],
    },
  },

  csrf: {
    attack: {
      nodes: [N('m', 0, 1, '👩', 'Maya’s browser', ''), N('bank', 3, 0, '🏦', 'bank.test', 'balance $5,000'), N('evil', 3, 2, '🐱', 'cute-cats.test', 'run by an attacker')],
      steps: [
        { say: 'Maya logs in to her bank. The browser stores the session cookie.', go: [['m', 'bank', 'login', 'info', 0], ['bank', 'm', 'cookie 🍪', 'ok', 1]], set: { m: { badge: '🍪', sub: 'logged in' }, bank: 'ok' } },
        { say: 'Later, in another tab, she opens a page with cute cats. It contains a hidden form.', go: [['m', 'evil', 'open page', 'info', 0], ['evil', 'm', '🐱 + hidden form', 'bad', 1]], set: { evil: 'hot' } },
        { say: 'The page submits the form by itself. The browser helpfully attaches the bank cookie, because the request is going to the bank.', go: [['m', 'bank', 'transfer $5,000 + 🍪', 'bad']], set: { m: 'warn' } },
        { say: 'The bank sees a valid cookie and pays. Maya never clicked anything, and her password was never stolen.', go: [['bank', 'evil', '$5,000', 'bad']], set: { bank: { s: 'bad', sub: 'balance $0' }, m: 'bad', evil: { badge: '💰' } } },
      ],
    },
    defend: {
      nodes: [N('m', 0, 1, '👩', 'Maya’s browser', 'logged in', { badge: '🍪' }), N('bank', 3, 0, '🏦', 'bank.test', 'balance $5,000'), N('evil', 3, 2, '🐱', 'cute-cats.test', 'run by an attacker')],
      steps: [
        { say: 'The bank now sets SameSite=Lax on its cookie, and puts a secret one-time token in its own forms.', go: [['bank', 'm', 'cookie + token', 'ok']], set: { bank: 'ok' } },
        { say: 'Maya opens the cat page, and the hidden form is submitted again.', go: [['m', 'evil', 'open page', 'info', 0], ['evil', 'm', '🐱 + hidden form', 'bad', 1]], set: { evil: 'hot' } },
        { say: 'SameSite: the request was started by another site, so the browser leaves the cookie out. The bank sees a stranger.', go: [['m', 'bank', 'transfer, no cookie', 'block']], set: { bank: 'hot' } },
        { say: 'Second lock: the cat page cannot read the bank’s token, so even a request with a cookie would be refused. The money stays put.', set: { bank: { s: 'ok', sub: 'balance $5,000', badge: '🔒' }, evil: 'dim' } },
      ],
    },
  },

  cors: {
    attack: {
      nodes: [N('evil', 0, 1, '🦹', 'evil.test page', 'open in Maya’s tab'), N('br', 1.5, 1, '🌐', 'Maya’s browser', 'enforces CORS'), N('api', 3, 1, '🗄️', 'api.example.com', 'trusts any origin')],
      steps: [
        { say: 'Maya is logged in to your app. In another tab, a script on evil.test asks your API for her profile.', go: [['evil', 'br', 'fetch /me', 'bad']], set: { evil: 'hot' } },
        { say: 'The browser sends the request, and adds an Origin header that says who is asking.', go: [['br', 'api', 'Origin: evil.test 🍪', 'warn']], set: { br: 'hot' } },
        { say: 'Your API was set up to copy back whatever origin it receives, and to allow credentials. It trusts everyone.', go: [['api', 'br', 'Allow: evil.test', 'bad']], set: { api: 'bad' } },
        { say: 'The browser follows your instructions and hands the private answer to the evil page.', go: [['br', 'evil', 'name, email, key', 'bad']], set: { br: 'warn', evil: { badge: '💰' } } },
      ],
    },
    defend: {
      nodes: [N('evil', 0, 0, '🦹', 'evil.test page', ''), N('app', 0, 2, '✅', 'app.example.com', 'your real app'), N('br', 1.5, 1, '🌐', 'Maya’s browser', 'enforces CORS'), N('api', 3, 1, '🗄️', 'api.example.com', 'exact allow-list')],
      steps: [
        { say: 'Your API now has a short list of exact origins it trusts. First, your own app asks.', go: [['app', 'br', 'fetch /me', 'info', 0], ['br', 'api', 'Origin: app.example', 'info', 1]], set: { app: 'hot' } },
        { say: 'The origin is on the list, so the browser lets your app read the answer.', go: [['api', 'br', 'Allow: app.example', 'ok', 0], ['br', 'app', 'profile ✓', 'ok', 1]], set: { api: 'ok', app: 'ok' } },
        { say: 'Now the evil page asks. The API replies without an Allow header, because evil.test is not on the list.', go: [['evil', 'br', 'fetch /me', 'bad', 0], ['br', 'api', 'Origin: evil.test', 'warn', 1], ['api', 'br', 'no Allow header', 'ok', 2]], set: { evil: 'hot' } },
        { say: 'The browser hides the answer from the script. Note that the request still reached your server: CORS protects the reading, not the sending.', go: [['br', 'evil', 'profile', 'block']], set: { evil: 'dim', br: 'ok' } },
      ],
    },
  },

  ssrf: {
    attack: {
      zones: [Z(1.5, 0, 3, 2, 'Your private network', 'private', { px: 78 })],
      nodes: [N('a', 0, 1, '🦹', 'Attacker', 'outside'), N('srv', 1.5, 1, '🖥️', 'Preview service', 'fetches any URL'), N('meta', 3, 0, '🔑', 'Cloud metadata', '169.254.169.254'), N('db', 3, 2, '🗄️', 'Customer files', 'private')],
      steps: [
        { say: 'The attacker tries to reach your internal systems directly. The network blocks them.', go: [['a', 'meta', 'give me keys', 'block']], set: { a: 'hot' } },
        { say: 'So they use your own server as a messenger. They paste an internal address into the “preview this link” box.', go: [['a', 'srv', 'url=http://169.254…', 'bad']], set: { srv: 'warn' } },
        { say: 'Your server is inside the network, so the metadata service trusts it and answers with temporary cloud keys.', go: [['srv', 'meta', 'GET', 'bad', 0], ['meta', 'srv', 'keys 🔑', 'bad', 1]], set: { meta: 'bad' } },
        { say: 'The “preview” that comes back is your server’s identity.', go: [['srv', 'a', 'keys 🔑', 'bad']], set: { srv: 'bad', a: { badge: '🔑' } } },
        { say: 'With real keys, the attacker downloads the customer files.', go: [['a', 'db', 'download all', 'bad']], set: { db: 'bad' } },
      ],
    },
    defend: {
      zones: [Z(1.5, 0, 3, 2, 'Your private network', 'private', { px: 78 })],
      nodes: [N('a', 0, 0, '🦹', 'Attacker', 'outside'), N('srv', 1.5, 1, '🖥️', 'Preview service', 'checks every URL'), N('meta', 3, 1, '🔑', 'Cloud metadata', 'needs a token'), N('img', 0, 2, '🖼️', 'Image host', 'public, on the list')],
      steps: [
        { say: 'The service now checks where a link really points before it fetches anything. A normal image link is fine.', go: [['srv', 'img', 'GET cat.png', 'info', 0], ['img', 'srv', 'image', 'ok', 1]], set: { img: 'ok' } },
        { say: 'The attacker sends the internal address again.', go: [['a', 'srv', 'url=http://169.254…', 'bad']], set: { a: 'hot' } },
        { say: 'Not on the allow-list, and the IP is internal. The request is never made. The same check runs again on every redirect.', go: [['srv', 'meta', 'not allowed', 'block']], set: { srv: 'ok' } },
        { say: 'The attacker gets an error. And as a second layer, the metadata service now demands a token that a simple URL fetch cannot supply.', go: [['srv', 'a', '400 Bad URL', 'ok']], set: { a: 'dim', meta: 'ok' } },
      ],
    },
  },

  'https-tls': {
    attack: {
      nodes: [N('m', 0, 0, '👩', 'Maya', 'café Wi-Fi'), N('w', 1.5, 1, '📶', 'Wi-Fi network', 'shared by everyone'), N('b', 3, 0, '🏦', 'bank.test', 'HTTP only'), N('a', 1.5, 2, '🦹', 'Attacker', 'same café')],
      steps: [
        { say: 'Maya logs in to a site that uses plain HTTP. Her password goes through the café’s Wi-Fi as readable text.', go: [['m', 'w', 'pass=hunter2', 'warn', 0], ['w', 'b', 'pass=hunter2', 'warn', 1]] },
        { say: 'Someone at the next table is listening. They do not need to break anything; they just read.', go: [['w', 'a', 'pass=hunter2', 'bad']], set: { a: { s: 'hot', badge: '👀' }, w: 'warn' } },
        { say: 'Worse, they can change what passes by. Maya sees a page the bank never sent.', go: [['b', 'w', 'real page', 'info', 0], ['a', 'w', 'fake “pay here”', 'bad', 1], ['w', 'm', 'edited page', 'bad', 2]], set: { m: 'bad', w: 'bad' } },
      ],
    },
    defend: {
      nodes: [N('m', 0, 0, '👩', 'Maya', 'café Wi-Fi'), N('w', 1.5, 1, '📶', 'Wi-Fi network', 'shared by everyone'), N('b', 3, 0, '🏦', 'bank.test', 'HTTPS'), N('a', 1.5, 2, '🦹', 'Attacker', 'same café')],
      steps: [
        { say: 'With HTTPS, the bank first proves who it is with a certificate that Maya’s browser can check.', go: [['m', 'b', 'hello', 'info', 0], ['b', 'm', 'certificate 📜', 'ok', 1]], set: { b: 'ok' } },
        { say: 'Then both sides work out the same secret key. The key itself never travels over the Wi-Fi.', set: { m: { s: 'ok', badge: '🔑' }, b: { badge: '🔑' } } },
        { say: 'Now the password crosses the Wi-Fi scrambled. The listener gets noise.', go: [['m', 'w', '8f3a…c1 🔒', 'ok', 0], ['w', 'b', '8f3a…c1 🔒', 'ok', 1], ['w', 'a', '8f3a…c1 ???', 'info', 2]], set: { a: { sub: 'sees only noise' } } },
        { say: 'What if the attacker pretends to be the bank? They cannot get a valid certificate for its name, so the browser stops and warns Maya.', go: [['a', 'm', 'fake certificate', 'block']], set: { a: 'dim', m: { badge: '⚠️' } } },
      ],
    },
  },

  'hashing-encryption': {
    attack: {
      nodes: [N('app', 0, 1, '🖥️', 'Your app', 'saves card numbers'), N('enc', 1.5, 1, '🔤', 'Base64', 'just an alphabet'), N('db', 3, 1, '🗄️', 'Database', ''), N('a', 3, 2, '🦹', 'Attacker', '')],
      steps: [
        { say: 'A developer wants to protect card numbers, so they run them through Base64. The result looks scrambled.', go: [['app', 'enc', '4242 4242', 'info', 0], ['enc', 'db', 'NDI0MiA0MjQy', 'warn', 1]], set: { enc: 'warn' } },
        { say: 'One day a backup of the database leaks.', go: [['db', 'a', 'NDI0MiA0MjQy', 'bad']], set: { a: 'hot', db: 'bad' } },
        { say: 'Base64 has no key. Anyone can turn it back with one command. It was a change of format, never a lock.', go: [['a', 'enc', 'decode', 'bad', 0], ['enc', 'a', '4242 4242', 'bad', 1]], set: { enc: 'bad', a: { badge: '💳' } } },
      ],
    },
    defend: {
      nodes: [N('app', 0, 1, '🖥️', 'Your app', ''), N('aes', 1.5, 0, '🔒', 'Encrypt', 'AES-GCM, two-way'), N('hash', 1.5, 2, '🧬', 'Hash', 'SHA-256, one-way'), N('db', 3, 1, '🗄️', 'Database', ''), N('kms', 0, 0, '🔑', 'Key vault', 'kept apart'), N('a', 3, 2, '🦹', 'Attacker', '')],
      steps: [
        { say: 'Need the value back later? Encrypt it. The key lives in a separate vault, not beside the data.', go: [['kms', 'aes', 'key 🔑', 'key', 0], ['app', 'aes', '4242 4242', 'info', 0], ['aes', 'db', 'x9$Qf…', 'ok', 1]], set: { aes: 'ok', kms: 'hot' } },
        { say: 'Only need to check that a file is unchanged? Hash it. A hash is a fingerprint: easy to make, impossible to run backwards.', go: [['app', 'hash', 'invoice.pdf', 'info', 0], ['hash', 'db', 'a3f1…9c', 'ok', 1]], set: { hash: 'ok' } },
        { say: 'The backup leaks again. The attacker holds scrambled data and no key.', go: [['db', 'a', 'x9$Qf…', 'info']], set: { a: { s: 'warn', sub: 'no key' } } },
        { say: 'They could change a byte, but then the check inside AES-GCM fails and your app refuses the data.', go: [['a', 'db', 'edited data', 'block']], set: { a: 'dim', db: 'ok' } },
      ],
    },
  },

  'password-hashing': {
    attack: {
      nodes: [N('u', 0, 0, '👥', 'Users', '1 million'), N('db', 1.5, 0, '🗄️', 'Password table', 'fast MD5, no salt'), N('a', 1.5, 2, '🦹', 'Attacker', ''), N('gpu', 3, 1, '⚡', 'Graphics cards', '50 billion tries/s'), N('mail', 0, 2, '📧', 'Email & bank', 'other websites')],
      steps: [
        { say: 'Passwords are stored with a fast hash. It feels safe: nobody can read them directly.', go: [['u', 'db', 'sign up', 'info']] },
        { say: 'The table leaks. The attacker copies it and works offline, where no login limit can slow them down.', go: [['db', 'a', 'the whole table', 'bad']], set: { a: 'hot', db: 'bad' } },
        { say: 'Graphics cards try billions of guesses every second. Without salt, one correct guess unlocks every user who chose that password.', go: [['a', 'gpu', 'hashes', 'bad', 0], ['gpu', 'a', 'passwords ✓', 'bad', 1]], set: { gpu: 'hot' } },
        { say: 'People reuse passwords. The attacker now walks into their email and bank accounts too.', go: [['a', 'mail', 'same password', 'bad']], set: { mail: 'bad', u: 'bad' } },
      ],
    },
    defend: {
      nodes: [N('u', 0, 0, '👥', 'Users', '1 million'), N('s', 1.5, 0, '🧂', 'Salt + Argon2id', 'slow on purpose'), N('db', 3, 0, '🗄️', 'Password table', 'all hashes differ'), N('a', 3, 2, '🦹', 'Attacker', ''), N('gpu', 1.5, 2, '🐢', 'Graphics cards', '~500 tries/s')],
      steps: [
        { say: 'At sign-up, each user gets a random salt. Two people with the same password now have different hashes.', go: [['u', 's', 'password', 'info', 0], ['s', 'db', 'unique hash', 'ok', 1]], set: { s: 'ok' } },
        { say: 'The table still leaks one day. Plan for it.', go: [['db', 'a', 'the whole table', 'bad']], set: { a: 'hot', db: 'warn' } },
        { say: 'Argon2id needs time and a lot of memory for every guess. The same machine drops from billions of tries per second to hundreds.', go: [['a', 'gpu', 'hashes', 'info']], set: { gpu: 'warn' } },
        { say: 'Each user must be attacked separately, and a good password holds for centuries. You have time to tell people and reset passwords.', go: [['gpu', 'a', 'nothing yet…', 'info']], set: { a: 'dim', gpu: 'off', db: 'ok', u: 'ok' } },
      ],
    },
  },

  'secure-sessions': {
    attack: {
      nodes: [N('m', 0, 0, '👩', 'Maya', ''), N('s', 3, 0, '🖥️', 'Your site', 'sessions never end'), N('a', 1.5, 2, '🦹', 'Attacker', '')],
      steps: [
        { say: 'Maya logs in with her password and a 2FA code. The site gives her a session cookie, like a wristband at a festival.', go: [['m', 's', 'password + 2FA', 'info', 0], ['s', 'm', 'cookie 🍪', 'ok', 1]], set: { m: { s: 'ok', badge: '🍪' }, s: 'ok' } },
        { say: 'The cookie has no protection flags. A script, an open Wi-Fi network or malware can copy it.', go: [['m', 'a', 'copied 🍪', 'bad']], set: { a: { s: 'hot', badge: '🍪' } } },
        { say: 'The attacker shows the cookie. The site does not ask for a password or a 2FA code, because the wristband says that was already done.', go: [['a', 's', 'cookie 🍪', 'bad', 0], ['s', 'a', 'Hello, Maya!', 'bad', 1]], set: { s: 'bad' } },
        { say: 'Maya logs out, but only her browser forgets the cookie. The server still accepts the copy, weeks later.', go: [['m', 's', 'log out', 'info', 0], ['a', 's', 'cookie 🍪', 'bad', 1]], set: { m: { s: 'dim', badge: '' } } },
      ],
    },
    defend: {
      nodes: [N('m', 0, 0, '👩', 'Maya', ''), N('s', 3, 0, '🖥️', 'Your site', 'sessions expire'), N('a', 1.5, 2, '🦹', 'Attacker', '')],
      steps: [
        { say: 'Now the cookie is HttpOnly, Secure and SameSite, and the site creates a brand-new session ID at every login.', go: [['m', 's', 'password + 2FA', 'info', 0], ['s', 'm', 'locked cookie 🔒', 'ok', 1]], set: { m: { s: 'ok', badge: '🔒' }, s: 'ok' } },
        { say: 'Scripts cannot read it, and it never travels without encryption. The easy ways to copy it are gone.', go: [['m', 'a', 'cookie', 'block']], set: { a: 'hot' } },
        { say: 'Suppose malware on her laptop copies it anyway. Maya logs out, and the server deletes the session on its side.', go: [['m', 's', 'log out', 'info']], set: { a: { badge: '🍪' }, s: { sub: 'session deleted', badge: '🗑️' }, m: { badge: '' } } },
        { say: 'The copied cookie now opens nothing. Short timeouts do the same job when she forgets to log out.', go: [['a', 's', 'old cookie', 'block']], set: { a: 'dim' } },
      ],
    },
  },
};
