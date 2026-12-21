# Session 13: Security topics 1-10

Status: drafted. WebFetch is not available in this session, so every source was opened with curl through the session proxy and converted to text. A script checked every quoted passage against the text of the page it cites. Where a claim could not be tied to an opened page, it is tagged NEEDS SOURCE.

Real-world examples: verified for topics 1 (Dropbox, 2015 post), 3 (GitHub's CSP journey) and 10 (Grafana 10, July 2023 post). Topics 2, 4, 5, 6, 7, 8 and 9 say "No public example verified yet." No example was invented.

Sources that could not be reached: github.com/cure53/DOMPurify returned HTTP 403, so DOMPurify is cited only through the OWASP and MDN pages that name it. All other URLs in this file returned HTTP 200.

Gaps are listed in Source gaps at the end.

---

## 1. XSS

**Plain explanation.** Cross-site scripting happens when an attacker gets their own script to run inside your site. MDN defines it this way: "A cross-site scripting (XSS) attack is one in which an attacker is able to get a target site to execute malicious code as though it was part of the website." MDN says the injected code "can then do anything that the site's own code can do", so it can read the page and act as the user. The usual cause is untrusted input placed into the page without escaping. OWASP notes that "Automatic encoding and escaping functions are built into most frameworks." The fix is to escape output by default, and to sanitize HTML only where rich text is needed.

**Say it to the interviewer.** "XSS means an attacker's script runs on my origin, so it can read the page and act as the user. My first defense is output encoding. Most frameworks escape by default, so I keep that on and never pass untrusted strings to innerHTML or dangerouslySetInnerHTML without sanitizing them first. I add a Content Security Policy as a backup, so that if injected code gets into the page, the browser still refuses to run it."

**Real-world example.** Dropbox, in its 2015 engineering post on Content Security Policy. The post says: "Pyxl converts HTML tags into Python objects and automatically escapes untrusted data during serialization." Pyxl is Dropbox's server-side HTML library, so the escaping happens at output time on the server. The same post says Dropbox uses "DOMPurify for client-side HTML sanitization." The post is old, so check it against current practice.

**Trade-offs.**
- Gain: escaping by default blocks most injection with no extra code. MDN: "One of the most important parts of preventing XSS attacks is to use a well-regarded templating engine which performs robust output encoding."
- Cost: every escape hatch is a place where bugs appear. MDN: "Templating engines typically allow developers to disable output encoding. This is necessary when developers want to insert untrusted content as HTML, not text."
- Cost: sanitizing is hard to get right. MDN: "Since sanitization, like output encoding, is difficult to get right, it's advisable to use a reputable third-party library for it."
- Cost: the dangerous surface is wider than one API. MDN: "If you're implementing client-side rendering in the browser, there are a number of Web APIs that are unsafe if called with unsanitized untrusted content."
- Cost: React's own warning applies. React's docs say of dangerouslySetInnerHTML: "This should be used with extreme caution!"

**Likely follow-ups.**
1. *What is the difference between output encoding and sanitization?* MDN explains: "Output encoding is the process by which characters in the input string that potentially make it dangerous are escaped, so they are treated as text instead of being treated as part of a language like HTML." It adds: "Sanitization is the process of removing unsafe features from a string of HTML". Source: [MDN, Cross-site scripting (XSS)](https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/XSS).
2. *Does a Content Security Policy stop XSS?* MDN's CSP guide says: "This is mainly used as a defense against cross-site scripting (XSS) attacks". The XSS page adds that CSP is "a backup defense". Source: [MDN, Content Security Policy (CSP)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP).
3. *Which DOM APIs are dangerous?* MDN lists "Element.innerHTML (which is also used internally by React's dangerouslySetInnerHTML)" among the unsafe APIs. Source: [MDN, Cross-site scripting (XSS)](https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/XSS).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/XSS (opened; title "Cross-site scripting (XSS) - Security | MDN")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP (opened; title "Content Security Policy (CSP) - HTTP | MDN")
- https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html (opened; title "Cross Site Scripting Prevention - OWASP Cheat Sheet Series")
- https://react.dev/reference/react-dom/components/common (opened; the dangerouslySetInnerHTML entry)
- https://dropbox.tech/security/unsafe-inline-and-nonce-deployment (opened; title "[CSP] Unsafe-inline and nonce deployment - Dropbox", dated Sep 22, 2015)

---

## 2. CSRF

**Plain explanation.** Cross-site request forgery is when another site makes your user's browser send an authenticated request to your site. MDN: "In a cross-site request forgery (CSRF) attack, an attacker tricks the user or the browser into making an HTTP request to the target site from a malicious site." The browser attaches the cookies automatically, so the server sees a valid session. Defenses are a CSRF token on state-changing requests, a check of the Fetch metadata, custom request headers, and the SameSite cookie attribute. A GET request should never change data, because "if the website uses a GET request to carry out the action, then the attacker can avoid having to use a form at all".

**Say it to the interviewer.** "CSRF is when another site makes my user's browser send an authenticated request to my API. The browser attaches cookies on its own, so the server has to check intent. I set SameSite on session cookies as a first layer. Every state-changing request carries a CSRF token or a custom header. I never change data on a GET request."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: SameSite stops many cross-site requests with no code change. MDN's Set-Cookie page says of Strict: "Send the cookie only for requests originating from the same site that set the cookie."
- Cost: strict settings can break legitimate cross-site flows. For Lax, MDN says: "This would exclude, for example, requests made using the fetch() API, or requests for subresources from <img> or <script> elements, or navigations inside <iframe> elements."
- Gain: JavaScript APIs with custom headers are blocked cross-origin by default. MDN: "these requests are by default not allowed cross-origin, so a CSRF attack would not succeed."
- Cost: every state-changing endpoint needs the protection. MDN: "To take advantage of this protection you must understand all the places in your website where you are using state-changing HTTP requests, and ensure you're using the defense provided by your chosen framework."
- SameSite is a layer, not a full defense. MDN says it can be used "to provide defense in depth alongside either of the previous methods."

**Likely follow-ups.**
1. *What is a CSRF token and where does it go?* MDN: "In this defense, when the server serves a page, it embeds an unpredictable value in the page, called the CSRF token." Source: [MDN, Cross-site request forgery (CSRF)](https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/CSRF).
2. *Why can a fetch() call with a custom header not be forged cross-site?* MDN says those requests "are by default not allowed cross-origin, so a CSRF attack would not succeed." Source: [MDN, Cross-site request forgery (CSRF)](https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/CSRF).
3. *Should the token go in a header or a form field?* OWASP: "Since requests with custom headers are automatically subject to the same-origin policy, it is more secure to insert the CSRF token in a custom HTTP request header via JavaScript than adding a CSRF token in the hidden field form parameter." Source: [OWASP, CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/CSRF (opened; title "Cross-site request forgery (CSRF) - Security | MDN")
- https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html (opened; title "Cross-Site Request Forgery Prevention - OWASP Cheat Sheet Series")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie (opened; title "Set-Cookie header - HTTP | MDN"; SameSite section)

---

## 3. Content Security Policy

**Plain explanation.** CSP is a response header that tells the browser which scripts, styles and connections the page may use. MDN: "The primary use case for CSP is to control which resources, in particular JavaScript resources, a document is allowed to load." The safest form for scripts uses a nonce or a hash, not a list of hosts. MDN: "A nonce is the recommended approach for restricting the loading of <script> and <style> resources." A nonce is a random value per response. MDN: "In practice this means that the nonce must be different for every HTTP response, and must not be predictable."

**Say it to the interviewer.** "CSP is a response header that tells the browser which scripts and connections are allowed. I start in report-only mode, read the violation reports, and then enforce. I prefer nonces or hashes to host allowlists, I set object-src to 'none', and the nonce is new for every response. CSP is my safety net under output escaping, not a replacement for it."

**Real-world example.** GitHub's engineering post "GitHub's CSP journey". The post says: "In this post we will focus on our ever evolving use of Content Security Policy (CSP), as it is our single most effective mitigation." It also says: "GitHub was an early adopter of CSP, having shipped our initial implementation approximately three years ago." The post gives no date in the text we opened.

**Trade-offs.**
- Gain: CSP limits what injected code can do. MDN on XSS: "This is a backup defense: if the first defense fails and executable input makes it into a page, then a properly configured CSP should prevent the browser from executing it."
- Gain: strict policies do not depend on host lists. web.dev: "Strict CSPs based on cryptographic nonces or hashes avoid these pitfalls." The same page says 'strict-dynamic' is set "to reduce the effort of deploying a nonce- or hash-based CSP".
- Cost: nonces force server-side rendering. MDN: "This in turn means that the server cannot serve static HTML, because it must insert a new nonce each time."
- Cost: shared caches can reuse a nonce. MDN: "You should also prevent shared HTTP caches (such as CDNs or reverse proxies) from storing and reusing responses that contain a nonce."
- Cost: rollout takes time. Dropbox: "At Dropbox, we were in report-only mode with the nonce for nearly a month."

**Likely follow-ups.**
1. *What makes a nonce safe?* MDN: "In practice this means that the nonce must be different for every HTTP response, and must not be predictable." Source: [MDN, Content Security Policy (CSP)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP).
2. *What is a strict CSP?* web.dev: "Strict CSPs based on cryptographic nonces or hashes avoid these pitfalls." Source: [web.dev, Mitigate cross-site scripting (XSS) with a strict Content Security Policy (CSP)](https://web.dev/articles/strict-csp).
3. *How do I roll out a CSP without breaking the site?* MDN: "To ease deployment, CSP can be deployed in report-only mode." Source: [MDN, Content Security Policy (CSP)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP (opened; title "Content Security Policy (CSP) - HTTP | MDN")
- https://web.dev/articles/strict-csp (opened; title "Mitigate cross-site scripting (XSS) with a strict Content Security Policy (CSP) | Articles | web.dev")
- https://github.blog/engineering/platform-security/githubs-csp-journey/ (opened; title "GitHub's CSP journey - The GitHub Blog")
- https://dropbox.tech/security/unsafe-inline-and-nonce-deployment (opened; Dropbox, dated Sep 22, 2015)

---

## 4. CORS

**Plain explanation.** Browsers stop scripts from reading responses from other origins unless the server allows it. MDN: "For security reasons, browsers restrict cross-origin HTTP requests initiated from scripts." CORS is a set of response headers that tell the browser which origins may read the response. For some requests the browser first asks the server with a preflight. MDN: "Unlike simple requests, for preflighted requests the browser first sends an HTTP request using the OPTIONS method to the resource on the other origin, in order to determine if the actual request is safe to send."

**Say it to the interviewer.** "CORS is enforced by the browser. My API names the origins that may read its responses. I never use a wildcard when credentials are sent, because the browser rejects that combination. Requests that change data trigger a preflight, and I cache the preflight result with Access-Control-Max-Age. CORS is not my authorization layer, so the server checks permissions on every request."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: the preflight result can be cached. MDN: "The HTTP Access-Control-Max-Age response header indicates how long the results of a preflight request (that is, the information contained in the Access-Control-Allow-Methods and Access-Control-Allow-Headers headers) can be cached."
- Cost: the wildcard cannot be used with credentials. MDN: "Attempting to use the wildcard with credentials results in an error."
- Cost: when the server echoes a specific origin, caches must vary on it. MDN: "the response should also include a Vary response header with the value Origin".
- Cost: the script cannot see why a request failed. MDN: "CORS failures result in errors but for security reasons, specifics about the error are not available to JavaScript."
- CORS does not replace server-side authorization. NEEDS SOURCE: the tip says so, but the pages we opened do not state it in these words.
- Never reflect an Origin with credentials. NEEDS SOURCE: the tip gives this rule, and no opened page states it.

**Likely follow-ups.**
1. *What is a preflight?* MDN: "Unlike simple requests, for preflighted requests the browser first sends an HTTP request using the OPTIONS method to the resource on the other origin, in order to determine if the actual request is safe to send." Source: [MDN, Cross-Origin Resource Sharing (CORS)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS).
2. *Can I send credentials with a wildcard origin?* MDN: "Attempting to use the wildcard with credentials results in an error." Source: [MDN, Access-Control-Allow-Origin header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Access-Control-Allow-Origin).
3. *How long can a preflight result be cached?* MDN: "The HTTP Access-Control-Max-Age response header indicates how long the results of a preflight request (that is, the information contained in the Access-Control-Allow-Methods and Access-Control-Allow-Headers headers) can be cached." Source: [MDN, Access-Control-Max-Age header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Access-Control-Max-Age).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS (opened; title "Cross-Origin Resource Sharing (CORS) - HTTP | MDN")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Access-Control-Allow-Origin (opened; title "Access-Control-Allow-Origin header - HTTP | MDN")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Access-Control-Max-Age (opened; title "Access-Control-Max-Age header - HTTP | MDN")

---

## 5. Clickjacking

**Plain explanation.** In a clickjacking attack, a hidden frame makes the user click something they did not intend. MDN: "In a clickjacking attack, an attacker tricks the user into interacting with a target site in a way that they didn't intend." The attacker embeds your page in an iframe and "hides the <iframe>, for example by setting its opacity to zero", then puts a decoy button over your real one. The main defense is to control who may frame your page.

**Say it to the interviewer.** "Clickjacking means an attacker frames my page, hides it, and tricks a user into clicking my buttons. I send Content-Security-Policy frame-ancestors 'self' to say who may embed the page, and I keep X-Frame-Options as a fallback for older browsers. Sensitive actions also need a fresh check from the user."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: frame-ancestors is precise. MDN: "With this directive, you can control exactly which other documents are allowed to embed yours."
- Cost: X-Frame-Options is coarse. MDN: "This header is less fine-grained: it just enables you to disable embedding entirely, or allow it only for same-origin documents."
- Partial help from cookies. MDN: "As an additional partial mitigation, sites should set the SameSite cookie attribute for session cookies to Lax or Strict."
- Re-authentication for sensitive actions stops a decoy click from completing. NEEDS SOURCE: the tip gives this advice, but no opened page states it.

**Likely follow-ups.**
1. *Should I use frame-ancestors or X-Frame-Options?* MDN: "The frame-ancestors directive is a replacement for X-Frame-Options." Source: [MDN, Clickjacking](https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/Clickjacking).
2. *What does frame-ancestors 'none' do?* MDN: "Setting this directive to 'none' is similar to X-Frame-Options: deny (which is also supported in older browsers)." Source: [MDN, Content-Security-Policy: frame-ancestors directive](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors).
3. *Do cookies help against clickjacking?* MDN: "As an additional partial mitigation, sites should set the SameSite cookie attribute for session cookies to Lax or Strict." Source: [MDN, Clickjacking](https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/Clickjacking).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/Clickjacking (opened; title "Clickjacking - Security | MDN")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors (opened; title "Content-Security-Policy: frame-ancestors directive - HTTP | MDN")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Frame-Options (opened; title "X-Frame-Options header - HTTP | MDN")

---

## 6. Secure Cookies

**Plain explanation.** Cookie attributes limit who can read a cookie and where it is sent. MDN's cookie guide: "A cookie with the HttpOnly attribute can't be accessed by JavaScript, for example using Document.cookie; it can only be accessed when it reaches the server." The Secure attribute says: "A cookie with the Secure attribute is only sent to the server with an encrypted request over the HTTPS protocol." The __Host- prefix adds rules: MDN says "__Host-: Cookies with names starting with __Host- must be set with the Secure attribute by a secure page (HTTPS)." MDN's cookie guide says: "Cookies that persist user sessions for example should have the HttpOnly attribute set."

**Say it to the interviewer.** "A session cookie gets HttpOnly, so script cannot read it, which limits what an XSS bug can take. It gets Secure, so it never travels over plain HTTP. It gets SameSite=Lax at minimum. Where I can, I use the __Host- prefix, so the cookie is bound to one host. I keep sessions short and rotate them."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: HttpOnly keeps the value away from script. MDN's cookie guide quote above.
- Cost: HttpOnly does not stop script from making requests as the user. MDN: "Note that a cookie that has been created with HttpOnly will still be sent with JavaScript-initiated requests, for example, when calling XMLHttpRequest.send() or fetch()."
- Cost: a broad Domain attribute widens exposure. MDN: "Setting the domain makes the cookie available to that domain and all its subdomains."
- Cost: a strict SameSite value stops cookies on cross-site navigations as well. MDN: "Send the cookie only for requests originating from the same site that set the cookie."
- Short session life and rotation. NEEDS SOURCE: the tip gives this advice, and the pages we opened do not state it.

**Likely follow-ups.**
1. *Does HttpOnly stop a script from using the session?* MDN: "Note that a cookie that has been created with HttpOnly will still be sent with JavaScript-initiated requests, for example, when calling XMLHttpRequest.send() or fetch()." Source: [MDN, Set-Cookie header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie).
2. *What does the __Host- prefix require?* MDN: "__Host-: Cookies with names starting with __Host- must be set with the Secure attribute by a secure page (HTTPS)." Source: [MDN, Set-Cookie header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie).
3. *Why should Domain be left out?* MDN: "Setting the domain makes the cookie available to that domain and all its subdomains." Source: [MDN, Set-Cookie header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie (opened; title "Set-Cookie header - HTTP | MDN")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies (opened; title "Using HTTP cookies - HTTP | MDN")

---

## 7. Token Storage

**Plain explanation.** An access token that a script can read can be stolen by any injected script. The IETF draft for browser-based OAuth describes the safer pattern. A backend for the frontend (BFF) keeps the tokens: "The BFF manages OAuth access and refresh tokens in the context of a cookie-based session, avoiding the direct exposure of any tokens to the browser-based application." The draft also compares storage: "Universally accessible storage areas, such as Local Storage [WebStorage], are easier to access from malicious JavaScript than more isolated storage areas, such as a Web Worker [WebWorker]."

**Say it to the interviewer.** "I keep tokens where page script cannot read them. My preferred design is a BFF that holds the tokens on the server and gives the browser an HttpOnly session cookie. If I must keep tokens in JavaScript, they are short-lived, and I accept that malicious code running in the page can still use them while it runs."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: with a BFF, the application survives most of the attacks the draft lists. The draft: "If an attacker is able to execute malicious code within the browser-based application, the application architecture is able to withstand most of the attack scenarios discussed before."
- Cost: localStorage is the easiest place for script to read. The draft says Local Storage is "easier to access from malicious JavaScript" than a Web Worker.
- Cost: no frontend mechanism stops a running attacker. The draft: "There are no practical security mechanisms for frontend applications that counter this attack scenario."
- Cost: a BFF is one more server to run. NEEDS SOURCE: the tip names this cost, and the draft does not discuss operating cost.
- Keeping tokens only in memory, with silent refresh. NEEDS SOURCE: the tip gives this option, and the pages we opened do not describe it.

**Likely follow-ups.**
1. *Why is a BFF safer than a token in the browser?* The draft: "The BFF manages OAuth access and refresh tokens in the context of a cookie-based session, avoiding the direct exposure of any tokens to the browser-based application." Source: [IETF draft, OAuth 2.0 for Browser-Based Applications](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-browser-based-apps).
2. *What is the difference between localStorage and sessionStorage?* The draft: "sessionStorage is similar to localStorage, except that the lifetime of sessionStorage is linked to the lifetime of a browser tab." Source: [IETF draft, OAuth 2.0 for Browser-Based Applications](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-browser-based-apps).
3. *How long should the BFF session last?* The draft says: "it makes sense to configure the lifetime of the cookie-based session managed by the BFF to be equal to the maximum lifetime of the refresh token". Source: [IETF draft, OAuth 2.0 for Browser-Based Applications](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-browser-based-apps).

**Sources**
- https://datatracker.ietf.org/doc/html/draft-ietf-oauth-browser-based-apps (opened; title "draft-ietf-oauth-browser-based-apps-27"; Sections 6.1 and 8)

---

## 8. OAuth with PKCE

**Plain explanation.** The Authorization Code flow with PKCE protects a public client, such as a single-page app, against a stolen authorization code. RFC 7636 starts from the problem: "OAuth 2.0 public clients utilizing the Authorization Code Grant are susceptible to the authorization code interception attack." PKCE adds a secret verifier to the request and a challenge derived from it. The S256 method is the standard. RFC 7636: "If the client is capable of using "S256", it MUST use "S256", as "S256" is Mandatory To Implement (MTI) on the server." The implicit flow is not allowed for browser clients. The OAuth browser draft says: "Browser-based clients MUST use the Authorization Code grant type and MUST NOT use the Implicit grant type to obtain access tokens."

**Say it to the interviewer.** "A single-page app uses Authorization Code with PKCE and the S256 method. The code is useless without the verifier, so an intercepted code cannot be redeemed. I do not use the implicit flow. I also check the state value on the callback, and I register exact redirect URIs."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: a stolen code cannot be used. RFC 7636 describes the attack that PKCE blocks, quoted above.
- Cost: S256 needs server support for the best protection. RFC 7636: "Clients are permitted to use "plain" only if they cannot support "S256" for some technical reason and know via out-of-band configuration that the server supports "plain"."
- Cost: rotation and short lifetimes do not stop an attacker who runs code in the app. The draft: "Short access token lifetimes and refresh token rotation are ineffective, since the attacker has a fresh, independent set of tokens."
- Validating state and using exact redirect URIs. NEEDS SOURCE: the tip gives this advice, and the pages we opened do not discuss the state parameter or redirect URI matching.

**Likely follow-ups.**
1. *Why is S256 better than plain?* RFC 7636: "The plain transformation is for compatibility with existing deployments and for constrained environments that can't use the S256". Source: [RFC 7636, Proof Key for Code Exchange](https://www.rfc-editor.org/rfc/rfc7636).
2. *Why is the implicit flow banned?* The draft: "The security properties of the Implicit grant type make it no longer a recommended best practice." Source: [IETF draft, OAuth 2.0 for Browser-Based Applications](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-browser-based-apps).
3. *Does rotating refresh tokens stop token theft?* The draft: "Short access token lifetimes and refresh token rotation are ineffective, since the attacker has a fresh, independent set of tokens." Source: [IETF draft, OAuth 2.0 for Browser-Based Applications](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-browser-based-apps).

**Sources**
- https://www.rfc-editor.org/rfc/rfc7636 (opened; title "RFC 7636: Proof Key for Code Exchange by OAuth Public Clients")
- https://datatracker.ietf.org/doc/html/draft-ietf-oauth-browser-based-apps (opened; title "draft-ietf-oauth-browser-based-apps-27")

---

## 9. JWT Handling

**Plain explanation.** A JSON Web Token carries claims that a server issued. RFC 7519: "JSON Web Token (JWT) is a compact, URL-safe means of representing claims to be transferred between two parties." The claims can be "digitally signed or integrity protected with a Message Authentication Code (MAC) and/or encrypted." A signature protects integrity. It does not hide the claims. The server must check the token itself. RFC 8725 says the application "MUST validate the audience value" and reject a token whose audience does not match.

**Say it to the interviewer.** "A JWT is a signed statement from the issuer. The server verifies the signature, the expiry, the audience and the issuer, and it never decides authorization from claims the client sends. I keep the token short-lived, and I do not put secrets inside it, because signing does not hide the claims."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: the server can check a token without a lookup. NEEDS SOURCE: this is a general property of signed tokens, and the RFC pages we opened do not state it as a benefit.
- Cost: signing does not encrypt the claims. The RFC says the claims may be "digitally signed or integrity protected with a Message Authentication Code (MAC) and/or encrypted", so encryption is a separate choice.
- Cost: the library must pin the algorithms. RFC 8725: "Libraries MUST enable the caller to specify a supported set of algorithms and MUST NOT use any other algorithms when performing cryptographic operations."
- Cost: revoking a token before it expires is hard. NEEDS SOURCE: the tip names a revocation story, and no opened page covers it.
- Short token lifetime limits what a stolen token can do. NEEDS SOURCE: the tip gives this advice, and the RFC 8725 text we opened does not discuss lifetimes.
- The client can read the claims. NEEDS SOURCE: the tip says so, and the RFC text we opened does not state it for the client.

**Likely follow-ups.**
1. *Why must the server check the audience?* RFC 8725: "the relying party or application MUST validate the audience value, and if the audience value is not present or not associated with the recipient, it MUST reject the JWT." Source: [RFC 8725, JSON Web Token Best Current Practices](https://www.rfc-editor.org/rfc/rfc8725).
2. *Why check the issuer?* RFC 8725: "MUST validate that the cryptographic keys used for the cryptographic operations in the JWT belong to the issuer." Source: [RFC 8725, JSON Web Token Best Current Practices](https://www.rfc-editor.org/rfc/rfc8725).
3. *Should the server follow header values such as jku?* RFC 8725: "blindly following a "jku" (JWK set URL) or "x5u" (X.509 URL) header, which may contain an arbitrary URL, could result in server-side request forgery (SSRF) attacks." Source: [RFC 8725, JSON Web Token Best Current Practices](https://www.rfc-editor.org/rfc/rfc8725).

**Sources**
- https://www.rfc-editor.org/rfc/rfc7519 (opened; title "RFC 7519: JSON Web Token (JWT)")
- https://www.rfc-editor.org/rfc/rfc8725 (opened; title "RFC 8725: JSON Web Token Best Current Practices")

---

## 10. Input Sanitization

**Plain explanation.** Input sanitization has two parts. Validation checks that input is in the shape the application accepts. OWASP: "Define what the application accepts and reject values outside those rules. Do not try to recognize every malicious string." Sanitization removes dangerous content from HTML that must stay HTML. OWASP: "HTML Sanitization will strip dangerous HTML from a variable and return a safe string of HTML." OWASP "recommends DOMPurify for HTML Sanitization". Trusted Types enforce that unsanitized strings do not reach dangerous browser APIs. MDN: "The Trusted Types API gives web developers a way to ensure that input has been passed through a user-specified transformation function before being passed to an API that might execute that input."

**Say it to the interviewer.** "I validate input on the server against an allowlist, because client-side checks can be bypassed. When the user needs real HTML, I sanitize it with DOMPurify. I can enforce that with Trusted Types, so an unsanitized string cannot reach innerHTML. Grafana adopted Trusted Types with DOMPurify in Grafana 10."

**Real-world example.** Grafana, in its July 2023 post "Trusted Types: How we mitigate XSS threats in Grafana 10". The post says: "we've implemented Trusted Types as an experimental feature for self-hosted instances of Grafana 10." It adds: "Conveniently, DOMPurify, which is the default HTML sanitizer used in Grafana, has support for Trusted Types through the RETURN_TRUSTED_TYPE config option."

**Trade-offs.**
- Gain: allowlists reject what the application does not expect. OWASP's rule above.
- Cost: sanitizing can remove the formatting users wanted. OWASP: "Output encoding in this case will prevent XSS, but it will break the intended functionality of the application."
- Cost: a default policy that is too strict breaks features. Grafana: "the risk with using a default policy that's too harsh is that your application may unexpectedly break."
- Cost: Trusted Types does not sanitize on its own. Grafana: "It is important to mention that Trusted Types don't do any explicit sanitizing, nor do they provide any recommendations on how to do so."
- Cost: sanitizer libraries need patches. OWASP: "You must regularly patch DOMPurify or other HTML Sanitization libraries that you use."

**Likely follow-ups.**
1. *Why must validation happen on the server?* OWASP: "Client-side validation is bypassable; use it for immediate feedback." Source: [OWASP, Input Validation Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html).
2. *Allowlist or denylist?* OWASP: "Define what the application accepts and reject values outside those rules. Do not try to recognize every malicious string." Source: [OWASP, Input Validation Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html).
3. *What does the Trusted Types API do?* MDN: "The Trusted Types API gives web developers a way to ensure that input has been passed through a user-specified transformation function before being passed to an API that might execute that input." Source: [MDN, Trusted Types API](https://developer.mozilla.org/en-US/docs/Web/API/Trusted_Types_API).

**Sources**
- https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html (opened; title "Input Validation - OWASP Cheat Sheet Series")
- https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html (opened; title "Cross Site Scripting Prevention - OWASP Cheat Sheet Series")
- https://developer.mozilla.org/en-US/docs/Web/API/Trusted_Types_API (opened; title "Trusted Types API - Web APIs | MDN")
- https://grafana.com/blog/trusted-types-how-we-mitigate-xss-threats-in-grafana-10/ (opened; title "Trusted Types: How we mitigate XSS threats in Grafana 10 | Grafana Labs", dated 2023-07-12)
- https://web.dev/articles/trusted-types (opened; title "Prevent DOM-based cross-site scripting vulnerabilities with Trusted Types")

---

## Source gaps

- Topic 4: the claim that CORS does not replace server-side authorization, and the advice never to reflect an Origin with credentials, are NEEDS SOURCE.
- Topic 5: the advice to require re-authentication for sensitive actions is NEEDS SOURCE.
- Topic 6: short session life and rotation are NEEDS SOURCE.
- Topic 7: the cost of running a BFF, and memory-only tokens with silent refresh, are NEEDS SOURCE.
- Topic 8: validating state and exact redirect URIs are NEEDS SOURCE.
- Topic 9: the claim that the client can read claims, stateless verification as a benefit, the revocation story, the short token lifetime advice, and the advice not to put secrets inside a token are NEEDS SOURCE.
- The GitHub CSP post gives no date in the text we opened.
- Unreachable: github.com/cure53/DOMPurify (HTTP 403). DOMPurify is cited only through pages that name it.
