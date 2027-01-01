/* Lessons 17 and 19: code and security words. (Lesson 18 is in layers.js.) */
import { N } from '../../aws/content/helpers.js';

const WIRED = `class Checkout {
  complete(order) {
    const mail = new SmtpEmailer('smtp.shop.com');
    mail.send(order.email, 'Order ' + order.id);
  }
}`;

const PLUGGED = `class Checkout {
  constructor(notifier) { this.notifier = notifier; }
  complete(order) { this.notifier.send(order.contact, 'Order ' + order.id); }
}

new Checkout(new SmtpEmailer('smtp.shop.com'));
new Checkout(new SmsSender(apiKey));
new Checkout({ send: (to, text) => sent.push(text) });   // a test`;

const PASSWORD = `// sign-up
const hash = await argon2.hash(password);     // a random salt is kept inside it
await db.users.insert({ email, hash });

// log-in
const user = await db.users.byEmail(email);
const ok = user && await argon2.verify(user.hash, password);`;

const TOKEN = `header     { "alg": "HS256", "typ": "JWT" }
payload    { "sub": "ann", "role": "customer", "exp": 1893456000 }
signature  HMAC-SHA256( base64url(header) + "." + base64url(payload), secret )`;

const codeDesign = {
  watch: [
    {
      title: 'Swap the part, keep the machine',
      intro: 'A checkout that tells the customer about their order.',
      modes: [
        {
          id: 'without', label: '⛓️ Hard-wired', code: { title: 'checkout.js', lang: 'js', src: WIRED },
          scene: {
            nodes: [N('c', 0, 1, '🛒', 'Checkout', ''), N('m', 2.5, 0, '✉️', 'SmtpEmailer', 'built inside'), N('s', 2.5, 2, '💬', 'SmsSender', 'new request', { hidden: true })],
            steps: [
              { say: 'Checkout creates its own email sender, right inside the method.', go: [['c', 'm', 'new', 'info']], hl: [3] },
              { say: 'Completing an order sends a real email. So does every test that completes an order.', go: [['c', 'm', 'send()', 'warn']], set: { m: { s: 'warn', sub: 'real emails!' } }, hl: [4] },
              { say: 'Now some customers want SMS. There is nowhere to plug it in.', show: ['s'], go: [['c', 's', 'how?', 'block']], set: { s: 'warn' }, hl: [3, 4] },
              { say: 'So Checkout is opened and given an "if". Each channel makes it longer, though checking out never changed.', set: { c: { s: 'bad', sub: 'edited again' } }, hl: [[2, 5]] },
            ],
          },
        },
        {
          id: 'with', label: '🔌 Plugged in', code: { title: 'checkout.js', lang: 'js', src: PLUGGED },
          scene: {
            nodes: [N('c', 0, 1, '🛒', 'Checkout', ''), N('n', 1.5, 1, '🔌', 'A notifier', 'has send()'), N('m', 3, 0, '✉️', 'Email', ''), N('s', 3, 1, '💬', 'SMS', ''), N('f', 3, 2, '🧪', 'Fake', 'for tests')],
            steps: [
              { say: 'Checkout asks only for "something with send()", handed in from outside.', go: [['c', 'n', 'send()', 'info']], set: { n: 'hot' }, hl: [2, 3] },
              { say: 'Production hands it the email sender.', go: [['n', 'm', 'send()', 'ok']], set: { m: 'ok' }, hl: [6] },
              { say: 'SMS customers get another sender. Checkout is not opened.', go: [['n', 's', 'send()', 'ok']], set: { m: '', s: 'ok' }, hl: [7] },
              { say: 'A test hands it a fake that only writes down what it was asked to send.', go: [['n', 'f', 'send()', 'ok']], set: { s: '', f: 'ok' }, hl: [8] },
              { say: 'New behaviour by adding code rather than editing it: the idea most design patterns share.', set: { c: 'ok', n: 'ok' }, hl: [2] },
            ],
          },
        },
      ],
    },
  ],
  more: [
    {
      h: 'Inheritance or composition?',
      code: {
        title: 'Reports in two formats, sent two ways', lang: 'js', src: `// inheritance: every combination needs a class of its own
class Report {}
class PdfReport extends Report {}
class CsvReport extends Report {}
class EmailedPdfReport extends PdfReport {}
class EmailedCsvReport extends CsvReport {}   // ...and it keeps multiplying

// composition: combine small parts
new Report({ format: pdf, delivery: email });
new Report({ format: csv, delivery: download });`,
      },
    },
    {
      h: 'SOLID, one plain line each',
      table: {
        head: ['Principle', 'Rule', 'In the shop'],
        rows: [
          ['Single responsibility', 'One reason to change', 'What prices an order does not also send email.'],
          ['Open/closed', 'Add behaviour without editing', 'A new SMS sender; Checkout untouched.'],
          ['Liskov substitution', 'A child works wherever its parent did', 'A gift order must still answer `total()`, not throw.'],
          ['Interface segregation', 'Ask only for what you use', 'Checkout needs `send()`, not a twenty-method mail client.'],
          ['Dependency inversion', 'Depend on promises, not products', 'Checkout depends on "a notifier", not on SMTP.'],
        ],
      },
    },
    {
      h: 'Words you will hear beside these',
      list: [
        ['Encapsulation', 'Keep data private and offer methods: `account.withdraw(50)` can refuse; `account.balance -= 50` cannot.'],
        ['Polymorphism', 'One call, many behaviours: `notifier.send()` emails or texts depending on what was handed in.'],
        ['Abstraction', 'Show what something does and hide how: you call `send()` without knowing any mail protocol.'],
        ['Static or instance', 'A static method belongs to the class (`Money.parse`); an instance method to one object (`price.add`).'],
      ],
    },
  ],
  mistakes: [
    ['An interface for everything', 'One implementation behind each is just twice the files. Add one when a second implementation or a test needs it.'],
    ['Deep family trees of classes', 'A change high up breaks things far below. Combine small objects instead.'],
    ['One class that does everything', '`OrderManager` with 40 methods changes for every reason at once. Split it by job.'],
  ],
  asked: [
    ['Why prefer composition over inheritance?', 'Inheritance ties a child to its parent’s details and fixes the combination when you write the class. Composition puts parts together at run time and lets you swap or fake any of them.'],
    ['What is dependency injection? Do you need a framework?', 'Giving an object the things it needs instead of letting it create them. A constructor parameter is enough; frameworks only automate the wiring in large programs.'],
    ['What is polymorphism good for?', 'Callers stay the same while behaviour varies. It replaces long `if type == …` chains with one call that each type answers in its own way.'],
  ],
  checks: [
    { q: 'Which of these is dependency injection?', options: ['`this.db = new Postgres()` inside the class', '`constructor(db) { this.db = db; }`', 'A global `db` variable', 'A class that extends `Postgres`'], answer: 1, why: 'The class is given its database from outside, so a test can give it another.' },
  ],
};

const KEYS = () => [N('bo', 0, 1, '🧔', 'Bo', ''), N('key', 1.5, 0, '🔓', 'Public key', 'Ann’s, for all'), N('ann', 3, 1, '👩', 'Ann', 'private key'), N('eve', 1.5, 2, '🕵️', 'Eve', 'listening')];

const encryption = {
  watch: [
    {
      title: 'Checking a password without keeping it',
      modes: [
        {
          id: 'map', label: '🔑 Sign-up and log-in', code: { title: 'auth.js', lang: 'js', src: PASSWORD },
          scene: {
            nodes: [N('u', 0, 1, '👩', 'Ann', ''), N('a', 1.5, 1, '🖥️', 'Login service', ''), N('db', 3, 1, '🗄️', 'users table', ''), N('t', 3, 2, '🦹', 'Thief', '', { hidden: true })],
            steps: [
              { say: 'Sign-up: the password is mixed with a random salt and put through a deliberately slow hash.', go: [['u', 'a', 'password', 'info']], set: { a: 'hot' }, hl: [2] },
              { say: 'Only the result is stored. The password itself is thrown away.', go: [['a', 'db', '$argon2…', 'ok']], set: { a: '', db: { s: 'ok', sub: 'hash, no password' } }, hl: [3] },
              { say: 'Log-in: hash what was typed with the same salt, and compare.', go: [['u', 'a', 'password', 'info', 0], ['a', 'db', 'get hash', 'info', 1], ['db', 'a', 'hash', 'ok', 2]], hl: [6, 7] },
              { say: 'A match means the password was right, although nobody ever stored it.', go: [['a', 'u', 'welcome', 'ok']], set: { u: 'ok', a: 'ok' }, hl: [7] },
              { say: 'If the table is stolen, the thief holds only hashes, and must guess each password slowly, user by user.', show: ['t'], go: [['db', 't', 'copy', 'bad']], set: { t: { s: 'bad', sub: 'only hashes' }, db: 'warn' } },
            ],
          },
        },
      ],
    },
    {
      title: 'Public key, private key',
      intro: 'Two keys made as a pair. Ann shares one and guards the other.',
      modes: [
        {
          id: 'map', label: '🔒 Send a secret',
          scene: {
            nodes: KEYS(),
            steps: [
              { say: 'Ann publishes her public key and keeps the private one to herself.', go: [['ann', 'key', 'publish', 'ok']], set: { key: 'ok' } },
              { say: 'Bo locks a message with Ann’s public key.', go: [['key', 'bo', 'copy', 'info']], set: { bo: { s: 'hot', sub: 'locks message' } } },
              { say: 'The locked message crosses the network, and Eve copies it.', go: [['bo', 'ann', '🔒 x9#f…', 'info'], ['bo', 'eve', 'copy', 'warn']], set: { eve: 'warn' } },
              { say: 'Only Ann’s private key opens it. Eve has the public key too, and it cannot.', set: { ann: { s: 'ok', sub: 'unlocks ✓' }, eve: { s: 'bad', sub: 'cannot read' } } },
            ],
          },
        },
        {
          id: 'with', label: '✍️ Prove who wrote it',
          scene: {
            nodes: KEYS(),
            steps: [
              { say: 'The other direction: Ann signs a message with her private key.', set: { ann: { s: 'hot', sub: 'signs it' } } },
              { say: 'The message travels readable, with the signature attached.', go: [['ann', 'bo', 'text + sig', 'info']] },
              { say: 'Bo checks it with Ann’s public key: Ann signed it, and not one letter has changed.', go: [['key', 'bo', 'check', 'ok']], set: { bo: { s: 'ok', sub: 'genuine ✓' } } },
              { say: 'If Eve alters the amount on the way, the same check fails at once.', go: [['eve', 'bo', 'altered', 'bad']], set: { eve: { s: 'bad', sub: 'edits it' }, bo: { s: 'bad', sub: 'rejected' } } },
            ],
          },
        },
      ],
    },
    {
      title: 'Log in once, then show your wristband',
      modes: [
        {
          id: 'map', label: '🎟️ Token', code: { title: 'What is inside a JWT', lang: 'text', src: TOKEN },
          scene: {
            nodes: [N('u', 0, 0, '👩', 'Ann’s browser', ''), N('l', 2.5, 0, '🛂', 'Login service', ''), N('api', 2.5, 2, '🖥️', 'Orders API', ''), N('t', 0, 2, '🦹', 'Thief', '', { hidden: true })],
            steps: [
              { say: 'Ann proves who she is once, with her password.', go: [['u', 'l', 'password', 'info']] },
              { say: 'She gets a signed token saying who she is, her role and when it expires.', go: [['l', 'u', 'token', 'ok']], set: { u: { sub: 'holds token' } }, hl: [[1, 3]] },
              { say: 'Each request shows the token. The API checks signature and expiry: authentication.', go: [['u', 'api', 'token', 'info']], set: { api: 'hot' }, hl: [3] },
              { say: 'She asks for Bo’s order. The token is genuine, but the order is not hers: 403. That check is authorisation.', go: [['api', 'u', '403', 'bad']], set: { api: 'ok' }, hl: [2] },
              { say: 'Anyone who steals the token is Ann until it expires. Keep lifetimes short and tokens out of URLs.', show: ['t'], go: [['u', 't', 'stolen', 'bad', 0], ['t', 'api', 'token', 'bad', 1]], set: { t: 'bad', api: 'warn' }, hl: [2] },
            ],
          },
        },
      ],
    },
  ],
  more: [
    {
      h: 'Which tool for which job',
      table: {
        head: ['You want to…', 'Use', 'Not'],
        rows: [
          ['Store a password', 'Argon2id, scrypt or bcrypt', 'SHA-256, encryption, Base64'],
          ['Encrypt data you must read back', 'AES-GCM, with the key in a secrets manager', 'A home-made cipher'],
          ['Talk safely over a network', 'TLS (HTTPS)', 'Your own protocol'],
          ['Prove a message came from you', 'HMAC (shared secret) or a signature (key pair)', 'A plain hash'],
          ['Make an unguessable id', 'A cryptographic random generator', '`Math.random`'],
        ],
      },
    },
    {
      h: 'Encoding is not protection',
      code: {
        title: 'Base64', lang: 'js', src: `btoa('hunter2');          // 'aHVudGVyMg=='
atob('aHVudGVyMg==');     // 'hunter2'   anyone can do this, no key needed`,
      },
      after: ['The payload of an ordinary signed JWT is Base64 too. The signature stops changes, not reading.'],
    },
    {
      h: 'How HTTPS uses both kinds of key',
      p: ['The server proves who it is with a certificate and its private key. The two sides then agree a fresh shared key, and use fast symmetric encryption for everything after. In short: **key pairs to meet, one shared key to talk**.'],
    },
    {
      h: 'Cookie settings that matter',
      list: [
        ['HttpOnly', 'JavaScript cannot read the cookie, so an injected script cannot steal it.'],
        ['Secure', 'Sent over HTTPS only.'],
        ['SameSite', 'Limits sending it with requests started by other sites.'],
      ],
    },
  ],
  mistakes: [
    ['Committing a secret to Git', 'Deleting it later leaves it in history. Revoke it and make a new one.'],
    ['Private data inside a JWT', 'Whoever holds the token can read it.'],
    ['Checking permissions only in the screen', 'Hiding a button protects nothing: anyone can call the API directly.'],
  ],
  asked: [
    ['Hashing, encryption and encoding: what is the difference?', '**Encoding** changes format and anyone can reverse it. **Encryption** can be reversed only with a key. **Hashing** cannot be reversed; you hash again and compare.'],
    ['What is in a JWT, and can the client read it?', 'A header, a payload of claims and a signature. The client can read the first two, which are only Base64 encoded. It cannot change them without breaking the signature, which the server must verify.'],
    ['Authentication or authorisation?', 'Authentication establishes who you are. Authorisation decides whether that person may do this particular thing, and must be checked on the server for every request and every object.'],
  ],
  checks: [
    { q: 'An API key was pushed to a public repository and removed a minute later. What now?', options: ['Nothing, it is gone', 'Revoke it and issue a new one', 'Make the repository private', 'Encode it in Base64 next time'], answer: 1, why: 'Assume it was copied. Bots scan public commits within moments, and it remains in history.' },
  ],
};

export default { 'code-design': codeDesign, encryption };
