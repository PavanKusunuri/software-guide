/* Harder follow-ups for the backend and security questions, keyed by question id (see content/index.js) */
export const FOLLOW_BACKEND = {
  'secure-api-rate-limit': [
    { q: 'Every IP address tries only one password. Your limits never trigger. How do you notice?', a: 'I watch totals: failed logins across all accounts, the share of successful ones and logins from new devices. When they jump, a challenge is switched on for everyone. Refusing known leaked passwords and offering a second factor make the attack far less useful.' },
    { q: 'One endpoint costs fifty times more than the others. Is “100 requests per minute” enough?', a: 'No. I count by cost: an expensive call takes several tokens or has its own small limit. I also cap how many of them one user can run at the same time, because a few slow reports can hold all database connections.' },
    { q: 'How should a well-behaved client react to a 429?', a: 'Wait as long as `Retry-After` says, add a little random delay, and give up after a few attempts. Retrying at once makes it worse. The user sees a plain message and not a spinner that never ends.' },
  ],
  'jwt-storage-logout': [
    { q: 'An employee is dismissed, and their access token is valid for ten more minutes. What then?', a: 'For such cases the services check a session version or a block list in Redis, at least on sensitive actions. It costs a lookup, so I decide which endpoints need an immediate block and which can wait for the expiry.' },
    { q: 'How do you change the signing key without logging everyone out?', a: 'Each token names its key with `kid`, and the JWKS URL publishes both keys for a while. First publish the new key, then sign with it, and remove the old one after the longest token lifetime has passed.' },
    { q: 'The website and the API are on different domains. What changes for the cookie?', a: '`app.example.com` and `api.example.com` are the same **site**, so a strict cookie still works, but I need CORS with credentials. On two unrelated domains it needs `SameSite=None; Secure`, and browsers may block it as a third-party cookie, so I would move the API under the same site.' },
  ],
  'last-item-concurrency': [
    { q: 'An order has three items, and one of them is sold out. What happens?', a: 'All updates are in one transaction, so one update with zero rows rolls everything back. I update the items in a fixed order, such as by ID, so that two orders cannot deadlock. Whether a partial order is allowed is a product decision.' },
    { q: 'You count the active reservations and then insert one. Is that safe?', a: 'No, it is the same gap between reading and writing. Two requests can both see one item free. I lock the item row with `SELECT … FOR UPDATE` first, then count and insert in the same transaction.' },
    { q: 'The payment succeeds after the reservation has expired. What now?', a: 'I try to take the item again in the transaction that records the payment. If it is gone, I refund automatically and tell the customer. To make this rare, the payment page times out before the reservation does.' },
  ],
  'webhook-handling': [
    { q: 'Your worker fails while handling an event. Who sends it again?', a: 'Nobody: I already answered 200, so the retry is my job. The row stays unfinished, the worker counts attempts and waits longer each time, and after several failures marks it as failed and alerts us.' },
    { q: 'The signing secret has to be changed. How do you avoid losing events?', a: 'For a while both secrets must be accepted. Stripe can keep the old one alive for some hours and then signs with both. I deploy the new secret inside that window and check that events still arrive.' },
    { q: 'Two workers handle two events of the same payment at once. What stops the order from going backwards?', a: 'The update names the state it expects, for example set `PAID` only where the status is `PENDING`. Side effects such as the confirmation email happen only if that update changed a row.' },
  ],
  'leaked-secret': [
    { q: 'The leaked value is a database password used by ten services. How do you change it without downtime?', a: 'I create a second database user with a new password, move the services over one by one and then disable the first. If there are signs of abuse, I block the access at once and accept a short outage.' },
    { q: 'CloudTrail shows nothing strange. Can you relax?', a: 'Not completely. Not everything is recorded by default, for example reading files in S3 needs data events. I check all regions, the bill, new users and roles, and trust rules that let other accounts in, and I keep watching.' },
    { q: 'How do you talk to the colleague who pushed it?', a: 'Without blame. It happens to careful people, and the fix belongs in the system: push protection and no long-lived keys. If people fear blame, they report late, and late is what makes a leak expensive.' },
  ],
  'npm-supply-chain': [
    { q: 'You run `npm ci --ignore-scripts`. Are you safe from a bad package?', a: 'No. It only stops code that runs during installation. The code still runs when my app or my tests import it. So limited permissions and an eye on outgoing connections still matter.' },
    { q: 'How do you know that a package was really built from its public source?', a: 'npm can publish provenance that names the repository and the build, and `npm audit signatures` checks it. It proves where the package came from, not that the code is good: a taken-over repository still produces valid provenance.' },
    { q: 'The bad version sits deep inside a package you cannot change. How do you remove it today?', a: 'I pin the last good version with `overrides` in `package.json`, update the lockfile, check with `npm ls` and deploy. I remove the override when the parent package releases a fix.' },
  ],
  'tenant-isolation': [
    { q: 'How do background jobs and the admin tool work with row-level security?', a: 'A job carries the tenant ID and sets it before its queries. Work across all tenants uses a separate database role with `BYPASSRLS`, used only by that code and logged.' },
    { q: 'Does row-level security make queries slower?', a: 'The rule is an extra condition, so the indexes should start with `tenant_id`. Then the cost is usually small. I check the query plans as the application user, because a superuser skips the rule.' },
    { q: 'A customer asks you to delete all their data. How hard is that with shared tables?', a: 'Every row has the tenant ID, so I delete in batches, children before parents. The easy ones to forget are files, search indexes, caches and analytics. Backups expire after their retention time, and I say that clearly.' },
  ],
  'deep-pagination': [
    { q: 'How do you go to the **previous** page with a cursor?', a: 'I turn the query around: rows newer than the first one on the screen, sorted the other way, limit 20. Then I reverse them in code, so they appear in the usual order.' },
    { q: 'Users can also sort by price. Does your cursor still work?', a: 'The cursor and the index have to follow the sort: `(price, id)` with an index on the same two. Each sort order needs its own, so I offer only a few. A column that can be `NULL` breaks the comparison and needs its own handling.' },
    { q: 'The whole list must be exported. Do you still page from the browser?', a: 'No. A background job walks through the table in batches with the same cursor technique, writes a file to object storage and sends a link. It never holds one long transaction open.' },
  ],
  'cors-error-everywhere': [
    { q: 'The OPTIONS request succeeds, but the real request still fails with CORS. Why?', a: 'The headers must be on the real answer too, including error answers. With cookies, the origin must be written out exactly, `Allow-Credentials` must be `true`, and the browser code must send `credentials: "include"`.' },
    { q: 'Your code cannot read the `X-Total-Count` header, although the network tab shows it. Why?', a: 'Across origins, JavaScript may read only a few basic response headers. The server has to list the others in `Access-Control-Expose-Headers`.' },
    { q: 'Does CORS protect a WebSocket?', a: 'No. The browser sends the `Origin` header but blocks nothing. The server has to check it during the handshake, or any website can open a connection with my user’s cookies.' },
  ],
  'dangerous-file-upload': [
    { q: 'You allow PDF files. What can be dangerous about a PDF?', a: 'It can carry scripts and links, and attacks against old viewers. I scan it, serve it from the separate domain as a download, and make previews in an isolated worker, not on the main server.' },
    { q: 'Your server unpacks uploaded ZIP files. What do you check?', a: 'The unpacked size and the number of files, counted while unpacking and not taken from the header. Every path must stay inside the target folder, and links are refused. It runs in a worker with limits on memory and time.' },
    { q: 'The virus scanner is down. What happens to new uploads?', a: 'They stay in quarantine and show “being checked”. I do not release unscanned files to other people just to keep things moving. An alert fires when the waiting line grows.' },
  ],
  'password-reset-flow': [
    { q: 'A user has lost both the password and the second factor. How do they get back in?', a: 'With the recovery codes given at setup. Recovery through support is where attackers try, so it needs a strict written process, a waiting time and a notice to the account owner.' },
    { q: 'Somebody requests thousands of resets for one address. What do you do?', a: 'A limit per address and per IP, such as three per hour, with the same reply on the screen either way. Then the victim’s mailbox is not flooded, and the function cannot be used to find customers.' },
    { q: 'Which rules do you set for the new password?', a: 'Length matters more than special characters: at least 15 if the password is the only factor, 8 with a second factor, long passphrases allowed, leaked passwords refused, and no forced regular change. That follows the current NIST guidance.' },
  ],
};
