/* Cyber Security lessons 01–10.
   Every lesson: problem → why it matters → what happens if ignored → idea → how the attack works →
   how to defend → common mistakes → vulnerable vs fixed code → real incident → quiz. */

export const SEC1 = [
  {
    id: 'owasp-top-10', n: 1, cat: 'web', icon: '🔟', title: 'OWASP Top 10',
    tagline: 'The ten most common ways real web applications get broken — your security checklist.',
    problem: "You ship a feature on Friday. On Monday a stranger has downloaded every customer's invoice just by changing a number in the URL. Nobody hacked a firewall — your own code handed the data over. Where do you even start looking for holes like this?",
    why: [
      "Security is a huge field, and nobody can learn everything at once. The **OWASP Top 10** is the shortlist — a ranking, built from data on thousands of real applications, of the *categories* of mistakes that cause most breaches. If you only learn one thing in security, learn this list.",
      "It also gives teams a **shared vocabulary**. “We have an A01 problem” instantly tells a colleague, an auditor or a customer what kind of bug it is and how to fix it. Many compliance frameworks and penetration-test reports are organised around it.",
    ],
    impact: [
      { t: 'You repeat the industry’s most famous mistakes', d: 'Attackers automate scans for exactly these ten categories. An app that ignores them is found within hours of going online.' },
      { t: 'Data breach and legal exposure', d: 'Leaked personal data triggers fines (GDPR can reach 4% of global revenue), mandatory notification, lawsuits and lost enterprise deals.' },
      { t: 'Expensive late fixes', d: 'A flaw caught in design costs a conversation; the same flaw found after launch costs an incident, a patch, and customer trust.' },
    ],
    idea: [
      "The current edition, from 2025, lists: **A01 Broken Access Control**, **A02 Security Misconfiguration**, **A03 Software Supply Chain Failures**, **A04 Cryptographic Failures**, **A05 Injection**, **A06 Insecure Design**, **A07 Authentication Failures**, **A08 Software or Data Integrity Failures**, **A09 Security Logging and Alerting Failures** and **A10 Mishandling of Exceptional Conditions**.",
      "Many courses and audits still quote the **2021 edition**, so know what moved. “Vulnerable and Outdated Components” (A06) grew into Software Supply Chain Failures. Server-Side Request Forgery (A10) is now part of Broken Access Control. Injection went from third to fifth, and mishandled errors are new. Always say which edition a number comes from.",
      "Notice the pattern: almost none of these are “genius hacker” problems. They are **ordinary engineering oversights** — forgetting an authorisation check, trusting user input, leaving a default password, never updating a library, not logging failed logins. That is good news: ordinary oversights can be prevented with ordinary discipline.",
      "The #1 category, **Broken Access Control**, means a user can do something they should not be allowed to — view someone else’s order (**IDOR**, insecure direct object reference), reach an admin page, or edit another user’s profile. It is #1 because every single endpoint needs its own check, and humans forget.",
      "The rest of this course walks through the important items one by one: injection (lessons 2–3), CSRF, CORS and SSRF (4–6), cryptography and passwords (7–9), sessions, tokens and identity (10–14), hardening (15–19) and the newest frontier, prompt injection (20).",
    ],
    terms: [
      { t: 'Vulnerability', d: 'A weakness in code, configuration or design that an attacker could use.' },
      { t: 'Exploit', d: 'The concrete technique or tool that uses a vulnerability.' },
      { t: 'IDOR', d: 'Changing an id in a request (`/invoice/1001` → `/invoice/1002`) to reach someone else’s data.' },
      { t: 'Attack surface', d: 'Everything an attacker can touch: endpoints, forms, APIs, dependencies, admin tools.' },
    ],
    steps: [
      { t: 'Attacker maps your app', d: 'Crawls URLs, reads JavaScript, notes versions from error pages and headers.' },
      { t: 'Tries the classic probes', d: 'Change ids, add quotes to inputs, request `/admin`, try default passwords, look for known-vulnerable libraries.' },
      { t: 'One weak control is enough', d: 'A single missing check on a single endpoint is the foothold.' },
      { t: 'Expand and extract', d: 'Dump data, escalate privileges, move deeper into the network.' },
    ],
    defend: [
      '**Deny by default**: every endpoint requires authentication and an explicit authorisation check on the server.',
      'Use **parameterised queries**, output encoding and framework protections instead of hand-rolled string building.',
      'Keep **dependencies patched** and scan them automatically (lesson 18).',
      'Harden configuration: no default credentials, no debug mode in production, least privilege everywhere (lesson 14).',
      '**Log and alert** on security events (failed logins, access denied, odd traffic) so you notice an attack in minutes, not months.',
      'Do **threat modelling** at design time: “what could go wrong with this feature?” before writing code.',
    ],
    mistakes: [
      'Hiding a button in the UI and assuming that protects the endpoint behind it — attackers call the API directly.',
      'Treating the Top 10 as a one-time checklist instead of a habit applied to every feature and code review.',
      'Believing “we are too small to be a target.” Attacks are automated; size does not matter.',
    ],
    bad: { title: 'Vulnerable: no ownership check (IDOR)', lang: 'js', src: `// Anyone who is logged in can read ANY invoice by changing the id
app.get('/api/invoices/:id', requireLogin, async (req, res) => {
  const invoice = await db.invoices.findById(req.params.id);
  res.json(invoice);
});` },
    code: { title: 'Fixed: authorise every object access', lang: 'js', src: `app.get('/api/invoices/:id', requireLogin, async (req, res) => {
  const invoice = await db.invoices.findById(req.params.id);
  // 404 (not 403) so we do not even confirm the id exists
  if (!invoice || invoice.ownerId !== req.user.id) return res.sendStatus(404);
  res.json(invoice);
});` },
    real: 'Equifax (2017): attackers exploited a known, already-patched flaw in the Apache Struts library (outdated components: A06 in the 2021 list, A03 in 2025) that the company had not applied. Data on roughly 147 million people was exposed, and the settlement with US regulators and consumers exceeded half a billion dollars.',
    tryIt: ['Switch every control off and press “Run attacker scan” — count the red tiles.', 'Turn controls on one at a time and watch which OWASP categories turn green.', 'Find the single control that closes two categories at once.', 'Which controls are cheap design habits and which need tooling?'],
    quiz: { q: 'A logged-in user changes `/invoice/1001` to `/invoice/1002` and sees another customer’s invoice. Which OWASP category is this?', options: ['Broken Access Control', 'Authentication Failures', 'Injection'], answer: 0, why: 'The server authenticated the user but never checked that the invoice belongs to them — a classic access-control failure (IDOR).', notes: ['', 'The user logged in correctly. The missing check is what they are allowed to see.', 'The input was not run as code. It was a normal ID that belongs to someone else.'] },
  },
  {
    id: 'sql-injection', n: 2, cat: 'web', icon: '💉', title: 'SQL Injection',
    tagline: 'When user input becomes part of the database command, the user gets to write the command.',
    problem: "Your login form builds a database query by gluing the username into a string. A visitor types `admin'--` as the username and walks straight in as the admin — without knowing any password. How can text typed into a box become a database command?",
    why: [
      "SQL injection is almost **30 years old and still found in new code every week**. It is easy to introduce (string concatenation is the first thing every beginner tries) and devastating when it works, because the database is where all the valuable data lives.",
      "The good news: it is also one of the few vulnerabilities with a **complete, simple fix** — parameterised queries. Learning why the fix works teaches the single most important idea in application security: *never let data be interpreted as code*.",
    ],
    impact: [
      { t: 'Authentication bypass', d: 'Log in as any user, including administrators, with no password.' },
      { t: 'Mass data theft', d: 'Attackers read whole tables — emails, addresses, password hashes, payment tokens — one query at a time or in a single dump.' },
      { t: 'Data destruction or tampering', d: 'Rows can be modified or deleted; on some databases injection even leads to running commands on the server.' },
      { t: 'Regulatory fines and public breach notices', d: 'Because the data is personal, the company must disclose and is often fined.' },
    ],
    idea: [
      "A database receives a single string of text and must decide which parts are **instructions** (`SELECT`, `WHERE`, `AND`) and which parts are **data** (the name “Maya”). When you build the string yourself — `\"... WHERE name = '\" + input + \"'\"` — the database cannot tell your instructions from the visitor’s text. If the visitor’s text contains a quote mark, it *closes* your data and starts writing instructions.",
      "Example: the query is `SELECT * FROM users WHERE name = '` + input + `' AND pass = '...'`. If input is `admin'--`, the final text becomes `... WHERE name = 'admin'--' AND pass = '...'`. In SQL, `--` starts a comment, so the password check is **commented out**. Another classic, `' OR '1'='1`, makes the condition true for every row.",
      "A **parameterised query** (a *prepared statement*) sends the SQL text and the values **separately**. The database parses the SQL first, with placeholders (`?` or `$1`), and only afterwards plugs in the values as pure data. No matter what the value contains — quotes, comments, semicolons — it can never change the structure of the query. ORMs do this for you, but they have “raw query” escape hatches where the bug returns.",
      "Escaping or filtering quotes yourself is fragile and a well-known trap: encodings, different databases and clever payloads keep finding gaps. Use parameters. Defence in depth: give the application’s database account **minimal permissions** (lesson 14) so a bug cannot `DROP TABLE`, and never show raw database errors to users.",
    ],
    terms: [
      { t: 'Injection', d: 'Untrusted input is interpreted as part of a command or query.' },
      { t: 'Prepared statement', d: 'SQL with placeholders; values are sent separately and never parsed as SQL.' },
      { t: 'Blind SQLi', d: 'The attacker sees no data directly, but infers it from true/false responses or timing.' },
      { t: 'ORM', d: 'Library mapping objects to tables; safe by default, unsafe when you concatenate raw SQL.' },
    ],
    steps: [
      { t: 'Probe', d: 'The attacker types a single quote `\'` and watches for an error or odd behaviour.' },
      { t: 'Break out', d: 'A payload like `\' OR \'1\'=\'1` closes the string and adds logic.' },
      { t: 'Comment out the rest', d: '`--` removes your remaining conditions, such as the password check.' },
      { t: 'Escalate', d: 'Use `UNION SELECT` to read other tables, or stack statements to change data.' },
    ],
    defend: [
      '**Always use parameterised queries / prepared statements** — for every value, every time.',
      'Prefer an ORM or query builder, and treat any raw-SQL call as a code-review red flag.',
      'Run the app with a **low-privilege database user** (no `DROP`, no access to unrelated tables).',
      'Validate input shape (lesson 17) and never reveal SQL errors to users; log them privately.',
      'Allow-list anything that cannot be a parameter, such as column names for `ORDER BY`.',
    ],
    mistakes: [
      'Escaping quotes by hand (`replace("\'", "\'\'")`) and believing the job is done.',
      'Parameterising the `WHERE` value but concatenating the `ORDER BY` or table name from user input.',
      'Using prepared statements in one place and string building in a “quick” admin report.',
      'Assuming NoSQL databases are immune — operator injection (`{"$ne": null}`) is the same idea.',
    ],
    bad: { title: 'Vulnerable: string concatenation', lang: 'js', src: `app.post('/login', async (req, res) => {
  const { name, pass } = req.body;
  const sql = "SELECT * FROM users WHERE name = '" + name +
              "' AND pass_hash = '" + hash(pass) + "'";
  const user = await db.query(sql);          // name = admin'--  => password check vanishes
  ...
});` },
    code: { title: 'Fixed: parameters keep data as data', lang: 'js', src: `app.post('/login', async (req, res) => {
  const { name, pass } = req.body;
  const user = await db.query(
    'SELECT id, pass_hash FROM users WHERE name = $1',   // SQL text is fixed
    [name]                                              // value sent separately
  );
  if (!user || !(await verifyPassword(pass, user.pass_hash))) return res.sendStatus(401);
  ...
});` },
    real: 'TalkTalk (2015): attackers used SQL injection against old web pages and took personal details of roughly 157,000 customers. The UK regulator fined the company £400,000 — then the largest such fine — noting the flaw was basic and well known.',
    tryIt: ['With unsafe concatenation, log in as `admin` using the injection preset `admin\'--`.', 'Try `\' OR \'1\'=\'1` as the password.', 'Turn on parameterised queries and repeat — read the query shown on screen.', 'Try the `DROP TABLE` preset in both modes.'],
    quiz: { q: 'Why do parameterised queries stop SQL injection?', options: ['The query structure is fixed before the values arrive', 'They escape quotes in the values more reliably', 'They reject values that contain SQL keywords'], answer: 0, why: 'The database parses the SQL with placeholders first; values are bound afterwards as data only, so they cannot change the command.', notes: ['', 'Nothing is escaped into the SQL text. Values travel separately from the command.', 'A value such as “DROP TABLE” is accepted and stored as plain text.'] },
  },
  {
    id: 'xss', n: 3, cat: 'web', icon: '📜', title: 'XSS (Cross-Site Scripting)',
    tagline: 'Make the victim’s own browser run the attacker’s JavaScript — on your trusted site.',
    problem: "Your site lets users post comments. Someone posts a comment containing a tiny script. Now every visitor who views that page silently runs it — and it sends their login cookie to the attacker. The browser trusted your site; your site trusted the comment.",
    why: [
      "Browsers give JavaScript on your page **full power over the page and the logged-in user**: read what they see, click buttons as them, call your API with their session. XSS means an attacker gets that power by smuggling their script into your page.",
      "It is consistently among the most common web bugs, because *every place that prints user-controlled text into HTML* is a potential hole — comments, names, search boxes, error messages, URLs. Understanding XSS teaches you the second core security idea: **encode output for the context it lands in**.",
    ],
    impact: [
      { t: 'Account takeover', d: 'Scripts steal session tokens, change the email/password, or perform actions as the victim.' },
      { t: 'Wormable spread', d: 'A stored XSS payload can post itself again on every victim’s profile and infect thousands of users in hours.' },
      { t: 'Fake login prompts & data theft', d: 'The attacker rewrites your page to show a phishing form that looks 100% real because it is served from your domain.' },
      { t: 'Malware and crypto-mining', d: 'Injected scripts load further malicious code into your visitors’ browsers.' },
    ],
    idea: [
      "There are three flavours. **Stored XSS**: the payload is saved in your database (a comment, a profile bio) and served to everyone who views it. **Reflected XSS**: the payload is in a link (`/search?q=<script>…`) and your server echoes it back into the page; the attacker tricks a victim into clicking. **DOM-based XSS**: your own front-end JavaScript takes something from the URL or an API and writes it into the page with `innerHTML` — the server never sees it.",
      "The root cause is the same as SQL injection: **data is being treated as code**. If you print `<script>…</script>` straight into an HTML page, the browser has no way to know it was supposed to be text. The cure is **output encoding**: turn `<` into `&lt;`, `>` into `&gt;`, `&` into `&amp;` and quotes into `&quot;` so the browser shows the characters instead of running them.",
      "Modern frameworks (React, Vue, Angular, Svelte) **encode by default** when you render `{comment}`. XSS returns when you opt out: React’s `dangerouslySetInnerHTML`, Vue’s `v-html`, `element.innerHTML = …`, or building HTML strings by hand. If you genuinely must allow rich text, run it through a maintained **sanitiser** (such as DOMPurify) with an allow-list of tags — never a home-made regex.",
      "Defence in depth: a strict **Content Security Policy** (lesson 15) tells the browser which scripts may run, so even if a payload slips in it is blocked; and **HttpOnly cookies** (lesson 10) stop scripts from reading the session cookie. Neither replaces encoding — they limit the damage when encoding is missed.",
    ],
    terms: [
      { t: 'Output encoding', d: 'Converting special characters so the browser displays them instead of executing them.' },
      { t: 'Sanitiser', d: 'A library that strips dangerous HTML but keeps an allow-list of safe tags.' },
      { t: 'DOM XSS', d: 'XSS created by client-side JS writing untrusted data into the page.' },
      { t: 'Payload', d: 'The malicious input — often a `<script>` tag or an event handler like `onerror=`.' },
    ],
    steps: [
      { t: 'Find a reflection point', d: 'Any field whose value appears on a page: comments, search, profile, error text.' },
      { t: 'Inject markup', d: 'Submit `<script>` or `<img src=x onerror=…>`.' },
      { t: 'Victim loads the page', d: 'The browser parses the payload as part of your HTML and executes it.' },
      { t: 'Abuse the session', d: 'Script sends cookies/tokens to the attacker or acts as the user.' },
    ],
    defend: [
      '**Encode output by default** — rely on your framework’s auto-escaping and never bypass it casually.',
      'If you must render HTML, **sanitise with an allow-list** library (DOMPurify) on trusted code paths.',
      'Avoid `innerHTML`, `document.write`, `eval` and `v-html`/`dangerouslySetInnerHTML` with user data; use `textContent`.',
      'Deploy a **Content Security Policy** and mark session cookies `HttpOnly`.',
      'Encode for the *context*: HTML body, attribute, URL and JavaScript strings all need different encoding.',
    ],
    mistakes: [
      'Filtering out the word `<script>` — attackers use `<img onerror>`, `<svg onload>`, `javascript:` URLs and endless variants.',
      'Escaping on input once and then trusting the stored value everywhere; encode at **output**, per context.',
      'Putting untrusted data in a `href` — `javascript:` URLs run code; allow only `http(s)` links.',
      'Trusting “it is only the admin who sees this page” — admins are the best victims.',
    ],
    bad: { title: 'Vulnerable: untrusted HTML inserted into the page', lang: 'js', src: `// Stored comment is written straight into the DOM
commentEl.innerHTML = comment.text;
// React equivalent:
// <div dangerouslySetInnerHTML={{ __html: comment.text }} />` },
    code: { title: 'Fixed: treat it as text (or sanitise if HTML is required)', lang: 'js', src: `// Plain text: the browser can never execute it
commentEl.textContent = comment.text;
// React: <div>{comment.text}</div>   (auto-escaped)

// Rich text you truly need? Sanitise with an allow-list:
import DOMPurify from 'dompurify';
commentEl.innerHTML = DOMPurify.sanitize(comment.html, { ALLOWED_TAGS: ['b', 'i', 'a', 'p'], ALLOWED_ATTR: ['href'] });` },
    real: 'The “Samy” worm (MySpace, 2005): a stored-XSS payload in a profile page copied itself to the profile of every visitor. It added over a million “friends” in under a day and forced MySpace to shut the site down to clean up.',
    tryIt: ['Choose “Raw HTML” and post the `<script>` payload — see what the browser would run.', 'Switch to “Escaped” and post it again: it becomes harmless text.', 'Try the `<img onerror>` payload against “Sanitised”.', 'Post a normal comment with `<b>bold</b>` in each mode and compare.'],
    quiz: { q: 'What is the most reliable primary defence against XSS?', options: ['Encode output for the place where it appears', 'Remove `<script>` tags from the input', 'Set `HttpOnly` on the session cookie'], answer: 0, why: 'Output encoding makes the browser treat user data as text. Blacklists are bypassed by countless payload variants.', notes: ['', 'Attackers use many other ways in, such as `<img onerror=…>`.', 'It limits the damage, but the script still runs and can act as the user.'] },
  },
  {
    id: 'csrf', n: 4, cat: 'web', icon: '🎭', title: 'CSRF (Cross-Site Request Forgery)',
    tagline: 'Another website tricks your logged-in browser into sending a request you never intended.',
    problem: "You are logged in to your bank in one tab. In another tab you open a funny-cat page. Hidden in that page is an invisible form that posts a transfer to your bank — and your browser helpfully attaches your bank cookie. The bank sees a valid, logged-in request. Money moves.",
    why: [
      "CSRF exploits a feature, not a bug: **browsers automatically attach cookies to every request to a site**, no matter which page triggered it. The server sees a genuine session and cannot tell whether the user *really meant* it.",
      "Any state-changing action — transfer money, change email, delete an account, post a message — is a target. Understanding CSRF also explains modern cookie settings (`SameSite`) and why “is the user logged in?” is *not* the same question as “did the user intend this?”.",
    ],
    impact: [
      { t: 'Unauthorised actions as the victim', d: 'Transfers, purchases, password/email changes, privilege grants — anything the user can do.' },
      { t: 'Silent account takeover', d: 'Changing the account email then using “forgot password” hands the attacker the account.' },
      { t: 'Admin compromise', d: 'If an admin visits a malicious page while logged in, the attacker can create users or change settings.' },
      { t: 'No trace of “hacking”', d: 'Logs show a normal authenticated request from the user’s own IP — hard to detect and dispute.' },
    ],
    idea: [
      "Cookies are sent based on **where the request is going**, not **where it came from**. A page on `evil.test` can make your browser send a `POST` to `bank.com`, and the browser attaches `bank.com`’s cookies. The attacker never sees the response and never learns the cookie — they only need the *side effect*.",
      "Two defences work together. First, the **`SameSite` cookie attribute**: `Lax` (the default in modern browsers) stops cookies being sent on cross-site `POST`s and embedded requests; `Strict` also blocks them on normal link clicks; `None` allows everything (and requires `Secure`). Second, **anti-CSRF tokens**: a random, per-session value embedded in your genuine forms and verified on submit. The attacker’s page cannot read your page (the Same-Origin Policy), so it cannot know the token.",
      "Other layers: check the **`Origin`/`Referer`** header on state-changing requests, require a **custom header** for API calls (cross-site simple forms cannot set it), and re-authenticate for sensitive actions. Pure token-based APIs that put credentials in an `Authorization` header (not cookies) are not CSRF-prone, because the browser does not attach that header automatically.",
      "And never change state with `GET`. Links and `<img>` tags fire `GET`s freely — `GET /delete-account` is a gift to attackers. Reads use `GET`; writes use `POST/PUT/PATCH/DELETE`.",
    ],
    terms: [
      { t: 'SameSite', d: 'Cookie attribute controlling whether cookies travel on cross-site requests.' },
      { t: 'CSRF token', d: 'Unpredictable value tied to the session that proves the request came from your own page.' },
      { t: 'Same-Origin Policy', d: 'Browser rule preventing one site’s scripts from reading another site’s content.' },
      { t: 'Safe methods', d: '`GET`/`HEAD`/`OPTIONS` should never change data.' },
    ],
    steps: [
      { t: 'Victim logs in', d: 'The browser stores the bank’s session cookie.' },
      { t: 'Victim visits a malicious page', d: 'Via a link, ad or message.' },
      { t: 'Page auto-submits a request', d: 'A hidden form posts `/transfer?to=attacker`.' },
      { t: 'Browser attaches the cookie', d: 'Server sees a valid session and performs the action.' },
    ],
    defend: [
      'Set session cookies `SameSite=Lax` (or `Strict` for sensitive apps) and `Secure`, `HttpOnly`.',
      'Add **anti-CSRF tokens** (synchroniser or double-submit) to every state-changing form/request; most frameworks do this for you.',
      'Never use `GET` for actions that change state.',
      'Verify the `Origin` header on writes and require re-authentication for high-risk actions.',
      'For SPAs calling APIs, send tokens in an `Authorization` header rather than relying on cookies alone.',
    ],
    mistakes: [
      'Believing CORS blocks CSRF — CORS governs *reading* responses; the forged request is still sent (lesson 5).',
      'Checking the CSRF token only on `POST` and forgetting `PUT`/`DELETE` or a legacy `GET` endpoint.',
      'Accepting a missing token as valid (“if token is present, verify it”).',
      'Disabling the framework’s CSRF middleware “because it broke the mobile app”.',
    ],
    bad: { title: 'Vulnerable: cookie-only auth and a state-changing GET', lang: 'js', src: `app.use(session({ cookie: { sameSite: 'none' } }));      // sent on every cross-site request
app.get('/transfer', requireLogin, (req, res) => {       // GET changes state
  bank.transfer(req.user.id, req.query.to, req.query.amount);
  res.send('done');
});
// attacker page:  <img src="https://bank.test/transfer?to=evil&amount=5000">` },
    code: { title: 'Fixed: SameSite + token + POST only', lang: 'js', src: `app.use(session({ cookie: { sameSite: 'lax', secure: true, httpOnly: true } }));
app.use(csrfProtection());                               // issues + verifies per-session tokens

app.post('/transfer', requireLogin, (req, res) => {      // POST, token verified by middleware
  if (req.get('Origin') !== 'https://bank.test') return res.sendStatus(403);
  bank.transfer(req.user.id, req.body.to, req.body.amount);
  res.send('done');
});` },
    real: 'In 2007 researchers showed a CSRF flaw in Gmail’s filter settings: visiting a crafted page while logged in could add a hidden mail-forwarding filter. Such attacks have since been demonstrated against routers, banking sites and countless apps — which is why browsers moved to `SameSite=Lax` by default.',
    tryIt: ['Set cookie SameSite to None and trigger the POST form attack — watch the balance.', 'Change to Lax: which attacks still work? (Try the link click.)', 'Turn on CSRF tokens with SameSite None: does the forged request still succeed?', 'Find the cheapest combination that blocks all three attacks.'],
    quiz: { q: 'Why can a forged cross-site request succeed even though the attacker cannot read your cookie?', options: ['The browser adds the victim’s cookie automatically', 'The attacker reads the cookie through CORS', 'The attacker’s page runs script inside your site'], answer: 0, why: 'CSRF abuses automatic cookie sending. The attacker needs only the side effect, not the cookie value.', notes: ['', 'CORS never exposes cookies. The attacker does not need to see it.', 'That would be XSS. In CSRF, the request comes from another site.'] },
  },
  {
    id: 'cors', n: 5, cat: 'web', icon: '🚧', title: 'CORS',
    tagline: 'The browser rule that decides which websites may read your API’s responses.',
    problem: "Your front-end on `app.example.com` calls your API on `api.example.com` and the browser blocks it with a scary red “CORS error”. A teammate “fixes” it with `Access-Control-Allow-Origin: *`. The error vanishes — but did you just let every website on earth read your users’ data?",
    why: [
      "CORS is the most *misunderstood* security feature in web development. Developers fight it daily, and the typical “make the error go away” fix is often **an actual vulnerability**. You need to know what it protects and what it does not.",
      "It also completes the picture from CSRF (lesson 4): the **Same-Origin Policy** stops `evil.test` from *reading* `bank.com`’s responses; CORS is the controlled way for `bank.com` to *relax* that rule for trusted sites. Relax it too much and you remove one of the web’s core protections.",
    ],
    impact: [
      { t: 'Any website can read your users’ private data', d: 'With credentials allowed for an untrusted origin, `evil.test` can call your API with the visitor’s cookie and read the answer.' },
      { t: 'Silent data exfiltration', d: 'Profile data, tokens in JSON, internal API responses are readable cross-site — the user never notices.' },
      { t: 'False sense of security', d: 'Teams assume CORS protects the server; it does not, so real server-side authorisation is skipped.' },
      { t: 'Broken production features', d: 'The opposite mistake: an over-strict or missing config blocks legitimate front-ends and causes outages.' },
    ],
    idea: [
      "An **origin** is scheme + host + port: `https://app.example.com` and `https://api.example.com` are *different* origins. By default, JavaScript on one origin may **send** requests to another, but may **not read the response**. That default is the **Same-Origin Policy (SOP)**.",
      "CORS is a handshake. The browser sends an `Origin` header; the server replies with `Access-Control-Allow-Origin` naming who may read the response. Non-simple requests (JSON content type, custom headers, `PUT`/`DELETE`) first trigger a **preflight** `OPTIONS` request asking permission. If the answer does not match, the browser **hides the response from JavaScript** — it does *not* stop the request being sent.",
      "That last point matters: **CORS is enforced by the browser, for the user’s protection. It is not an access-control mechanism for your server.** `curl`, Postman and attackers’ servers ignore it completely. You still need authentication and authorisation on every endpoint.",
      "Safe configuration: keep an **allow-list of exact trusted origins** and echo back only a matching one. `*` is fine only for truly public, credential-less data (a public CDN asset). With cookies (`credentials: 'include'`), browsers forbid `*` — which tempts developers to *reflect whatever `Origin` arrives*, which is as bad as no protection at all. Also beware of weak regex checks (`endsWith('example.com')` also matches `evilexample.com`) and trusting the `null` origin.",
    ],
    terms: [
      { t: 'Origin', d: 'Scheme + host + port, e.g. `https://app.example.com:443`.' },
      { t: 'Preflight', d: 'An `OPTIONS` request the browser sends first to ask if the real request is allowed.' },
      { t: 'ACAO / ACAC', d: '`Access-Control-Allow-Origin` and `Access-Control-Allow-Credentials` response headers.' },
      { t: 'Same-Origin Policy', d: 'Default browser rule blocking cross-origin reads.' },
    ],
    steps: [
      { t: 'Browser adds `Origin`', d: 'On a cross-origin `fetch`, it states where the script came from.' },
      { t: 'Preflight (if needed)', d: '`OPTIONS` asks which methods/headers are allowed.' },
      { t: 'Server answers with CORS headers', d: 'Allow-Origin, Allow-Methods, Allow-Credentials.' },
      { t: 'Browser decides', d: 'Matches → JS may read the response. No match → response is hidden.' },
    ],
    defend: [
      'Maintain an **explicit allow-list of origins** and return only the matching one (plus `Vary: Origin`).',
      'Never reflect arbitrary `Origin` values, and never combine a permissive origin with `Allow-Credentials: true`.',
      'Use `*` only for public data with no cookies or tokens.',
      'Do exact string matching — no loose regex or `endsWith`; do not trust `null`.',
      'Still authenticate and authorise every request on the server — CORS is not access control.',
    ],
    mistakes: [
      'Reflecting the request `Origin` header into `Access-Control-Allow-Origin` with credentials enabled.',
      'Thinking a CORS error means the server was protected — the request may already have run.',
      'Allowing every sub-domain when one of them hosts user content or is vulnerable to XSS.',
      'Setting `Access-Control-Allow-Origin: *` on an authenticated API “temporarily”.',
    ],
    bad: { title: 'Vulnerable: reflect any origin, with credentials', lang: 'js', src: `app.use((req, res, next) => {
  res.set('Access-Control-Allow-Origin', req.get('Origin'));   // any site is "trusted"
  res.set('Access-Control-Allow-Credentials', 'true');         // ...and may use the victim's cookie
  next();
});` },
    code: { title: 'Fixed: exact allow-list', lang: 'js', src: `const ALLOWED = new Set(['https://app.example.com', 'https://admin.example.com']);

app.use((req, res, next) => {
  const origin = req.get('Origin');
  if (origin && ALLOWED.has(origin)) {                         // exact match only
    res.set('Access-Control-Allow-Origin', origin);
    res.set('Access-Control-Allow-Credentials', 'true');
    res.set('Vary', 'Origin');                                 // caches must key on Origin
  }
  next();
});` },
    real: 'Reflected-Origin-with-credentials misconfigurations are one of the most common findings in bug-bounty programmes: researchers repeatedly show that an attacker’s page could read logged-in users’ account data and API keys from otherwise well-protected sites.',
    tryIt: ['Select the evil origin with “Reflect any origin” + credentials — can it read the data?', 'Switch to “Exact allow-list” and compare both origins.', 'Pick `*` and enable credentials: what does the browser do?', 'Notice the “request reached server” line — CORS never stops the request itself.'],
    quiz: { q: 'A page on `evil.test` calls your API and gets a CORS error. What is true?', options: ['The request may have arrived, but the script cannot read the reply', 'The request was blocked before it left the browser', 'The server refused the request and did nothing'], answer: 0, why: 'CORS is a browser-side read restriction. The request (and its side effects) can still arrive — keep server-side authorisation.', notes: ['', 'That is only true when a preflight fails. Simple requests are sent anyway.', 'The browser enforces CORS. The server may have done the work already.'] },
  },
  {
    id: 'ssrf', n: 6, cat: 'web', icon: '🪞', title: 'SSRF (Server-Side Request Forgery)',
    tagline: 'Trick your own server into making requests the attacker cannot — into your private network.',
    problem: "Your app has a feature: “paste an image URL and we will fetch it for you”. An attacker pastes `http://169.254.169.254/latest/meta-data/` instead. Your server — which lives inside your cloud network — dutifully fetches it and shows the cloud credentials to the attacker.",
    why: [
      "Servers sit in a **trusted position**: they can reach internal APIs, databases, admin panels and the cloud provider’s metadata service that the public internet cannot. SSRF lets an outsider *borrow* that position.",
      "Any feature that fetches a URL — link previews, webhooks, PDF/image import, “import from URL”, XML parsers, OAuth callbacks — is a potential entry point. SSRF got its own place in the OWASP Top 10 in 2021 (A10) because cloud adoption made it so much more dangerous. The 2025 edition counts it under A01, Broken Access Control.",
    ],
    impact: [
      { t: 'Theft of cloud credentials', d: 'The metadata endpoint can return temporary keys with the server’s permissions — a full cloud account compromise can follow.' },
      { t: 'Access to internal services', d: 'Admin dashboards, databases, Kubernetes APIs, internal microservices with no authentication “because they are private”.' },
      { t: 'Internal network scanning', d: 'The server becomes a proxy for mapping and attacking hosts the attacker could never reach.' },
      { t: 'Bypass of firewalls and IP allow-lists', d: 'Requests now originate from a trusted internal IP address.' },
    ],
    idea: [
      "The core problem: **the attacker chooses the destination**. If your code does `fetch(userUrl)` the attacker can point it at `http://localhost:8080/admin`, `http://10.0.0.5/internal-db`, or `http://169.254.169.254/…` (the link-local address cloud providers use for instance metadata).",
      "Defending needs layers. **Allow-list** the hosts or domains you actually need (best). If you cannot, **resolve the hostname yourself, check the resulting IP** is not private, loopback or link-local, and then connect *to that IP*. Do not follow redirects blindly: a public URL may redirect to an internal one, and **DNS rebinding** can make a hostname resolve to a public IP during validation and a private IP at connection time.",
      "Also restrict the **protocol** (`http`/`https` only — not `file://`, `gopher://`, `ftp://`), set short timeouts and size limits, and **never return the raw response** to the user unless needed. On the infrastructure side: enforce **IMDSv2** on AWS (requires a session token header that simple SSRF cannot add), run the fetcher in an isolated network segment with an **egress firewall**, and give the instance a least-privilege role (lesson 14) so stolen credentials are nearly useless.",
    ],
    terms: [
      { t: 'Metadata service', d: 'Link-local endpoint (169.254.169.254) giving a cloud VM its identity and temporary credentials.' },
      { t: 'Allow-list', d: 'A list of explicitly permitted destinations; everything else is denied.' },
      { t: 'DNS rebinding', d: 'A hostname that answers with a public IP first and an internal IP later.' },
      { t: 'IMDSv2', d: 'AWS metadata version requiring a session token, making SSRF theft much harder.' },
    ],
    steps: [
      { t: 'Find a URL-fetching feature', d: 'Previews, webhooks, import, avatar-from-URL.' },
      { t: 'Supply an internal URL', d: '`localhost`, private IPs, or the metadata address.' },
      { t: 'Server fetches it', d: 'From inside the trusted network, with its own identity.' },
      { t: 'Response leaks back', d: 'Directly in the page or via error messages and timing.' },
    ],
    defend: [
      '**Allow-list** destination domains; deny everything else by default.',
      'Resolve DNS yourself, **block private, loopback and link-local ranges**, and connect to the validated IP.',
      'Disable or re-validate **redirects**; permit only `http`/`https`.',
      'Enforce **IMDSv2**, use network egress rules and keep the role’s permissions minimal.',
      'Do not return raw fetched content; set timeouts and size limits.',
    ],
    mistakes: [
      'Blocking the string `localhost` but not `127.1`, `0.0.0.0`, `[::1]`, or a domain that resolves to 127.0.0.1.',
      'Validating the URL once, then following a redirect to somewhere else.',
      'Checking the hostname text but not the IP it resolves to.',
      'Assuming an internal service needs no authentication because “nobody outside can reach it”.',
    ],
    bad: { title: 'Vulnerable: fetch whatever the user supplies', lang: 'js', src: `app.get('/preview', async (req, res) => {
  const r = await fetch(req.query.url);       // http://169.254.169.254/latest/meta-data/...
  res.send(await r.text());                   // ...and we hand the secrets right back
});` },
    code: { title: 'Fixed: allow-list, resolve, block private IPs, no redirects', lang: 'js', src: `import { lookup } from 'node:dns/promises';
import ipaddr from 'ipaddr.js';

const ALLOWED_HOSTS = new Set(['images.example.com', 'cdn.partner.com']);

app.get('/preview', async (req, res) => {
  const url = new URL(req.query.url);
  if (url.protocol !== 'https:' || !ALLOWED_HOSTS.has(url.hostname)) return res.sendStatus(400);
  const { address } = await lookup(url.hostname);
  if (ipaddr.parse(address).range() !== 'unicast') return res.sendStatus(400);  // private/loopback/link-local
  const r = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(3000) });
  res.type(r.headers.get('content-type')).send(Buffer.from(await r.arrayBuffer()).subarray(0, 1_000_000));
});` },
    real: 'Capital One (2019): an attacker exploited an SSRF flaw in a misconfigured web-application firewall to reach the AWS metadata service, obtained credentials for an over-privileged role, and copied data on about 100 million people in the US and 6 million in Canada. Regulators later fined the bank $80 million.',
    tryIt: ['With no defences, fetch the metadata URL and see what leaks.', 'Enable “Block private IPs” and retry each target — which one still gets through?', 'Try the “redirector” URL with and without “Don’t follow redirects”.', 'Turn on the allow-list: which targets survive?'],
    quiz: { q: 'Why is SSRF especially dangerous in cloud environments?', options: ['The metadata endpoint can hand out the server’s credentials', 'Cloud firewalls allow all incoming traffic', 'The attacker can read the TLS private key'], answer: 0, why: 'The link-local metadata service hands out credentials to the instance; SSRF lets an outsider make the instance ask for them.', notes: ['', 'They do not by default. SSRF works because the request comes from inside.', 'The usual prize is temporary cloud credentials from an internal address.'] },
  },
  {
    id: 'https-tls', n: 7, cat: 'crypto', icon: '🔒', title: 'HTTPS and TLS',
    tagline: 'How the padlock keeps strangers on the same Wi-Fi from reading or changing your traffic.',
    problem: "You log in at a café. Your password travels through the café’s Wi-Fi router, the ISP and a dozen other machines. If the connection is plain HTTP, every one of them can read it — and anyone on that Wi-Fi can do it with a free tool in seconds.",
    why: [
      "Everything you send over the internet passes through machines you do not control. Without encryption, passwords, session cookies, messages and payment details are **readable and modifiable by anyone along the path**. HTTPS makes that impossible in practice.",
      "It also gives you something just as important as secrecy: **authenticity**. A certificate proves you are talking to the real `bank.com`, not an attacker’s lookalike. Understanding TLS lets you configure it properly and understand every browser warning you will ever see.",
    ],
    impact: [
      { t: 'Credential and session theft', d: 'On plain HTTP, passwords and cookies are visible to anyone on the network — enabling instant account takeover.' },
      { t: 'Content tampering', d: 'Attackers (or ISPs) can inject ads, malware or scripts into your pages in transit.' },
      { t: 'Man-in-the-middle impersonation', d: 'Without certificate checks, users can be silently redirected to fake servers.' },
      { t: 'SEO, browser and compliance penalties', d: 'Browsers label HTTP sites “Not secure”; PCI-DSS, HIPAA and GDPR expect encryption in transit.' },
    ],
    idea: [
      "**TLS** (Transport Layer Security — the successor to SSL) wraps the connection in encryption; **HTTPS** is simply HTTP carried inside TLS. It gives three guarantees: **confidentiality** (nobody can read it), **integrity** (nobody can alter it undetected) and **authentication** (you are talking to the genuine server).",
      "The **handshake** (TLS 1.3): the client says hello and lists the algorithms it supports; the server replies with its **certificate** — a document signed by a trusted **Certificate Authority (CA)** that says “this public key belongs to bank.com”. The client verifies the signature chain, the domain name and the expiry date. Both sides then run a **key exchange** (ephemeral Diffie–Hellman) to agree a fresh shared secret *without ever sending it*; that secret keys fast symmetric encryption for the rest of the session. Because keys are ephemeral, recording traffic today and stealing the server key later does not decrypt it (**forward secrecy**).",
      "Certificates are free and automatic today (Let’s Encrypt, cloud providers) — there is no excuse for HTTP. Add **HSTS** (`Strict-Transport-Security`), which tells browsers “only ever use HTTPS for this site”, defeating **SSL-stripping** attacks that downgrade the first request. Redirect HTTP → HTTPS, use TLS 1.2+ only, and keep certificates renewed with automation.",
      "TLS also protects *service-to-service* traffic inside your network; “internal” is not a safe zone (lesson 14, and the mTLS idea in service meshes). And **never** tell users to click through a certificate warning — that is exactly how a man-in-the-middle attack succeeds.",
    ],
    terms: [
      { t: 'Certificate', d: 'Signed statement binding a domain name to a public key.' },
      { t: 'CA', d: 'Certificate Authority — a trusted organisation that signs certificates.' },
      { t: 'HSTS', d: 'Header forcing browsers to use HTTPS only for a domain.' },
      { t: 'Forward secrecy', d: 'Past sessions stay private even if the server’s long-term key leaks later.' },
    ],
    steps: [
      { t: 'ClientHello', d: 'Browser lists supported versions and ciphers.' },
      { t: 'Server certificate', d: 'Server proves its identity with a CA-signed certificate.' },
      { t: 'Verify & key exchange', d: 'Browser checks the chain, name and expiry; both sides derive a shared key.' },
      { t: 'Encrypted session', d: 'All HTTP data is encrypted and integrity-checked.' },
    ],
    defend: [
      'Serve **everything** over HTTPS with automatically renewed certificates; redirect HTTP to HTTPS.',
      'Enable **HSTS** (and consider preload) once you are confident HTTPS works on all sub-domains.',
      'Allow only **TLS 1.2/1.3** and modern ciphers; disable SSL 3 and TLS 1.0/1.1.',
      'Mark cookies `Secure` so they never travel over HTTP (lesson 10).',
      'Encrypt internal service traffic too (mTLS) and never disable certificate verification in client code.',
    ],
    mistakes: [
      'Using `curl -k` / `rejectUnauthorized: false` “just to make it work” and shipping it.',
      'Mixed content — an HTTPS page loading an HTTP script, which an attacker can replace.',
      'Letting certificates expire because renewal is manual.',
      'Thinking the padlock means the site is *trustworthy* — it only means the connection is private and authentic to that domain.',
    ],
    bad: { title: 'Vulnerable: plain HTTP and disabled verification', lang: 'js', src: `// server only listens on port 80
http.createServer(app).listen(80);

// client "fixes" a certificate error by switching verification off
const agent = new https.Agent({ rejectUnauthorized: false });   // accepts ANY certificate
await fetch('https://api.partner.com/pay', { agent });` },
    code: { title: 'Fixed: HTTPS everywhere + HSTS', lang: 'js', src: `// Redirect everything to HTTPS and tell browsers to remember it
app.use((req, res, next) => {
  if (!req.secure) return res.redirect(301, 'https://' + req.headers.host + req.url);
  res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  next();
});
// clients keep default verification (never disable it); fix the CA/cert instead` },
    real: 'Firesheep (2010): a free browser extension let anyone on a public Wi-Fi hijack other people’s Facebook, Twitter and other accounts because sites only encrypted the login page, not later requests. It pushed the industry to “HTTPS everywhere”.',
    tryIt: ['Choose “HTTP only” with the passive sniffer — read the password on the wire.', 'Switch to HTTPS: the sniffer sees only ciphertext.', 'Use the active attacker with a fake certificate; does clicking through the warning matter?', 'Choose “Typed http://”, run the SSL-strip attacker, then enable HSTS.'],
    quiz: { q: 'A browser shows a certificate warning for your bank. What should you do?', options: ['Stop, because someone may be intercepting the connection', 'Continue, because the connection is still encrypted', 'Continue, but only on your home network'], answer: 0, why: 'The warning means the server could not prove its identity. Proceeding is exactly what lets an attacker with a fake certificate read your traffic.', notes: ['', 'It may be encrypted, but to the attacker. The identity was not proven.', 'A home router can be compromised as well. The warning has the same meaning.'] },
  },
  {
    id: 'hashing-encryption', n: 8, cat: 'crypto', icon: '🧬', title: 'Hashing and Encryption',
    tagline: 'Two tools that look alike but solve opposite problems — know which one to reach for.',
    problem: "A developer stores passwords “encrypted” in the database. Another sends a “hashed” file and expects to get the original back. Both are confused: one tool is reversible, the other is deliberately not. Mixing them up is how companies leak millions of passwords.",
    why: [
      "Almost every security feature rests on a handful of cryptographic building blocks. Using the wrong one — or the right one wrongly — silently destroys security while everything *appears* to work.",
      "The most dangerous rule in cryptography is **“never invent your own”**. You do not need to understand the mathematics, but you must know *what each primitive is for*: hashing for integrity and fingerprints, encryption for secrecy, signatures for authenticity, encoding for neither.",
    ],
    impact: [
      { t: 'Passwords recovered by attackers', d: 'Reversible encryption or a leaked key lets a breach expose every password in plain text.' },
      { t: 'Tampering goes unnoticed', d: 'Without hashes/MACs, downloads, backups and messages can be altered without detection.' },
      { t: 'False confidence', d: 'Base64 “encoded” secrets and home-made ciphers are broken in seconds by anyone who looks.' },
      { t: 'Compliance failure', d: 'Regulations require proven algorithms; custom crypto fails audits and gives no legal protection.' },
    ],
    idea: [
      "**Hashing** is a one-way function. Any input — a word, a 4 GB file — produces a fixed-length fingerprint (SHA-256 gives 64 hex characters). The same input always gives the same hash; change a single character and the hash changes completely (the **avalanche effect**); and you cannot run it backwards. Use it to verify file integrity, build lookup keys, and (with special slow functions) store passwords (lesson 9).",
      "**Encryption** is *reversible* with a key: plaintext + key → ciphertext → (with the key) plaintext again. **Symmetric** encryption (AES-256-GCM) uses the same key to lock and unlock — fast, used for data at rest and bulk traffic. **Asymmetric** encryption (RSA, elliptic curves) uses a public key to lock and a private key to unlock, solving the “how do we share a key?” problem — it powers TLS handshakes and digital signatures.",
      "A **MAC / HMAC** is a hash that also needs a secret key: only someone with the key can produce a valid tag, proving a message is authentic and unmodified (this is how JWT HS256 works, lesson 11). A **digital signature** does the same with a key pair, so anyone can verify but only the owner can sign.",
      "And **encoding** (Base64, URL-encoding, hex) is just a *format change* for transport. It offers **zero security** — anyone can decode it instantly. If you can “decode” a secret without a key, it was never protected.",
      "Quick decision guide: *Need to get the original back?* → encryption. *Only need to check or compare?* → hash. *Need proof of who sent it or that it was not changed?* → HMAC or signature. *Just need to carry binary in text?* → encoding.",
    ],
    terms: [
      { t: 'Hash', d: 'One-way fingerprint of data; same input → same output.' },
      { t: 'AES-GCM', d: 'Modern symmetric cipher that also detects tampering (authenticated encryption).' },
      { t: 'Key', d: 'The secret that must stay secret — the algorithm itself is public.' },
      { t: 'Nonce / IV', d: 'A unique number per encryption so identical messages produce different ciphertexts.' },
    ],
    steps: [
      { t: 'Hash', d: 'data → fingerprint (cannot be reversed).' },
      { t: 'Encrypt', d: 'data + key → ciphertext.' },
      { t: 'Decrypt', d: 'ciphertext + the *right* key → data; a wrong key yields an error or garbage.' },
      { t: 'Sign / MAC', d: 'data + secret → tag proving origin and integrity.' },
    ],
    defend: [
      'Use **well-reviewed libraries and algorithms**: SHA-256/SHA-3, AES-256-GCM, Ed25519/ECDSA, never custom schemes.',
      'Never use **MD5 or SHA-1** for security, and avoid ECB mode; use authenticated encryption (GCM, ChaCha20-Poly1305).',
      'Generate keys and IVs with a **cryptographically secure random** source (`crypto.getRandomValues`), never `Math.random()`.',
      'Keep keys out of code and rotate them (lesson 13); use a KMS where possible.',
      'Use the right tool: **password hashing functions** for passwords (lesson 9), HMAC for message authenticity.',
    ],
    mistakes: [
      'Calling Base64 “encryption”.',
      'Encrypting passwords instead of hashing them — whoever holds the key (or steals it) gets every password.',
      'Reusing the same IV/nonce with the same key, or hard-coding the key beside the data.',
      'Rolling your own “XOR cipher” or “scramble function”.',
    ],
    bad: { title: 'Vulnerable: reversible “protection”', lang: 'js', src: `// Base64 is an encoding, not encryption
const stored = Buffer.from(user.password).toString('base64');
// Reversible encryption of passwords with a key sitting in the repo
const cipher = crypto.createCipheriv('aes-128-ecb', FIXED_KEY, null);` },
    code: { title: 'Fixed: right tool for each job', lang: 'js', src: `import crypto from 'node:crypto';

// 1) Integrity fingerprint: hash
const digest = crypto.createHash('sha256').update(fileBytes).digest('hex');

// 2) Secrecy: authenticated encryption with a random nonce
const iv = crypto.randomBytes(12);
const c = crypto.createCipheriv('aes-256-gcm', key /* 32 random bytes from a KMS */, iv);
const enc = Buffer.concat([c.update(plaintext), c.final()]);
const tag = c.getAuthTag();                     // detects tampering on decrypt

// 3) Authenticity between two services: HMAC
const mac = crypto.createHmac('sha256', sharedSecret).update(body).digest('hex');` },
    real: 'Adobe (2013): about 150 million user records leaked. Passwords had been *encrypted* (3DES in ECB mode, one key for all) rather than hashed, and password hints were stored in plain text. Identical passwords produced identical ciphertext, so attackers could work out the most common passwords simply by comparing entries and reading the hints.',
    tryIt: ['Hash tab: type “hello”, then “hellp” — see how completely the fingerprint changes.', 'Encrypt tab: encrypt a message, then try decrypting with the wrong key.', 'Encode tab: Base64-encode a “secret” and decode it without any key.', 'Which tab lets you recover the original with no secret at all?'],
    quiz: { q: 'You need to check that a downloaded installer was not corrupted or modified. Which primitive fits best?', options: ['A hash compared with the published SHA-256', 'Symmetric encryption with a shared key', 'Base64 encoding'], answer: 0, why: 'A hash gives a fixed fingerprint; if the file changes by even one bit, the hash differs. You do not need to recover the original.', notes: ['', 'It hides content. Here you want to detect a change, and users have no shared key.', 'It only changes the format. Anyone can encode a modified file.'] },
  },
  {
    id: 'password-hashing', n: 9, cat: 'crypto', icon: '🧂', title: 'Password Hashing',
    tagline: 'Store passwords so that even a complete database leak does not reveal them.',
    problem: "Your database leaks — it happens to everyone eventually. If passwords are plain text, every user is instantly compromised, on your site *and* on every other site where they reused the same password. How should a password be stored so that a thief holding the whole table still gets almost nothing?",
    why: [
      "Users reuse passwords. A breach of **your** database is therefore a breach of your users’ email, banking and work accounts. How you store passwords decides whether a leak is an embarrassing incident or a catastrophe for thousands of people.",
      "This is one of the few areas where there is a clear, current best practice that every developer should follow. Doing it right costs you one library call; doing it wrong is the most common reason breaches become headline news.",
    ],
    impact: [
      { t: 'Mass account takeover', d: 'Plain-text or fast-hashed passwords are cracked within hours — then reused on other services (credential stuffing).' },
      { t: 'Loss of user trust and customers', d: 'Users must be told their passwords were exposed; many leave for good.' },
      { t: 'Fines and lawsuits', d: 'Regulators treat storing passwords in plain text or weakly hashed as negligence.' },
      { t: 'Internal abuse', d: 'Staff or insiders with database access can read credentials directly.' },
    ],
    idea: [
      "The rule: **never store the password — store a slow, salted hash of it**. At login, hash what the user typed and compare; the original is never needed.",
      "**Fast hashes (MD5, SHA-1, plain SHA-256) are the wrong tool.** They are designed to be quick, so an attacker with GPUs can try *tens of billions* of guesses per second. A leaked table of fast hashes falls to a dictionary of common passwords in minutes. Use a **purpose-built password hashing function** — **Argon2id** (preferred), **scrypt** or **bcrypt** (or PBKDF2 where mandated) — which are **deliberately slow and memory-hungry**, with a tunable *work factor* so you can make them slower as hardware improves.",
      "A **salt** is a random value (unique per user) stored beside the hash and mixed into it. Two users with the same password get *different* hashes, and attackers cannot use precomputed **rainbow tables** — they must attack every account separately. Modern libraries generate and store the salt for you automatically inside the hash string. A **pepper** (a secret key kept outside the database, e.g. in a KMS) adds another layer if the database alone leaks.",
      "Also: enforce **length over complexity** (a 12+ character passphrase beats `P@ssw0rd!`), check new passwords against **breached-password lists**, allow password managers (permit paste, long inputs), rate-limit logins (lesson 16) and offer **multi-factor authentication** — because even perfect storage cannot save a weak or reused password.",
    ],
    terms: [
      { t: 'Salt', d: 'Random per-user value mixed into the hash so equal passwords differ and rainbow tables fail.' },
      { t: 'Work factor', d: 'The cost parameter (iterations/memory) that makes each guess expensive.' },
      { t: 'Credential stuffing', d: 'Trying leaked email/password pairs from one site on many others.' },
      { t: 'Pepper', d: 'A secret value stored outside the database and added to every hash.' },
    ],
    steps: [
      { t: 'User signs up', d: 'Generate a random salt; compute `slowHash(password + salt)`.' },
      { t: 'Store only the result', d: 'Algorithm, cost, salt and hash live in one string.' },
      { t: 'User logs in', d: 'Hash the typed password with the stored salt and cost.' },
      { t: 'Compare in constant time', d: 'Match → authenticated. The plain password is never stored.' },
    ],
    defend: [
      'Use **Argon2id** (or scrypt / bcrypt) from a maintained library — one line of code.',
      'Never use MD5, SHA-1 or a single round of SHA-256 for passwords.',
      'Let the library generate unique **salts**; tune the **work factor** so one hash takes ~100–500 ms and revisit yearly.',
      'Block breached and very common passwords; require length, not strange symbols.',
      'Add **MFA** and login rate-limits; upgrade old hashes transparently when users log in.',
    ],
    mistakes: [
      'Hashing with plain SHA-256 and “adding a salt” — still far too fast.',
      'One global salt for every user (that is a pepper without the secrecy).',
      'Truncating passwords or imposing a low maximum length.',
      'Emailing a user’s existing password in a “forgot password” flow (proof you store it recoverably).',
    ],
    bad: { title: 'Vulnerable: fast, unsalted hash', lang: 'js', src: `// Same password -> same hash, billions of guesses per second on a GPU
const hash = crypto.createHash('sha256').update(password).digest('hex');
await db.users.insert({ email, hash });` },
    code: { title: 'Fixed: Argon2id (salt included automatically)', lang: 'js', src: `import argon2 from 'argon2';

// signup: unique random salt + memory-hard work are handled for you
const hash = await argon2.hash(password, { type: argon2.argon2id, memoryCost: 64 * 1024, timeCost: 3, parallelism: 1 });
await db.users.insert({ email, hash });

// login
const ok = await argon2.verify(user.hash, password);   // constant-time comparison inside
if (ok && argon2.needsRehash(user.hash)) await db.users.update(user.id, { hash: await argon2.hash(password) });` },
    real: 'LinkedIn (2012): about 6.5 million password hashes were posted online; they were unsalted SHA-1 and most were cracked within days. In 2016 a far larger set (over 100 million accounts) from the same breach surfaced for sale — fuelling years of credential-stuffing attacks.',
    tryIt: ['Pick MD5 and an 8-character lowercase password — how long to crack?', 'Switch to bcrypt or Argon2id — same password, new time.', 'Slide the length from 6 to 12 and watch the time explode.', 'Use the “common passwords” attack: does length help against a dictionary?'],
    quiz: { q: 'Why is a slow hash like Argon2id better than SHA-256 for passwords?', options: ['Each guess costs real time and memory', 'Its output is longer, so it is harder to reverse', 'It adds a salt, which SHA-256 cannot use'], answer: 0, why: 'Password hashes should be expensive: attackers need millions or billions of guesses, so slowing each guess by 10,000× makes cracking impractical.', notes: ['', 'Attackers do not reverse hashes. They guess and compare, so speed matters.', 'You can salt SHA-256 too. It would still be far too fast.'] },
  },
  {
    id: 'secure-sessions', n: 10, cat: 'identity', icon: '🍪', title: 'Secure Sessions',
    tagline: 'After login, a tiny cookie is the key to the account — protect it like a password.',
    problem: "HTTP forgets who you are between requests, so after you log in the server hands your browser a **session ID** and expects it back each time. Anyone who gets that ID *is you* — no password needed. How do attackers steal it, and how do you make a stolen or guessed ID worthless?",
    why: [
      "Logging in is only the first step; the session is what **keeps** you logged in for days. A stolen session cookie bypasses passwords, MFA and everything else you built, because the server believes the user already proved who they are.",
      "Session handling is also where many subtle bugs live: cookies without the right flags, IDs that are never renewed, sessions that never expire, and logout that does nothing. Learning the handful of cookie flags and lifecycle rules closes a whole class of takeovers.",
    ],
    impact: [
      { t: 'Account hijacking without a password', d: 'Whoever holds the cookie is logged in, even bypassing multi-factor authentication.' },
      { t: 'Session fixation', d: 'If the ID is not renewed on login, an attacker who planted a known ID before login owns the session afterwards.' },
      { t: 'Long-lived exposure', d: 'Sessions that never expire stay usable on a stolen laptop or a leaked log file forever.' },
      { t: 'Failure of “logout”', d: 'If the server does not invalidate the session, “logging out” only deletes the cookie while a copy keeps working.' },
    ],
    idea: [
      "A session is a **random, unguessable ID** (128+ bits from a secure random generator) mapped on the server to the user’s data. The ID travels in a **cookie**, so the cookie’s *attributes* are your security controls: **`HttpOnly`** hides it from JavaScript (so XSS cannot read it), **`Secure`** sends it only over HTTPS (so sniffers cannot see it), and **`SameSite=Lax/Strict`** stops it riding along on cross-site requests (CSRF, lesson 4). Add the `__Host-` prefix to bind it to the exact host and path.",
      "The lifecycle matters too. **Regenerate the session ID on login** and on privilege change (defeats fixation). Apply an **idle timeout** (e.g. 30 minutes) and an **absolute timeout** (e.g. 12 hours; shorter for banks). On **logout, destroy the session on the server**, not just in the browser. Offer “log out everywhere” and revoke sessions after a password change.",
      "Where to keep session data: server-side stores (Redis, database) let you revoke instantly. Self-contained tokens like JWTs (lesson 11) are stateless and convenient but harder to revoke — often the better compromise is short-lived tokens plus refresh tokens that *can* be revoked.",
      "For high-value actions, ask again (**step-up authentication**), and consider binding sessions to risk signals — alert on a new device or country, and let users see their active sessions.",
    ],
    terms: [
      { t: 'HttpOnly', d: 'Cookie cannot be read by JavaScript.' },
      { t: 'Secure', d: 'Cookie is sent only over HTTPS.' },
      { t: 'Session fixation', d: 'Attacker sets a known session ID before the victim logs in.' },
      { t: 'Idle / absolute timeout', d: 'Expire after inactivity / after a maximum lifetime.' },
    ],
    steps: [
      { t: 'Login succeeds', d: 'Server creates a new random session ID.' },
      { t: 'Cookie issued', d: '`Set-Cookie` with `HttpOnly; Secure; SameSite`.' },
      { t: 'Browser returns it', d: 'Server looks up the session on every request.' },
      { t: 'End of life', d: 'Idle/absolute timeout or logout destroys the server-side session.' },
    ],
    defend: [
      'Set **`HttpOnly; Secure; SameSite=Lax`** (or `Strict`) and prefer the `__Host-` prefix.',
      '**Regenerate** the session ID at login and when privileges change.',
      'Use **idle and absolute timeouts**; invalidate on the server at logout and password change.',
      'Generate IDs with a secure random source; never put the user id, email or role in a guessable ID.',
      'Serve everything over HTTPS (lesson 7) and add HSTS; show users their active sessions.',
    ],
    mistakes: [
      'Storing the session token in `localStorage` (readable by any XSS) when a cookie would do.',
      'Putting the session ID in the URL (`?sid=…`) where it leaks via logs, Referer and sharing.',
      'Keeping the same ID before and after login.',
      '“Remember me” cookies that never expire and are not revocable.',
    ],
    bad: { title: 'Vulnerable: weak cookie, never renewed', lang: 'js', src: `res.cookie('sid', req.session.id);               // readable by JS, sent over HTTP, SameSite default
// login handler keeps the SAME session id => fixation
req.session.userId = user.id;
// logout only clears the browser copy
app.post('/logout', (req, res) => { res.clearCookie('sid'); res.sendStatus(204); });` },
    code: { title: 'Fixed: strict cookie + regenerate + server-side logout', lang: 'js', src: `app.use(session({
  name: '__Host-sid',
  secret: process.env.SESSION_SECRET,
  resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 30 * 60 * 1000 }, // idle 30 min
}));

app.post('/login', async (req, res) => {
  const user = await authenticate(req.body);
  req.session.regenerate(() => { req.session.userId = user.id; res.sendStatus(204); });   // new ID after login
});
app.post('/logout', (req, res) => req.session.destroy(() => res.clearCookie('__Host-sid').sendStatus(204)));` },
    real: 'In 2023 a well-known YouTube creator’s channel was taken over after an employee ran malware that stole browser session cookies — letting attackers bypass the password and two-factor prompts entirely. “Infostealer” malware now sells stolen session cookies at scale.',
    tryIt: ['Turn everything off and run all five attacks — count the failures.', 'Enable `HttpOnly` and rerun the XSS attack.', 'Enable `Secure` and then the network sniffing attack.', 'Which single missing setting lets session fixation succeed?'],
    quiz: { q: 'Which cookie flag stops injected JavaScript (XSS) from reading the session cookie?', options: ['HttpOnly', 'Secure', 'SameSite'], answer: 0, why: '`HttpOnly` makes the cookie invisible to `document.cookie`, so an XSS payload cannot read and exfiltrate it.', notes: ['', 'It sends the cookie only over HTTPS. Scripts can still read it.', 'It limits cross-site sending, which helps against CSRF, not against scripts on your page.'] },
  },
];
