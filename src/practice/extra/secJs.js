export default {
  security: {
    'owasp-top-10': [
      ['A user changes /invoice/101 to /invoice/102 and sees someone else\'s invoice. Which category is this?', ['Injection', 'Broken access control', 'Cryptographic failure', 'Security misconfiguration'], 1, 'The server did not check that the invoice belongs to the caller (an IDOR).'],
      ['Why do vulnerable, outdated dependencies count as an OWASP Top 10 risk (software supply chain failures)?', ['Old code is slower', 'Known CVEs in dependencies are easy for attackers to exploit', 'Licences expire', 'Updates break TLS'], 1, 'Attackers scan for published vulnerabilities in common libraries.'],
    ],
    'sql-injection': [
      ['Which is the correct fix for string-built SQL?', ['Escape quotes by hand', 'Use parameterised queries / prepared statements', 'Hide the error messages', 'Use a longer password'], 1, 'Parameters are sent separately from the SQL text, so input cannot change the query structure.'],
      ['Can an ORM alone guarantee you are safe from SQL injection?', ['Yes always', 'No, raw query fragments built from input are still injectable', 'Only with MySQL', 'Only for SELECT'], 1, 'Concatenating input into raw ORM snippets re-introduces the risk.'],
    ],
    xss: [
      ['Where is the best place to defend against stored XSS?', ['Only in the database', 'Context-aware output encoding when rendering, plus CSP', 'In the user\'s browser extension', 'Only in the load balancer'], 1, 'Encode for the context (HTML, attribute, JS, URL) on output; CSP adds defence in depth.'],
      ['Why does the HttpOnly cookie flag help?', ['It stops XSS happening', 'Scripts cannot read the cookie, limiting session theft', 'It encrypts the cookie', 'It prevents CSRF'], 1, 'XSS can still act as the user, but cannot exfiltrate the session cookie value.'],
    ],
    csrf: [
      ['What does CSRF abuse?', ['A weak password', 'The browser automatically sending cookies on cross-site requests', 'A SQL flaw', 'Expired TLS'], 1, 'The attacker makes the victim\'s browser send an authenticated request.'],
      ['Which defence is most effective for cookie sessions?', ['SameSite cookies and anti-CSRF tokens', 'Longer URLs', 'Hiding the form', 'Disabling HTTPS'], 0, 'SameSite=Lax/Strict plus per-session tokens block forged requests.'],
    ],
    cors: [
      ['What does CORS actually control?', ['Who can call your server at all', 'Which origins\' scripts may read responses in a browser', 'Database access', 'TLS versions'], 1, 'It is a browser read-permission mechanism, not server-side authentication.'],
      ['Why is "Access-Control-Allow-Origin: * " with credentials a problem?', ['It is slow', 'Browsers forbid the combination, and reflecting any origin would expose authenticated data', 'It breaks DNS', 'It disables caching'], 1, 'With credentials you must name a specific trusted origin.'],
    ],
    ssrf: [
      ['An endpoint fetches a URL supplied by the user. What could an attacker request?', ['Only public sites', 'Internal services or the cloud metadata address like 169.254.169.254', 'Nothing', 'Only their own server'], 1, 'The server acts as a proxy into the private network.'],
      ['Best SSRF mitigation?', ['Blacklist a few words', 'Allow-list destinations, resolve and block private IP ranges, and disable redirects', 'Use POST', 'Increase timeouts'], 1, 'Deny by default and validate after DNS resolution.'],
    ],
    'https-tls': [
      ['What does TLS provide?', ['Only compression', 'Confidentiality, integrity and server authentication', 'Authorisation', 'Rate limiting'], 1, 'Encrypts traffic and proves the server holds the certificate.'],
      ['What does HSTS do?', ['Caches pages', 'Tells browsers to use HTTPS only for the site', 'Signs cookies', 'Blocks bots'], 1, 'It prevents downgrade to plain HTTP.'],
    ],
    'hashing-encryption': [
      ['Which is reversible with a key?', ['Hashing', 'Encryption', 'Both', 'Neither'], 1, 'Hashes are one-way; encryption is meant to be decrypted.'],
      ['Why use HMAC rather than hash(secret + message)?', ['It is shorter', 'It is a standardised construction safe against length-extension tricks', 'It encrypts', 'It is faster'], 1, 'HMAC is the proper keyed-hash for message authentication.'],
    ],
    'password-hashing': [
      ['Why prefer bcrypt/argon2 over SHA-256 for passwords?', ['They are shorter', 'They are deliberately slow and salted, resisting brute force', 'They are reversible', 'They are standard in browsers'], 1, 'Fast hashes let attackers test billions of guesses per second.'],
      ['What does a per-user salt prevent?', ['Brute force entirely', 'Rainbow tables and identical hashes for identical passwords', 'Phishing', 'Session theft'], 1, 'Each hash must be attacked separately.'],
    ],
    'secure-sessions': [
      ['After a successful login you should…', ['Keep the same session ID', 'Issue a new session ID to prevent fixation', 'Store the password in the cookie', 'Disable expiry'], 1, 'Regenerating the ID blocks session fixation.'],
      ['Which cookie flags are recommended for a session cookie?', ['HttpOnly, Secure, SameSite', 'Only Path', 'Domain=*', 'None'], 0, 'They limit script access, enforce HTTPS and reduce CSRF.'],
    ],
    'jwt-security': [
      ['What is the "alg: none" attack?', ['A fast cipher', 'Tricking a verifier into accepting an unsigned token', 'A DNS trick', 'A cache bug'], 1, 'Libraries must enforce an expected algorithm and reject none.'],
      ['Why not store sensitive data in a JWT payload?', ['It is too small', 'It is only base64 encoded, so anyone holding it can read it', 'It breaks signing', 'Browsers block it'], 1, 'Signed is not encrypted.'],
    ],
    'oauth-security': [
      ['What is PKCE for?', ['Encrypting tokens', 'Protecting the authorisation code flow for public clients from code interception', 'Refreshing tokens', 'Single sign-out'], 1, 'The code verifier proves the same client that started the flow finishes it.'],
      ['Why validate the redirect_uri exactly?', ['Speed', 'Open redirects let attackers steal authorisation codes or tokens', 'Style', 'Caching'], 1, 'Match registered URIs exactly.'],
    ],
    'secrets-management': [
      ['A secret was committed to git and then deleted in the next commit. What should you do?', ['Nothing', 'Rotate it, since it remains in history and may be cloned', 'Rename the file', 'Make the repo private only'], 1, 'Treat any committed secret as compromised.'],
      ['Which is the better pattern?', ['Hard-coded keys', 'Fetch short-lived secrets from a manager at runtime', 'Share via chat', 'Put in frontend bundle'], 1, 'Central storage, rotation and audit.'],
    ],
    'iam-least-privilege': [
      ['Least privilege means…', ['Everyone is admin', 'Grant only the permissions needed for the task', 'No permissions at all', 'Share one role'], 1, 'Limit the blast radius of any compromise.'],
      ['Why prefer roles with temporary credentials over long-lived access keys?', ['Faster', 'Leaked credentials expire soon and are easier to audit', 'Cheaper', 'Required by TLS'], 1, 'Short-lived credentials reduce exposure.'],
    ],
    'security-headers-csp': [
      ['What does Content-Security-Policy restrict?', ['Database queries', 'Which sources scripts, styles and frames may load from', 'Cookie size', 'DNS'], 1, 'A strict CSP greatly limits the impact of XSS.'],
      ['X-Frame-Options / frame-ancestors protects against…', ['SQL injection', 'Clickjacking via embedding in a frame', 'CSRF tokens', 'Timing attacks'], 1, 'It stops other sites framing your page.'],
    ],
    'rate-limiting-ddos': [
      ['Why is login rate limiting important?', ['It speeds up logins', 'It slows credential stuffing and brute force', 'It encrypts passwords', 'It sets cookies'], 1, 'Limit by account and IP, with lockout or CAPTCHA.'],
      ['Which absorbs volumetric DDoS best?', ['One bigger server', 'A CDN/scrubbing network with large distributed capacity', 'More logging', 'A shorter TTL'], 1, 'Attack traffic must be absorbed at the edge.'],
    ],
    'input-validation': [
      ['Best approach to validating input?', ['Block known bad patterns only', 'Allow-list expected format and length on the server', 'Validate only in JavaScript', 'Trust the client'], 1, 'Client checks are convenience; server checks are security.'],
      ['Validation and output encoding are…', ['The same thing', 'Complementary; you need both', 'Alternatives', 'Unnecessary with an ORM'], 1, 'Validation narrows input; encoding makes output safe.'],
    ],
    'dependency-scanning': [
      ['What does a lockfile help with for security?', ['Nothing', 'Reproducible, auditable versions you can scan and pin', 'Faster installs only', 'Encrypting packages'], 1, 'You know exactly what ships.'],
      ['What is a typosquatting attack?', ['DNS spoofing', 'A malicious package with a name similar to a popular one', 'A SQL trick', 'A phishing email'], 1, 'Verify package names and use scoped registries.'],
    ],
    'penetration-testing': [
      ['What must you have before a penetration test?', ['Nothing', 'Written authorisation and a defined scope', 'A public announcement', 'Root passwords'], 1, 'Unauthorised testing is illegal.'],
      ['What is the goal of a pen test report?', ['Naming and shaming', 'Prioritised, reproducible findings with fixes', 'A pass/fail only', 'Listing tools'], 1, 'Actionable findings reduce risk.'],
    ],
    'prompt-injection': [
      ['What is indirect prompt injection?', ['The user typing a prompt', 'Malicious instructions hidden in content the model reads (web page, email, document)', 'A SQL attack', 'Model theft'], 1, 'The model cannot reliably tell data from instructions.'],
      ['Strongest mitigation for an agent with tools?', ['A polite system prompt only', 'Least-privilege tools, confirmation for sensitive actions and treating retrieved content as untrusted', 'Longer prompts', 'Higher temperature'], 1, 'Assume injection can happen and limit what it can do.'],
    ],
  },
  jsprep: {
    'machine-sort': [
      ['What does [10, 9, 1].sort() return?', ['[1, 9, 10]', '[1, 10, 9]', '[10, 9, 1]', 'A TypeError'], 1, 'Without a comparator the values are compared as strings, and "10" comes before "9".'],
      ['How long does merging two sorted arrays with n and m elements take?', ['O(n × m)', 'O(n + m)', 'O(log(n + m))', 'O((n + m)²)'], 1, 'Two pointers touch each element once.'],
    ],
    'machine-matrix': [
      ['const g = Array(3).fill([]); g[0].push(1). What is g?', ['[[1], [], []]', '[[1], [1], [1]]', '[1, [], []]', 'A TypeError'], 1, 'fill puts the same array in all three places.'],
      ['How do you rotate a matrix by 90 degrees clockwise?', ['Reverse every row', 'Transpose it, then reverse every row', 'Transpose it twice', 'Sort every column'], 1, 'The transpose swaps rows and columns, the reversal gives the direction.'],
    ],
    'machine-bfs-dfs': [
      ['Which one finds a shortest path in an unweighted graph?', ['DFS', 'BFS', 'Both always', 'Neither'], 1, 'BFS visits in rings, so it first reaches a node by a shortest path.'],
      ['Which data structure turns the same loop from BFS into DFS?', ['A heap', 'A stack in place of the queue', 'A linked list', 'A sorted array'], 1, 'Last in, first out follows one path to its end.'],
    ],
    types: [
      ['What does typeof null return?', ['"null"', '"object"', '"undefined"', '"number"'], 1, 'A historical quirk; check with value === null.'],
      ['Which are primitive types?', ['Object, Array', 'string, number, boolean, null, undefined, symbol, bigint', 'Function only', 'Map, Set'], 1, 'Everything else is an object.'],
    ],
    scope: [
      ['What does let provide that var does not?', ['Function scope', 'Block scope and a temporal dead zone', 'Hoisting to undefined', 'Global scope'], 1, 'let/const are block scoped and cannot be used before declaration.'],
      ['Which statement about hoisting is true?', ['let is hoisted and initialised to undefined', 'var declarations are hoisted and initialised to undefined', 'const is function scoped', 'Functions are never hoisted'], 1, 'var is hoisted with undefined; let/const are hoisted but uninitialised.'],
    ],
    coercion: [
      ['What is [] + {} ?', ['"[object Object]"', '0', 'NaN', 'undefined'], 0, '[] becomes "" and {} becomes "[object Object]".'],
      ['Why prefer === over ==?', ['It is faster', 'It avoids implicit type coercion surprises', 'It compares references', 'It handles NaN'], 1, '"0" == false is true; === compares without conversion.'],
    ],
    closures: [
      ['What is a closure?', ['A function that returns nothing', 'A function bundled with the variables of its defining scope', 'A private class', 'An IIFE only'], 1, 'The function keeps access to outer variables after the outer function returns.'],
      ['for (var i=0;i<3;i++) setTimeout(()=>console.log(i)) prints…', ['0 1 2', '3 3 3', '2 2 2', 'undefined'], 1, 'One shared var i; use let for per-iteration binding.'],
    ],
    this: [
      ['In a regular function called plainly in strict mode, this is…', ['window', 'undefined', 'the function', 'null object'], 1, 'Strict mode no longer defaults this to the global object.'],
      ['How do arrow functions treat this?', ['Their own this per call', 'They capture this lexically from the enclosing scope', 'Always window', 'Always undefined'], 1, 'call/bind cannot change it.'],
    ],
    prototypes: [
      ['What happens when a property is not found on an object?', ['Error', 'The engine looks up the prototype chain', 'undefined immediately', 'It is created'], 1, 'Lookups walk __proto__ links until null.'],
      ['Which creates an object with a chosen prototype?', ['Object.create(proto)', 'Object.freeze(proto)', 'new Proto', 'Object.seal'], 0, 'Object.create sets the prototype directly.'],
    ],
    references: [
      ['const a = {x:1}; const b = a; b.x = 2; a.x is…', ['1', '2', 'undefined', 'Error'], 1, 'Both variables reference the same object.'],
      ['Does const make an object immutable?', ['Yes', 'No, only the binding is constant', 'Only arrays', 'Only in strict mode'], 1, 'Use Object.freeze for shallow immutability.'],
    ],
    objects: [
      ['What does Object.freeze do?', ['Deep immutability', 'Shallow: prevents adding, removing or changing own properties', 'Deletes the object', 'Copies it'], 1, 'Nested objects remain mutable.'],
      ['Which copies an object shallowly?', ['{...obj}', 'obj', 'obj.clone()', 'new obj'], 0, 'Spread copies one level.'],
    ],
    hof: [
      ['A higher-order function is one that…', ['Is very long', 'Takes or returns functions', 'Uses classes', 'Runs first'], 1, 'map, filter and reduce are examples.'],
      ['What does currying do?', ['Caches results', 'Turns f(a,b) into f(a)(b)', 'Binds this', 'Debounces'], 1, 'It transforms a multi-argument function into a chain of unary ones.'],
    ],
    'modern-syntax': [
      ['What does optional chaining a?.b do when a is null?', ['Throws', 'Returns undefined', 'Returns null', 'Returns 0'], 1, 'It short-circuits safely.'],
      ['?? differs from || because ??…', ['Is slower', 'Only falls back on null or undefined, not 0 or ""', 'Is boolean only', 'Throws'], 1, '0 ?? 5 is 0 but 0 || 5 is 5.'],
    ],
    'array-methods': [
      ['Which does not mutate the original array?', ['sort()', 'map()', 'splice()', 'reverse()'], 1, 'map returns a new array; the others mutate in place (toSorted is the safe form).'],
      ['reduce with no initial value on an empty array…', ['Returns undefined', 'Throws a TypeError', 'Returns 0', 'Returns []'], 1, 'Always give an initial value.'],
    ],
    modules: [
      ['How do ES modules differ from CommonJS?', ['No difference', 'Static, asynchronous and with live bindings versus dynamic synchronous require', 'ESM is only for browsers', 'CommonJS is newer'], 1, 'ESM enables tree shaking because imports are static.'],
      ['What is a circular import risk?', ['Faster load', 'A module may see uninitialised exports from the other', 'Compile error always', 'Memory leak'], 1, 'Restructure to break the cycle.'],
    ],
    collections: [
      ['When is Map better than a plain object?', ['Never', 'Arbitrary key types, insertion order and frequent additions/removals', 'JSON output', 'Prototype lookups'], 1, 'Objects only have string/symbol keys and inherit properties.'],
      ['WeakMap keys…', ['Can be strings', 'Must be objects and do not prevent garbage collection', 'Are iterable', 'Are numbers'], 1, 'Useful for private metadata without leaks.'],
    ],
    iterators: [
      ['What does for...of require on the right side?', ['An object', 'An iterable (has Symbol.iterator)', 'A Map only', 'A number'], 1, 'Plain objects are not iterable.'],
      ['A generator function returns…', ['An array', 'An iterator that can be paused with yield', 'A promise', 'A string'], 1, 'Execution suspends at each yield.'],
    ],
    proxy: [
      ['What can a Proxy intercept?', ['Only get', 'Operations like get, set, has and delete via traps', 'Network calls', 'DOM events'], 1, 'Used for validation, reactivity and logging.'],
      ['Reflect is commonly used in traps to…', ['Mirror the DOM', 'Perform the default behaviour', 'Copy objects', 'Throw errors'], 1, 'Reflect.get/set forwards to the original behaviour.'],
    ],
    'event-loop': [
      ['Which runs first after the call stack empties?', ['setTimeout callbacks', 'Microtasks (promise callbacks)', 'Rendering only', 'I/O only'], 1, 'The microtask queue drains before the next macrotask.'],
      ['setTimeout(fn,0) means…', ['Run immediately', 'Run after the current code and microtasks, at least one macrotask later', 'Never run', 'Run before promises'], 1, 'It is scheduled as a macrotask.'],
    ],
    promises: [
      ['What does .then() return?', ['The same promise', 'A new promise', 'undefined', 'A value'], 1, 'That enables chaining.'],
      ['An unhandled rejection happens when…', ['A promise resolves', 'A rejected promise has no catch handler', 'A timeout expires', 'then is used twice'], 1, 'Always handle rejections.'],
    ],
    'async-await': [
      ['await inside a normal (non-async) function…', ['Works', 'Is a syntax error (outside modules with top-level await)', 'Blocks the thread', 'Returns null'], 1, 'await is only valid in async functions or top-level module code.'],
      ['Why are sequential awaits slow for independent calls?', ['They are not', 'Each waits for the previous; use Promise.all to run in parallel', 'await is synchronous', 'They use more memory'], 1, 'Start both promises first, then await them together.'],
    ],
    combinators: [
      ['Which resolves with the first fulfilled promise?', ['Promise.all', 'Promise.any', 'Promise.race (always)', 'Promise.allSettled'], 1, 'any ignores rejections until all reject; race settles with the first settled.'],
      ['Promise.allSettled is useful when…', ['You want to stop on first error', 'You need every outcome, success or failure', 'You need the fastest', 'You need ordering'], 1, 'It never rejects.'],
    ],
    debounce: [
      ['Debounce vs throttle?', ['Same', 'Debounce waits for quiet; throttle limits to at most once per interval', 'Throttle waits for quiet', 'Debounce runs every call'], 1, 'Search-as-you-type uses debounce; scroll handlers use throttle.'],
      ['A debounce must clear the previous timer so that…', ['Memory is freed only', 'Only the last call in a burst runs', 'It runs twice', 'It throws'], 1, 'Each call resets the delay.'],
    ],
    abort: [
      ['How do you cancel a fetch?', ['fetch.stop()', 'Pass an AbortController signal and call abort()', 'Delete the URL', 'Close the tab'], 1, 'The promise rejects with AbortError.'],
      ['Why cancel stale requests in a search box?', ['Saves memory only', 'An older slower response could overwrite newer results', 'Browsers require it', 'To avoid CORS'], 1, 'Prevent race conditions.'],
    ],
    memory: [
      ['A common cause of leaks in single-page apps is…', ['Using const', 'Event listeners or timers never removed', 'Using let', 'Short functions'], 1, 'They keep references alive.'],
      ['How does JS garbage collection decide what to free?', ['Reference counting only', 'Reachability from roots', 'Age only', 'Manual free'], 1, 'Unreachable objects are collected.'],
    ],
    events: [
      ['What is event delegation?', ['Cancelling events', 'One listener on a parent handles events from many children via bubbling', 'Creating custom events', 'Using capture only'], 1, 'Efficient for dynamic lists.'],
      ['What does stopPropagation do?', ['Prevents the default action', 'Stops the event bubbling or capturing further', 'Removes the listener', 'Cancels the request'], 1, 'preventDefault is the one that stops default actions.'],
    ],
    'dom-perf': [
      ['What is layout thrashing?', ['Many CSS files', 'Interleaving DOM reads and writes forcing repeated reflows', 'Large images', 'Slow JS parsing'], 1, 'Batch reads then writes.'],
      ['Which is cheaper to animate?', ['width/height', 'transform and opacity', 'top/left', 'margin'], 1, 'They can be handled by the compositor without layout.'],
    ],
    storage: [
      ['Which storage is sent automatically with every HTTP request?', ['localStorage', 'Cookies', 'sessionStorage', 'IndexedDB'], 1, 'Cookies go with matching requests.'],
      ['Which is best for large structured offline data?', ['Cookies', 'IndexedDB', 'localStorage', 'URL hash'], 1, 'IndexedDB is asynchronous and holds much more.'],
    ],
    cors: [
      ['A browser sends a preflight OPTIONS request when…', ['Always', 'A cross-origin request uses non-simple methods or headers', 'Only for images', 'Never'], 1, 'The server must approve in its response headers.'],
      ['Can CORS stop a curl request?', ['Yes', 'No, it is enforced by browsers only', 'Only for POST', 'Only for HTTPS'], 1, 'It is not server-side access control.'],
    ],
    observers: [
      ['IntersectionObserver is ideal for…', ['Resize events only', 'Lazy loading and infinite scroll without scroll handlers', 'Cookies', 'Fetching data'], 1, 'It reports visibility efficiently.'],
      ['MutationObserver watches…', ['Network', 'Changes to the DOM tree', 'Memory', 'CSS media'], 1, 'Replaces deprecated mutation events.'],
    ],
    'node-runtime': [
      ['Why can a CPU-heavy task freeze a Node server?', ['Node is slow', 'JavaScript runs on one main thread, so it blocks the event loop', 'No threads exist at all', 'GC pauses only'], 1, 'Offload to worker threads or another service.'],
      ['What does libuv provide?', ['The V8 engine', 'The event loop and async I/O thread pool', 'npm', 'TypeScript'], 1, 'File and DNS operations use its pool.'],
    ],
    streams: [
      ['Why use streams for large files?', ['Simpler code', 'Process data in chunks without loading everything into memory', 'Faster CPU', 'Encryption'], 1, 'Constant memory regardless of size.'],
      ['What is backpressure in streams?', ['An error', 'The writable signaling the readable to pause when overwhelmed', 'A buffer overflow', 'A timer'], 1, 'pipe handles it automatically.'],
    ],
    'machine-bind': [
      ['A polyfilled bind returns…', ['The result', 'A new function with this and leading args fixed', 'undefined', 'A promise'], 1, 'It wraps the original via apply.'],
      ['A bound function called with new…', ['Uses bound this always', 'Ignores the bound this and uses the new instance', 'Throws', 'Returns null'], 1, 'Constructor calls override the bound this.'],
    ],
    'machine-array': [
      ['A correct map polyfill must…', ['Mutate the array', 'Call the callback with (item, index, array) and return a new array', 'Skip sparse holes always', 'Return a promise'], 1, 'Match the native signature and non-mutation.'],
      ['Flatten of nested arrays with unknown depth is naturally…', ['A loop only', 'Recursive or stack-based', 'Impossible', 'Sorting'], 1, 'Check Array.isArray and recurse.'],
    ],
    'machine-promise': [
      ['A custom Promise must ensure then callbacks run…', ['Synchronously', 'Asynchronously, after the current stack (as microtasks)', 'Never twice', 'In parallel'], 1, 'Use queueMicrotask or similar.'],
      ['Once settled, a promise…', ['Can change state', 'Cannot change state or value', 'Resets on then', 'Rejects on timeout'], 1, 'Settle exactly once.'],
    ],
    'machine-debounce': [
      ['Which edge-case matters for a production debounce?', ['Naming', 'Preserving this and arguments, plus cancel/flush', 'Using classes', 'Using Promise'], 1, 'Real libraries support leading/trailing and cancel.'],
      ['Leading-edge debounce runs…', ['After the quiet period', 'Immediately on the first call, then ignores until quiet', 'Never', 'Every call'], 1, 'Useful for button clicks.'],
    ],
    'machine-memo': [
      ['What breaks a naive memoize that uses the first argument as the key?', ['Nothing', 'Calls with different later arguments collide', 'Strings', 'Numbers'], 1, 'Build a key from all arguments or accept a resolver.'],
      ['Memoizing impure functions is…', ['Great', 'Dangerous: results depend on more than inputs', 'Required', 'Faster always'], 1, 'Only pure functions are safe to cache.'],
    ],
    'machine-clone': [
      ['What does JSON.parse(JSON.stringify(x)) lose?', ['Strings', 'Functions, undefined, Dates as objects, Maps, Sets and cycles', 'Numbers', 'Arrays'], 1, 'Use structuredClone for most data.'],
      ['How do you deep clone circular references?', ['Recursion only', 'Track visited objects in a WeakMap', 'Impossible', 'JSON'], 1, 'Return the existing clone when seen again.'],
    ],
    'machine-emitter': [
      ['An emitter\'s off() should remove…', ['All listeners', 'The specific handler for that event', 'The emitter', 'Only the first'], 1, 'Store handlers per event name.'],
      ['Why implement once()?', ['Speed', 'Auto-remove the listener after the first call', 'Memory', 'Ordering'], 1, 'Wrap the handler and remove it when fired.'],
    ],
    'machine-pool': [
      ['A promise pool with limit N ensures…', ['All run at once', 'At most N tasks run concurrently, starting more as others finish', 'Tasks run in order', 'Tasks never fail'], 1, 'Keep a counter of active tasks.'],
      ['How should the pool report results?', ['In completion order only', 'Preserve input order in the results array', 'Randomly', 'Not at all'], 1, 'Store by index.'],
    ],
    'machine-lru': [
      ['Which structure gives O(1) get and put for an LRU cache?', ['Array', 'Hash map plus doubly linked list (or an ordered Map)', 'Heap', 'Stack'], 1, 'The list orders recency; the map locates nodes.'],
      ['On get of an existing key you must…', ['Do nothing', 'Mark it most recently used', 'Delete it', 'Resize the cache'], 1, 'Move it to the front.'],
    ],
    'machine-utils': [
      ['Throttle with trailing edge guarantees…', ['No last call', 'The latest call after the interval is eventually executed', 'Only first call', 'Random calls'], 1, 'Otherwise the final input can be lost.'],
      ['A good retry utility should…', ['Retry forever', 'Use backoff and a maximum attempts limit', 'Retry instantly', 'Ignore errors'], 1, 'Avoid hammering a failing dependency.'],
    ],
  },
};
