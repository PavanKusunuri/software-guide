/* The most commonly asked scenario questions */
export const ASKED = [
  {
    id: 'toughest-challenge', cat: 'people', icon: '🏔️', title: 'What is the toughest challenge you have faced?',
    aka: ['Tell me about a difficult bug.', 'What project are you most proud of?', 'Describe a hard technical problem you solved.'],
    tests: 'Whether you can take a messy problem, reason through it and own the result. They also check that the story is really yours, so expect follow-ups on every detail.',
    short: 'Pick **one** real problem. Say what was at stake in one sentence, what made it hard in one sentence, then spend most of the time on **what you did and why**. End with a result you can measure and one thing you do differently now.',
    steps: [
      { t: 'Situation (15 seconds)', d: 'Only the context they need: what the system does, who uses it and what was going wrong. Skip the company history.' },
      { t: 'Task (10 seconds)', d: 'What **you** were responsible for. If it was a team effort, say which part was yours.' },
      { t: 'Action (60 seconds)', d: 'The heart of the answer. What you checked first, what you ruled out, the options you had and why you chose one. Say "I", not "we", for your own work.' },
      { t: 'Result (20 seconds)', d: 'A before and after: response time, errors, support tickets, hours saved. If you never measured it, say what you observed instead. Do not invent a number.' },
      { t: 'Lesson (10 seconds)', d: 'What changed in how you work: a test, an alert, a habit. This is what makes the answer sound senior.' },
    ],
    weak: '"The toughest challenge was learning React in two weeks. It was difficult but I worked hard and the team was happy."',
    weakWhy: 'No stakes, no decisions and no detail to ask about. Anybody could say it.',
    strong: '"Our checkout failed for about 2% of orders, only at peak time, and nobody could reproduce it. I owned the fix. I added a request ID across the three services and saw that every failure waited exactly 30 seconds for a database connection. A report job was holding connections during peak. I moved it to a read replica and capped its pool. Failures dropped to almost zero, and we now alert on pool wait time, which had been invisible before."',
    strongNote: 'This is an example of the shape. Use your own story: the follow-up questions will expose a borrowed one.',
    follow: [
      { q: 'What would you do differently today?', a: 'Name one honest improvement, such as adding tracing earlier or asking for help sooner. "Nothing" sounds like you did not reflect.' },
      { q: 'What other options did you consider?', a: 'Have two ready, with the reason you rejected each: too slow to ship, too risky, or it only hid the symptom.' },
      { q: 'What if I only have small projects?', a: 'Small is fine. A hard bug in a college or personal project, explained step by step, beats a big project where you only watched.' },
    ],
    star: true,
    links: [['pb', 'tracing'], ['pb', 'connection-pooling'], ['pb', 'monitoring']],
  },
  {
    id: 'production-down', cat: 'incident', icon: '🔥', title: 'The production server is down. What do you do?',
    aka: ['The site is returning 500s, walk me through it.', 'You get paged at 2 a.m. What first?', 'How do you handle an outage?'],
    tests: 'Calm and order. They want to hear you **restore service first and find the root cause second**, and tell people what is happening while you do it.',
    short: 'First I **confirm** it and check **how many users** are affected. I tell the team and open an incident. Then I ask **what changed**, because a recent deploy or config change is a very common cause, and I **roll back** if one lines up. If not, I follow the request path from DNS to the database until I find the broken layer. Once users are back, I look for the root cause and write a blameless postmortem.',
    steps: [
      { t: 'Confirm and size it', d: 'Is it really down, or only for me? All users or one region? One endpoint or everything? Check the external uptime monitor and the error-rate graph.' },
      { t: 'Tell people', d: 'Open an incident channel, name one person to lead, and post a short update: what is broken, who is affected, when the next update comes.' },
      { t: 'Ask what changed', d: 'Deploys, config, feature flags, migrations, expired certificates, a traffic spike, a cloud provider incident. Match the time against the start of the errors.' },
      { t: 'Stop the damage', d: 'Choose the fastest safe action: **roll back**, turn off a flag, fail over, add capacity, or show a maintenance page. You do not need the root cause yet.' },
      { t: 'Follow the request', d: 'If nothing changed, go layer by layer: DNS, TLS, load balancer, app process, database, third parties. Save logs and metrics **before** you restart anything.' },
      { t: 'Verify, then learn', d: 'Check real user traffic, not only the health check. Then write the timeline, the root cause and two or three actions that have an owner and a date.' },
    ],
    clues: [
      ['Cannot connect at all', 'DNS, firewall, or the machine is gone', '`dig`, `curl -v`, cloud console'],
      ['502 or 503 from the load balancer', 'App crashed, or no healthy instances', 'Target health, app logs, restart count'],
      ['504 or very slow, then failing', 'App is waiting on something', 'Database connections, downstream latency'],
      ['Process keeps restarting', 'Out of memory, bad config, failed start-up', '`dmesg`, `journalctl`, exit code (137 often means out of memory)'],
      ['Writes fail, reads work', 'Disk full, or the database became read-only', '`df -h`, `df -i`, database role'],
      ['Every HTTPS call fails at once', 'Expired certificate', '`openssl s_client`'],
    ],
    code: { title: 'First five minutes on a Linux server', lang: 'bash', src: `# Is it reachable, and what does it answer?
curl -sv --max-time 5 https://example.com/health

# Is the app running, and why did it stop?
systemctl status myapp
journalctl -u myapp --since "30 min ago" | tail -100

# Out of memory? Out of disk? Out of inodes?
dmesg -T | grep -iE "out of memory|killed process"
free -m; df -h; df -i

# Is it listening, and how many connections are open?
ss -ltnp; ss -s

# Has the certificate expired?
echo | openssl s_client -connect example.com:443 -servername example.com 2>/dev/null \\
  | openssl x509 -noout -dates

# On Kubernetes: last crash logs, then undo the last release
kubectl get pods
kubectl logs deploy/myapp --previous
kubectl rollout undo deploy/myapp` },
    weak: '"I would log in to the server, check the logs and restart it."',
    weakWhy: 'A restart may help, but it can destroy the evidence. Nobody was told, impact was not checked, and nothing prevents a repeat.',
    strong: '"I check the impact and open an incident. If a release went out ten minutes before the errors began, I roll it back straight away and debug it afterwards in staging. I post updates every 15 minutes, and afterwards I make sure we have an alert that would have caught it before customers did."',
    follow: [
      { q: 'What if the rollback does not fix it?', a: 'Then the release was probably not the cause, or it changed something a rollback cannot undo, such as a migration or bad cached data. Go back to following the request layer by layer.' },
      { q: 'What if you cannot find the cause?', a: 'Keep service up with a workaround, escalate early to someone who knows that system, and say clearly what you have already ruled out.' },
      { q: 'How do you stop it happening again?', a: 'Remove single points of failure, use health checks with automatic replacement, release with a canary, alert on symptoms users feel, and practise the runbook.' },
    ],
    drill: {
      intro: '02:10. Your phone rings: "Checkout is returning 500 errors."',
      turns: [
        { s: 'You open your laptop. What is your first move?', o: [
          { t: 'Restart every server', w: 'You may lose the evidence, and you do not know yet whether the servers are the problem.' },
          { t: 'Check the error graph for scope, and open an incident', good: true, w: 'Right. In one minute you know it is all users, checkout only, since 01:58, and the team knows you are on it.' },
          { t: 'Start reading the checkout source code', w: 'Too deep, too early. You do not know the scope or the start time yet.' } ] },
        { s: 'Errors began at 01:58. The deploy log shows a checkout release at 01:55.', o: [
          { t: 'Roll the release back now', good: true, w: 'Right. The timing fits and a rollback is quick. You can study the bug when nobody is waiting.' },
          { t: 'Debug the new code and push a hotfix', w: 'A rushed fix at 2 a.m. takes longer and can add a second bug. Users stay broken meanwhile.' },
          { t: 'Add more servers', w: 'More copies of broken code still return 500.' } ] },
        { s: 'The error rate falls back to normal. Are you done?', o: [
          { t: 'Yes, back to bed', w: 'The bad release is still in the pipeline and could be deployed again in the morning.' },
          { t: 'Find who wrote the bug and tell their manager', w: 'Blame makes people hide mistakes. Ask how the process let it through.' },
          { t: 'Test a real checkout, block that release, and schedule a blameless postmortem', good: true, w: 'Right. You verified as a user, closed the hole for tonight, and set up the permanent fix.' } ] },
      ],
    },
    links: [['pb', 'health-checks'], ['pb', 'deployments'], ['pb', 'monitoring'], ['pb', 'backup-failover']],
  },
  {
    id: 'staging-not-prod', cat: 'incident', icon: '🎭', title: 'An API works in staging but not in production. Why?',
    aka: ['It works on my machine.', 'Same code, different result. How do you debug it?', 'How do you keep environments the same?'],
    tests: 'Whether you debug by **comparing differences** instead of guessing. If the code is the same, something around the code is not.',
    short: 'If the build is the same, the difference is in the **environment**. I first get the **exact failure**: status code, request ID and logs. Then I check whether the request even **reaches the app**. That splits the problem in half: network, gateway and TLS on one side; config, secrets, permissions, data and load on the other. I compare the two environments on that side until I find the difference.',
    steps: [
      { t: 'Get the exact error', d: 'Call the production endpoint with `curl -v` and note the status, the response headers and the request ID. "Not working" is not a symptom you can debug.' },
      { t: 'Is it really the same build?', d: 'Compare the commit or image digest in both places. A failed deploy, an old cached bundle or a missed migration is very common.' },
      { t: 'Does the request reach the app?', d: 'Look for the request ID in the app logs. **Not there:** DNS, firewall, load balancer, WAF, gateway route or TLS. **There:** the problem is in the app or something it calls.' },
      { t: 'Compare the config', d: 'Diff the **names** of environment variables, then the secrets, API keys, feature flags, allowed origins and URLs. Look for a production app still pointing at a sandbox service.' },
      { t: 'Compare permissions and network', d: 'Production is usually stricter: IAM roles, security groups, private subnets, database grants, and partners who only allow known IP addresses.' },
      { t: 'Compare data and load', d: 'Staging has 1,000 clean rows and one user. Production has 50 million rows, old nulls, several instances and real concurrency.' },
      { t: 'Fix the gap for good', d: 'Build once and promote the same artifact, keep infrastructure as code, validate config at start-up, and run a smoke test after each deploy.' },
    ],
    clues: [
      ['401 or 403', 'Wrong key, wrong audience, missing role, or a WAF block', 'Which layer sent it? Check response headers'],
      ['404 only in production', 'Gateway route or path prefix is missing, or old build', 'Gateway config, deployed version'],
      ['502 or 504', 'App crash, wrong port, or a proxy timeout shorter than the query', 'Load balancer logs, timeouts at each hop'],
      ['Works in curl, fails in the browser', 'CORS, cookies, or mixed content', '`Access-Control-Allow-Origin`, cookie `Domain` and `SameSite`'],
      ['`ECONNREFUSED`', 'Host reached, but nothing is listening there', 'Port, bind address, wrong host'],
      ['Connection times out', 'Packets are dropped on the way', 'Security group, route, NAT, partner allow list'],
      ['Fails only sometimes', 'One bad instance, session kept in memory, or replica lag', 'Group errors by instance ID'],
      ['Slow, then fails', 'Missing index, large data or an exhausted pool', '`EXPLAIN`, pool wait time'],
    ],
    code: { title: 'Fail at start-up, not at 2 a.m.', lang: 'js', src: `// config.js: import this first. A missing value stops the deploy,
// so the old version keeps serving traffic.
const required = ['DATABASE_URL', 'PAYMENT_API_URL', 'PAYMENT_API_KEY', 'ALLOWED_ORIGIN'];

const missing = required.filter((name) => !process.env[name]);
if (missing.length) {
  // Log names only. Never log the values.
  throw new Error('Missing config: ' + missing.join(', '));
}

if (process.env.APP_ENV === 'production' && process.env.PAYMENT_API_URL.includes('sandbox')) {
  throw new Error('Production is pointing at the payment sandbox');
}

export const config = Object.freeze({
  version: process.env.GIT_SHA ?? 'unknown', // return this from /health
  databaseUrl: process.env.DATABASE_URL,
  paymentUrl: process.env.PAYMENT_API_URL,
  paymentKey: process.env.PAYMENT_API_KEY,
  allowedOrigin: process.env.ALLOWED_ORIGIN,
});` },
    weak: '"Maybe the environment variables are wrong. I would check them and redeploy."',
    weakWhy: 'It is a good guess, but only a guess. If it is wrong, there is no next step.',
    strong: '"I call it with curl and get a 504 after 30 seconds. The request ID is in the app logs, so the network in front is fine. The trace stops at a call to the payment partner, which works from staging. A timeout rather than a refusal suggests dropped packets, and I find that the partner allows only known IPs and our production NAT address was never added. I get it added, then put a partner connectivity check in our post-deploy smoke test."',
    follow: [
      { q: 'How do you debug production safely?', a: 'Prefer read-only tools: logs, traces, metrics and a test account. Raise the log level for one request or user if you can. Avoid editing code on the server or copying customer data to your laptop.' },
      { q: 'Should staging be identical to production?', a: 'Same artifact, same infrastructure code and the same kind of services, but usually smaller. It will never match real traffic and data, so you still need canary releases and good monitoring.' },
      { q: 'The browser says CORS error, but CORS is configured. Why?', a: 'Often the real failure is a 500, or a block from the WAF, whose response does not carry the CORS headers. The browser then reports CORS. Check the real status in the server or gateway logs.' },
    ],
    drill: {
      intro: 'POST /orders works in staging. In production, users see "Something went wrong".',
      turns: [
        { s: 'Where do you start?', o: [
          { t: 'Redeploy production and hope', w: 'If the cause is config or network, you will get the same result a few minutes later.' },
          { t: 'Add log lines to the code and release', w: 'Maybe later. You have not read the information that already exists.' },
          { t: 'Send the request with curl -v and note the status and request ID', good: true, w: 'Right. It returns 500 with request ID a91f. Now you have something to search for.' } ] },
        { s: 'Request a91f is in the app logs: "permission denied for table orders".', o: [
          { t: 'Compare the database user and grants with staging', good: true, w: 'Right. The request reached the app and the database answered, so it is a permissions difference. Staging connects as the table owner; production uses a limited user.' },
          { t: 'Check DNS and the load balancer', w: 'The request is already in the app logs, so everything in front of the app is working.' },
          { t: 'Increase the database size', w: 'The database refused the query. It is not overloaded.' } ] },
        { s: 'The new migration created the table but gave no grants to the production user. What is the best fix?', o: [
          { t: 'Let the app connect as the database admin', w: 'It works, but one SQL injection would then own the whole database.' },
          { t: 'Put the GRANT in a migration, and use the same limited user in staging', good: true, w: 'Right. Production is fixed in a repeatable way, and staging will catch the next missing grant.' },
          { t: 'Run the GRANT by hand and move on', w: 'Fine as an emergency step, but the next new table will break in the same way.' } ] },
      ],
    },
    links: [['pb', 'deployments'], ['pb', 'tracing'], ['sec', 'cors'], ['sec', 'secrets-management'], ['sec', 'iam-least-privilege']],
  },
  {
    id: 'bot-attacks', cat: 'security', icon: '🤖', title: 'How do you handle bot attacks?',
    aka: ['Someone is brute forcing our login.', 'A scraper is taking the site down.', 'Bots buy all the tickets. What do you do?'],
    tests: 'Whether you think in **layers** and protect real users too. "Add a CAPTCHA" or "block the IP" alone is the answer they hear most.',
    short: 'I first find out **what the bots want**: logging in, scraping, buying stock or knocking us over. Then I use layers. At the **edge**, a CDN and WAF with bot rules and rate limits. In the **app**, limits per account, device and action, not only per IP. At the **business** level, MFA, purchase limits and queues. New rules start in **count-only mode** so I do not block customers, and I keep measuring because attackers adapt.',
    steps: [
      { t: 'Confirm it is bots', d: 'It could be a marketing campaign or a retry bug in your own app. Look at requests per IP, account and path, failed logins, odd user agents, and traffic with no page views before it.' },
      { t: 'Name the attack', d: '**Credential stuffing** hits login. **Scraping** hits listings. **Card testing** hits payment. **Hoarding** hits stock. **Floods** hit anything expensive. Each needs a different defence.' },
      { t: 'Slow it at the edge', d: 'Turn on the CDN or WAF bot rules, rate limit the attacked path, and challenge suspicious traffic. Blocking here is cheap because your servers never see it.' },
      { t: 'Limit by more than IP', d: 'Botnets rotate thousands of addresses, while an office or mobile network shares one. Combine IP, account, device, session and the cost of the action.' },
      { t: 'Remove the profit', d: 'MFA and leaked-password checks for login, purchase limits and a waiting room for drops, verification before trials. If the attack stops paying, most bots move on.' },
      { t: 'Protect good traffic', d: 'Search engines, uptime monitors and partners are bots too. Verify them properly, since anybody can copy a user agent. Watch the false positive rate.' },
      { t: 'Clean up and watch', d: 'Reset accounts that were broken into, alert on failed-login ratio and challenge rate, and expect a second wave.' },
    ],
    clues: [
      ['Many failed logins, many usernames', 'Credential stuffing', 'MFA, leaked-password check, limits per account and IP'],
      ['Thousands of attempts on one account', 'Brute force', 'Growing delays, alert the owner'],
      ['Pages read in order, day and night', 'Scraping', 'Rate limits, login for bulk data, offer an API'],
      ['Many small payments, high decline rate', 'Card testing', 'Payment provider fraud rules, limit attempts per session'],
      ['Stock in carts, never paid', 'Inventory hoarding', 'Short holds, limits per customer, waiting room'],
      ['Search endpoint flooded', 'Application-layer DDoS', 'CDN caching, WAF rate rule, drop optional work'],
    ],
    code: { title: 'Login limit per account and per IP (Redis)', lang: 'js', src: `const LIMITS = { account: 5, ip: 50 }; // attempts per minute

async function attempts(scope, id) {
  const minute = Math.floor(Date.now() / 60_000);
  const key = \`login:\${scope}:\${id}:\${minute}\`;
  // INCR is atomic, so parallel requests cannot slip past the count
  const [[err, count]] = await redis.multi().incr(key).expire(key, 120).exec();
  if (err) throw err;
  return count;
}

app.post('/login', async (req, res) => {
  const email = String(req.body.email ?? '').trim().toLowerCase();
  // req.ip is only safe if "trust proxy" matches your real load balancer.
  // Otherwise a bot can fake X-Forwarded-For and get a new limit each time.
  const [perAccount, perIp] = await Promise.all([
    attempts('account', sha256(email)),
    attempts('ip', req.ip),
  ]);

  if (perAccount > LIMITS.account || perIp > LIMITS.ip) {
    return res.status(429).set('Retry-After', '60').json({ error: 'Too many attempts. Try again in a minute.' });
  }

  const user = await verifyPassword(email, req.body.password);
  // Same message either way, so bots cannot learn which emails exist
  if (!user) return res.status(401).json({ error: 'Email or password is incorrect.' });
  return startSession(res, user); // then ask for MFA
});` },
    weak: '"I would block the IP addresses and add a CAPTCHA."',
    weakWhy: 'Botnets change IPs in seconds, and solving services answer CAPTCHAs cheaply. Real users pay the price on every login.',
    strong: '"Failed logins jumped from 3% to 80%, spread over thousands of IPs, one or two tries each. That is credential stuffing, so per-IP limits alone will not help. I turn on the WAF bot rules for the login path in count mode, check that they do not match real users, then enforce them. I add per-account limits, challenge only risky logins, and force a password reset on any account the bots got into."',
    follow: [
      { q: 'Why not lock an account after five failures?', a: 'A hard lock lets an attacker lock out any user on purpose. Use growing delays, a challenge or MFA, and let known devices continue.' },
      { q: 'How do you know a visitor is really Googlebot?', a: 'Not by the user agent. Do a reverse DNS lookup on the IP, check that the name belongs to Google, then resolve that name forward and check it gives the same IP. Google also publishes its IP ranges.' },
      { q: 'Does robots.txt stop scrapers?', a: 'No. It is a polite request that good crawlers follow. It can even point an attacker to paths you hoped to hide.' },
      { q: 'What if Redis is down?', a: 'Decide in advance. Failing open keeps users logging in but removes the limit; failing closed blocks everyone. A common middle way is a rough in-memory limit per server, plus the edge rules.' },
    ],
    drill: {
      intro: 'Login traffic is 20 times higher than normal and the login service is struggling.',
      turns: [
        { s: 'What do you check first?', o: [
          { t: 'The success rate, and how attempts spread over IPs and accounts', good: true, w: 'Right. 95% fail, with 40,000 usernames from 9,000 IPs. This is credential stuffing, not a busy day.' },
          { t: 'Nothing, just scale out the login service', w: 'You would be paying to serve the attack faster, and it might succeed on more accounts.' },
          { t: 'Block the top 10 IP addresses', w: 'With 9,000 IPs sending a few requests each, the top 10 are a tiny part.' } ] },
        { s: 'You need relief in the next few minutes.', o: [
          { t: 'Turn login off for everyone', w: 'Now the attacker has taken you offline without even trying.' },
          { t: 'Lock every account that had a failed attempt', w: 'You would lock 40,000 real people out of their accounts.' },
          { t: 'Turn on WAF bot rules and challenges, on the login path only', good: true, w: 'Right. Most of the attack stops at the edge and the rest of the site is not affected.' } ] },
        { s: 'Traffic is normal again. The logs show 120 successful logins from bot IPs.', o: [
          { t: 'Good, only 120 out of 40,000', w: 'Those are 120 customers whose accounts are open to an attacker right now.' },
          { t: 'End their sessions, force a reset, tell the users, and offer MFA', good: true, w: 'Right. Also check what those sessions did, and ask the security or legal team whether you must report it.' },
          { t: 'Delete the 120 accounts', w: 'They belong to real customers who did nothing except reuse a password.' } ] },
      ],
    },
    links: [['sec', 'rate-limiting-ddos'], ['pb', 'rate-limiting'], ['sec', 'password-hashing'], ['sec', 'secure-sessions'], ['pb', 'cdn']],
  },
];
