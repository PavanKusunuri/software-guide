# Session 14: Security topics 11–20

Status: drafted. This session ran before S13 (Security 1–10) was marked done, on the user's explicit instruction to proceed. WebFetch is not available in this session, so every source was opened with curl through the session proxy. The text of each page was checked by a script, and every quote below was found word for word in the page text (backticks, curly quotes, dashes and spaces around punctuation were normalised before the check; where a source uses a long dash inside a quote, a plain hyphen is shown). Where a claim could not be tied to an opened page, it is tagged NEEDS SOURCE.

Real-world examples: verified for topics 11 (npm's own report on the event-stream incident), 12 (the polyfill.io supply chain attack, reported by Sansec and Cloudflare), 13 (Mozilla's plan to phase out non-secure HTTP), 16 (Stripe's API key documentation) and 20 (Telegraph, in a web.dev article, and the polyfill.io case from topic 12). Topics 14, 15, 17, 18 and 19 say "No public example verified yet." No example was invented.

Sources that could not be reached or used: github.blog (2021 GitHub Pages FLoC post) returned HTTP 404. securityheaders.com returned HTTP 403. web.dev/articles/loading-third-party-javascript and web.dev/learn/performance/third-party-javascript returned HTTP 404. The Chromium blog post "A secure web is here to stay" returned a page with no readable article text, so it was not used. The OWASP Top 10 page for vulnerable components redirected to a page with no text, so it was not used.

Gaps are listed in Source gaps.

---

## 11. Dependency Audits

**Plain explanation.** A dependency audit compares the packages your project installs with a list of known vulnerabilities. npm's docs say: "The audit command submits a description of the dependencies configured in your project to your default registry and asks for a report of known vulnerabilities." GitHub's Dependabot does the same job continuously. GitHub says: "Dependabot alerts notify you about vulnerable dependencies so you can upgrade to secure versions and protect your project."

**Say it to the interviewer.** "I run npm audit in CI and set the audit level so that only serious findings fail the build. I commit the lockfile and install with npm ci, so CI builds exactly the dependency tree that was reviewed. Dependabot alerts cover the time between builds, because they fire when a new advisory is published. An audit only knows about known problems, so a clean result is not a guarantee."

**Real-world example.** npm's own report on the event-stream incident. npm wrote: "On the morning of November 26th, npm's security team was notified of a malicious package that had made its way into event-stream, a popular npm package." The report adds: "The attacker, posing as a maintainer, took over maintainership of the event-stream module." npm also said: "For npm users, you can check if your project contains the vulnerable dependency by running npm audit." This is an incident report, not a description of a team's audit setup. Source: [npm Blog Archive, Details about the event-stream incident](https://blog.npmjs.org/post/180565383195/details-about-the-event-stream-incident).

**Trade-offs.**
- Gain: an automated report on known vulnerabilities. The npm audit sentence above is the source.
- Gain: repeatable installs. The npm lockfile docs say a lockfile exists to "Describe a single representation of a dependency tree such that teammates, deployments, and continuous integration are guaranteed to install exactly the same dependencies."
- Gain: less exposure to install-time code. OWASP: "When installing packages make sure to add the --ignore-scripts suffix to disable the execution of any scripts by third-party packages."
- Cost: not every finding can be fixed automatically. npm: "Note that some vulnerabilities cannot be fixed automatically and will require manual intervention or review."
- Cost: a strict audit can fail builds. npm: "By default, the audit command will exit with a non-zero code if any vulnerability is found."
- Cost: upgrading in a hurry is risky. OWASP: "Rushing to constantly upgrade dependencies to their latest releases is not necessarily a good practice if it is done without reviewing release notes, the code changes, and generally testing new upgrades in a comprehensive manner."
- The tip's claim that third-party packages are "the largest attack surface" is NEEDS SOURCE. OWASP says the npm ecosystem is the largest library repository, which is a different claim.
- The advice to prefer fewer, well-maintained packages and to review new dependencies before adding them is NEEDS SOURCE.
- The claim that an audit cannot detect a malicious package that is not yet reported is NEEDS SOURCE. It follows from the "known vulnerabilities" wording but no opened page states it.

**Likely follow-ups.**
1. *How do I use npm audit in CI without failing on every minor issue?* npm: "It may be useful in CI environments to include the --audit-level parameter to specify the minimum vulnerability level that will cause the command to fail." The docs add: "This option does not filter the report output, it simply changes the command's failure threshold." Source: [npm Docs, npm-audit](https://docs.npmjs.com/cli/v10/commands/npm-audit).
2. *Why npm ci instead of npm install in CI?* The npm docs say: "This command is similar to npm install, except it's meant to be used in automated environments such as test platforms, continuous integration, and deployment". They also say: "If dependencies in the package lock do not match those in package.json, npm ci will exit with an error, instead of updating the package lock." The lockfile docs say: "This file is intended to be committed into source repositories". Sources: [npm Docs, npm-ci](https://docs.npmjs.com/cli/v10/commands/npm-ci) and [npm Docs, package-lock.json](https://docs.npmjs.com/cli/v10/configuring-npm/package-lock-json).
3. *How do I find out when a new vulnerability affects a package I already use?* GitHub says Dependabot sends alerts when "A new vulnerability is added to the GitHub Advisory Database" and when "Your dependency graph changes". Source: [GitHub Docs, Dependabot alerts](https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-alerts).

**Sources**
- https://docs.npmjs.com/cli/v10/commands/npm-audit (opened; title "npm-audit | npm Docs")
- https://docs.npmjs.com/cli/v10/commands/npm-ci (opened; title "npm-ci | npm Docs")
- https://docs.npmjs.com/cli/v10/configuring-npm/package-lock-json (opened; title "package-lock.json | npm Docs")
- https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-alerts (opened; title "Dependabot alerts - GitHub Docs"; reached by redirect from the older about-dependabot-alerts URL)
- https://cheatsheetseries.owasp.org/cheatsheets/NPM_Security_Cheat_Sheet.html (opened; title "NPM Security - OWASP Cheat Sheet Series")
- https://blog.npmjs.org/post/180565383195/details-about-the-event-stream-incident (opened; title "npm Blog Archive: Details about the event-stream incident")

---

## 12. Subresource Integrity

**Plain explanation.** SRI lets the browser check that a file from a CDN is the file you expected. MDN: "Subresource Integrity (SRI) is a security feature that enables browsers to verify that resources they fetch (for example, from a CDN) are delivered without unexpected manipulation." MDN adds: "It works by allowing you to provide a cryptographic hash that a fetched resource must match."

**Say it to the interviewer.** "I add an integrity attribute with a hash to third-party script and link tags. The browser hashes what the CDN sends, and if it does not match, the browser refuses to load the file. I also add crossorigin anonymous, because SRI only works on CORS requests. The hash belongs to one exact file, so when the version changes, the hash has to change with it."

**Real-world example.** The polyfill.io supply chain attack. Sansec reported: "The polyfill.js is a popular open source library to support older browsers. 100K+ sites embed it using the cdn.polyfill.io domain." Sansec continued: "However, in February this year, a Chinese company bought the domain and the Github account." and "Since then, this domain was caught injecting malware on mobile devices via any site that embeds cdn.polyfill.io." Cloudflare described the risk: "The concerns are that any website embedding a link to the original polyfill.io domain, will now be relying on Funnull to maintain and secure the underlying project to avoid the risk of a supply chain attack." Sansec also noted: "The polyfill code is dynamically generated based on the HTTP headers, so multiple attack vectors are likely." Neither page says whether SRI would have protected these sites. NEEDS SOURCE: a fixed hash cannot match content that changes per request, but no opened page states this for polyfill.io. Sources: [Sansec, Polyfill supply chain attack hits 100K+ sites](https://sansec.io/research/polyfill-supply-chain-attack) and [Cloudflare Blog, polyfill.io now available on cdnjs](https://blog.cloudflare.com/polyfill-io-now-available-on-cdnjs-reduce-your-supply-chain-risk/).

**Trade-offs.**
- Gain: a changed file is not run. MDN: "if the actual value matches any of the specified values, then the browser will load the resource, otherwise it will refuse to load the resource, and return a network error."
- Gain: a site can require integrity everywhere. MDN: "the policy allows a website to require that the integrity attribute is specified for loaded resources."
- Gain: the policy can be tried safely first. MDN: "When an Integrity-Policy-Report-Only header is specified, the browser allows requests that violate the policy, but will report violations to the reporting endpoint".
- Cost: the CDN must support CORS. MDN: "Cross-origin requests that use subresource integrity must use the Cross-Origin Resource Sharing (CORS) protocol."
- Cost: the markup needs `crossorigin`. MDN: "browsers will not allow no-cors requests to use subresource integrity, so a request like this will always fail".
- Cost: a mismatch is a network error, so a CDN change that alters the file breaks the feature that depends on it. This follows from the MDN sentence in the first Gain, and the "network error" wording is the source.
- The tip's advice to update the hash with every version is not stated as a rule on an opened page. NEEDS SOURCE. It follows from the "must match" sentence in the plain explanation.
- The claim that SRI is recommended for "any third-party script or CSS" is NEEDS SOURCE. MDN describes the feature but does not say this.

**Likely follow-ups.**
1. *Why do I need crossorigin="anonymous"?* MDN: "As a consequence of the requirement to use CORS when requesting a resource with integrity, you must include the crossorigin attribute in your markup". Source: [MDN, Subresource Integrity](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Subresource_Integrity).
2. *What happens if the hash does not match?* MDN: "if the actual value matches any of the specified values, then the browser will load the resource, otherwise it will refuse to load the resource, and return a network error." Which hash function is stronger? MDN: "The different hash functions have different strengths: from weaker to stronger, the order is SHA-256, SHA-384, SHA-512." Source: [MDN, Subresource Integrity](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Subresource_Integrity).
3. *How can I make sure every script has an integrity attribute?* MDN describes the Integrity-Policy header: "the policy allows a website to require that the integrity attribute is specified for loaded resources." Source: [MDN, Subresource Integrity](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Subresource_Integrity).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Subresource_Integrity (opened; title "Subresource Integrity - Security | MDN"; reached by redirect from the older Web/Security/Subresource_Integrity URL)
- https://sansec.io/research/polyfill-supply-chain-attack (opened; title "Polyfill supply chain attack hits 100K+ sites | Sansec")
- https://blog.cloudflare.com/polyfill-io-now-available-on-cdnjs-reduce-your-supply-chain-risk/ (opened; title "polyfill.io now available on cdnjs: reduce your supply chain risk | Cloudflare Blog")

---

## 13. HTTPS Everywhere

**Plain explanation.** Serve every page and every connection over HTTPS, and tell browsers not to fall back to HTTP. web.dev: "Always protect all your websites with HTTPS, even if they don't handle sensitive communications." It adds: "HTTPS helps prevent intruders from tampering with communication between your sites and your users' browsers." MDN describes HSTS: "The HTTP Strict-Transport-Security response header (often abbreviated as HSTS) informs browsers that the host should only be accessed using HTTPS, and that any future attempts to access it using HTTP should automatically be upgraded to HTTPS."

**Say it to the interviewer.** "I serve the whole site over HTTPS and redirect HTTP to HTTPS. I add Strict-Transport-Security so the browser stops trying HTTP on later visits. The first visit is still exposed, which is what the preload list is for, and preload needs a max-age of at least one year plus includeSubDomains. I fix mixed content instead of relying on the browser, and I use wss for WebSockets."

**Real-world example.** Mozilla announced a plan to phase out non-secure HTTP in Firefox. The Mozilla Security Blog says: "Today we are announcing our intent to phase out non-secure HTTP." and "Mozilla is committing to focus new development efforts on the secure web, and start removing capabilities from the non-secure web." This is a 2015 plan announcement, not a report of the final state. Source: [Mozilla Security Blog, Deprecating Non-Secure HTTP](https://blog.mozilla.org/security/2015/04/30/deprecating-non-secure-http/).

**Trade-offs.**
- Gain: integrity and access to features. web.dev: "HTTPS is required for many new browser features, especially those required for progressive web apps."
- Gain: HSTS upgrades future requests. MDN: "Although it is a response header, it does not affect how the browser handles the current response, but rather how it makes future requests."
- Cost: the first visit is not protected without preload. MDN: "If the browser loads an insecure http URL prior to knowing that the host is an HSTS host, the initial request is vulnerable to network attacks."
- Cost: preload has requirements. MDN: "When using preload, the max-age directive must be at least 31536000 (1 year), and the includeSubDomains directive must be present." The preload site also requires: "Redirect from HTTP to HTTPS on the same host, if you are listening on port 80."
- Cost: mixed content has to be cleaned up. MDN: "Browsers mitigate the risks of mixed content by auto-upgrading image, video, and audio mixed content requests from HTTP to HTTPS, and block insecure requests for all other resource types."
- Cost: removing HTTP features can break sites. Mozilla: "Removing features from the non-secure web will likely cause some sites to break."
- NEEDS SOURCE: the operating cost of certificates and renewals. No opened page covers it.
- NEEDS SOURCE: that a preloaded domain is slow or hard to remove again. No opened page states how removal works.

**Likely follow-ups.**
1. *What does HSTS protect, and what does it miss?* MDN: "Although it is a response header, it does not affect how the browser handles the current response, but rather how it makes future requests." The preload site explains the fix: "To account for this first-load problem, Chrome maintains a list of domains that have a strong HSTS policy and are HTTPS only." Sources: [MDN, Strict-Transport-Security header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Strict-Transport-Security) and [HSTS Preload List Submission](https://hstspreload.org/).
2. *What is mixed content and how do browsers treat it?* MDN: "Browsers mitigate the risks of mixed content by auto-upgrading image, video, and audio mixed content requests from HTTP to HTTPS, and block insecure requests for all other resource types." Source: [MDN, Mixed content](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Mixed_content).
3. *Should WebSockets use wss?* MDN: "In a real application, web pages should be served using HTTPS, and the WebSocket connection should use wss as the protocol." It also says: "WebSockets should not be used in a mixed content environment; that is, you shouldn't open a non-secure WebSocket connection from a page loaded using HTTPS or vice versa." Source: [MDN, Writing WebSocket client applications](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API/Writing_WebSocket_client_applications).

**Sources**
- https://web.dev/articles/why-https-matters (opened; title "Why HTTPS matters | Articles | web.dev")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Strict-Transport-Security (opened; title "Strict-Transport-Security header - HTTP | MDN")
- https://hstspreload.org/ (opened; title "HSTS Preload List Submission")
- https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Mixed_content (opened; title "Mixed content - Security | MDN"; reached by redirect from the older Web/Security/Mixed_content URL)
- https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API/Writing_WebSocket_client_applications (opened; title "Writing WebSocket client applications - Web APIs | MDN")
- https://blog.mozilla.org/security/2015/04/30/deprecating-non-secure-http/ (opened; title "Deprecating Non-Secure HTTP - Mozilla Security Blog")

---

## 14. Iframe Sandboxing

**Plain explanation.** The `sandbox` attribute puts an embedded page in a restricted box. MDN: "Controls the restrictions applied to the content embedded in the `<iframe>`." The value works like an allow-list for powers: "The value of the attribute can either be empty to apply all restrictions, or space-separated tokens to lift particular restrictions".

**Say it to the interviewer.** "I start with an empty sandbox attribute, which applies every restriction, and add back only the tokens the embed needs. I do not combine allow-scripts with allow-same-origin on a same-origin embed, because the embedded page could then remove its own sandbox. I also remember that sandbox only protects while the content stays inside the frame."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: default-deny for embedded content. MDN's empty-value sentence in the plain explanation is the source.
- Gain: the same idea works from a header. MDN: "The HTTP Content-Security-Policy (CSP) sandbox directive enables a sandbox for the requested resource similar to the `<iframe>` sandbox attribute."
- Cost: the dangerous token pair. MDN: "it is strongly discouraged to use both allow-scripts and allow-same-origin, as that lets the embedded document remove the sandbox attribute - making it no more secure than not using the sandbox attribute at all."
- Cost: without allow-same-origin the frame loses its normal origin. MDN: "If this token is not used, the resource is treated as being from a special origin that always fails the same-origin policy (potentially preventing access to data storage/cookies and some JavaScript APIs)."
- Cost: top navigation is blocked unless allowed. MDN: "A sandboxed frame blocks all top navigation unless the sandbox attribute values are set to allow-top-navigation or allow-top-navigation-by-user-activation."
- Cost: some failures are silent. MDN: "form submission in that new browsing context will silently fail".
- Limit: MDN: "Sandboxing is useless if the attacker can display content outside a sandboxed iframe - such as if the viewer opens the frame in a new tab."
- The tip's advice to embed untrusted content with sandbox is NEEDS SOURCE as a stated rule on an opened page. MDN describes the attribute but does not say who should use it.

**Likely follow-ups.**
1. *What does an empty sandbox attribute do?* MDN: "The value of the attribute can either be empty to apply all restrictions, or space-separated tokens to lift particular restrictions". Source: [MDN, iframe element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe).
2. *Why not use allow-scripts and allow-same-origin together?* MDN: "it is strongly discouraged to use both allow-scripts and allow-same-origin, as that lets the embedded document remove the sandbox attribute - making it no more secure than not using the sandbox attribute at all." Source: [MDN, iframe element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe).
3. *Can a sandboxed ad open a link that is not sandboxed?* MDN describes allow-popups-to-escape-sandbox: "This will allow, for example, a third-party advertisement to be safely sandboxed without forcing the same restrictions upon the page the ad links to." Source: [MDN, iframe element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe (opened; title "<iframe> HTML inline frame element - HTML | MDN")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/sandbox (opened; title "Content-Security-Policy: sandbox directive - HTTP | MDN")

---

## 15. Permissions Policy

**Plain explanation.** Permissions Policy lets a page switch browser features on or off for itself and its frames. MDN: "The HTTP Permissions-Policy response header provides a mechanism to allow and deny the use of browser features in a document or within any `<iframe>` elements in the document." The W3C spec says: "This specification defines a mechanism that allows developers to selectively enable and disable use of various browser features and APIs."

**Say it to the interviewer.** "I send a Permissions-Policy header that turns off the features my site never uses, such as camera, microphone and geolocation, with an empty allowlist. Where an embedded frame needs a feature, I allow it for that origin only. The empty allowlist disables the feature in the page and in every nested frame, and the iframe allow attribute can only narrow what the header allows."

**Real-world example.** No public example verified yet. A WordPress core contributor proposed adding a Permissions-Policy value to turn off FLoC, but that page is a proposal, not a report of production use, so it is not used here.

**Trade-offs.**
- Gain: features are explicit. MDN: "This allows you to enforce best practices, even as the codebase evolves - as well as more safely compose third-party content."
- Gain: a simple starting point. OWASP: "Set it and disable all the features that your site does not need or allow them only to the authorized domains: Permissions-Policy: geolocation=(), camera=(), microphone=()"
- Cost: features not listed keep their defaults. MDN: "Directives have a default allowlist, which applies when the directive is not explicitly listed in a policy". Deny by default only holds for the features you list.
- Cost: frames can only be narrowed further. MDN: "A Permissions Policy specified by the allow attribute implements a further restriction on top of the policy specified in the Permissions-Policy header."
- Cost: the name changed, which can confuse older guides. MDN: "Permissions Policy used to be called Feature Policy."
- NEEDS SOURCE: the full list of features that default to allowed, and browser support for each directive. The MDN header page points to per-directive pages that were not opened.

**Likely follow-ups.**
1. *What is the difference between `()`, `self` and `*`?* MDN: "() (empty allowlist) The feature is disabled in top-level and nested browsing contexts." For `*`: "* (wildcard) The feature will be allowed in this document, and all nested browsing contexts (`<iframe>`s) regardless of their origin." Source: [MDN, Permissions-Policy header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Permissions-Policy).
2. *How does one iframe get a feature the page otherwise blocks?* It cannot. MDN: "A Permissions Policy specified by the allow attribute implements a further restriction on top of the policy specified in the Permissions-Policy header." The attribute itself: "allow Specifies a Permissions Policy for the `<iframe>`." Source: [MDN, iframe element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe).
3. *How is it different from CSP?* MDN: "Permissions Policy is similar to Content Security Policy but controls features instead of security behavior." Source: [MDN, Permissions Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Permissions_Policy).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Permissions-Policy (opened; title "Permissions-Policy header - HTTP | MDN")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Permissions_Policy (opened; title "Permissions Policy - HTTP | MDN")
- https://www.w3.org/TR/permissions-policy/ (opened; title "Permissions Policy")
- https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe (opened; title "<iframe> HTML inline frame element - HTML | MDN")
- https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html (opened; title "HTTP Headers - OWASP Cheat Sheet Series")

---

## 16. No Secrets in Frontend

**Plain explanation.** Anything that is shipped to the browser can be read by the user. Vite says: "Variables prefixed with VITE_ will be exposed in client-side source code after Vite bundling." Vite also warns: "VITE_* variables should not contain sensitive information such as API keys." Next.js says its public prefix inlines the value into the bundle: "It will be inlined into any JavaScript sent to the browser."

**Say it to the interviewer.** "I treat the browser bundle as public. Secrets stay on the server, and the frontend calls a backend or edge function that holds them. The VITE_ and NEXT_PUBLIC_ prefixes are a signal that a value will be published. Keys that are meant for the browser, like a Stripe publishable key, are designed to be public, and a maps key should be restricted to my site."

**Real-world example.** Stripe's API key documentation shows the pattern in a product. Stripe says: "A publishable key (pk_test_... or pk_live_...) identifies your Stripe account in client-side code, such as a checkout page or mobile app." It adds: "You can use it on the client side and expose it publicly, but it supports only limited API operations." And for the other key: "Never put a secret key directly in your code, or use a secret key from client code such as a browser session or mobile app." This is Stripe's own guidance for its product, not a postmortem. Source: [Stripe Documentation, API keys](https://docs.stripe.com/keys).

**Trade-offs.**
- Gain: a secret on the server cannot be read from the bundle. Vite: "For production deployments, consider a backend server or serverless/edge functions to properly secure secrets."
- Cost: you need a backend or edge function for anything private. The Vite sentence above is the source.
- Cost: a public key can still be abused. Google: "You are financially responsible for charges caused by abuse of unrestricted API keys."
- Mitigation: restrict the key. Google: "You can limit the use of an API key to specific platforms: Android or iOS applications, or specific websites for client-side applications, or specific IP addresses or CIDR subnets for server-side apps issuing web service REST API calls."
- Cost: referrer restrictions have limits. Google: "Be careful when authorizing full-path referrers, for example, https://google.com/some/path, since most web browsers will for privacy reasons strip the path from cross-origin requests."
- Cost: Next.js public values are fixed at build time. Next.js: "all NEXT_PUBLIC_ variables will be frozen with the value evaluated at build time".
- NEEDS SOURCE: that private URLs and feature secrets are also readable in shipped code. The opened pages cover API keys and environment values, not private URLs.
- NEEDS SOURCE: that minifying or obfuscating a bundle does not hide a secret.

**Likely follow-ups.**
1. *Can I put an API key in a VITE_ variable?* Vite: "VITE_* variables should not contain sensitive information such as API keys." and "Variables prefixed with VITE_ will be exposed in client-side source code after Vite bundling." Source: [Vite, Env Variables and Modes](https://vite.dev/guide/env-and-mode).
2. *What does the NEXT_PUBLIC_ prefix do?* Next.js: "Non-`NEXT_PUBLIC_` environment variables are only available in the Node.js environment, meaning they aren't accessible to the browser (the client runs in a different environment)." and "To tell it to do this, you just have to prefix the variable with NEXT_PUBLIC_." Source: [Next.js, How to use environment variables](https://nextjs.org/docs/app/guides/environment-variables).
3. *Which keys are safe in the browser, and how do I limit abuse?* Stripe: "You can use it on the client side and expose it publicly, but it supports only limited API operations." Google: "Important: Restrict your API keys to prevent unauthorized usage." Sources: [Stripe Documentation, API keys](https://docs.stripe.com/keys) and [Google Maps Platform security guidance](https://developers.google.com/maps/api-security-best-practices).

**Sources**
- https://vite.dev/guide/env-and-mode (opened; title "Env Variables and Modes | Vite")
- https://nextjs.org/docs/app/guides/environment-variables (opened; title "How to use environment variables in Next.js")
- https://docs.stripe.com/keys (opened; title "API keys | Stripe Documentation")
- https://developers.google.com/maps/api-security-best-practices (opened; title "Google Maps Platform security guidance | Google for Developers")

---

## 17. Auth Flows

**Plain explanation.** Authentication is a set of flows: login, logout, password reset and multi-factor checks. Each flow can be abused in its own way. OWASP's rule for responses: "Using any of the authentication mechanisms (login, password reset, or password recovery), an application must respond with a generic error message regardless of whether: The user ID or password was incorrect." The reason: "The objective is to prevent the creation of a discrepancy factor, allowing an attacker to mount a user enumeration action against the application."

**Say it to the interviewer.** "For each flow I ask what an attacker can do with it. Login returns the same error for a wrong password and an unknown user, and uses lockout counted per account. Reset returns the same message whether or not the account exists, and uses single-use tokens that expire. MFA is the strongest defence against password attacks. On logout the server ends the session and the client clears what it stored."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: generic errors block account enumeration. The OWASP sentence in the plain explanation is the source.
- Cost: generic errors confuse real users. OWASP: "A legitimate user might feel confused with the generic messages, thus making it hard for them to use the application, and might after several retries, leave the application because of its complexity." OWASP adds: "The decision to return a generic error message can be determined based on the criticality of the application and its data."
- Gain: MFA. OWASP: "Multi-factor authentication (MFA) is by far the best defense against the majority of password-related attacks, including brute-force attacks, with analysis by Microsoft suggesting that it would have stopped 99.9% of account compromises."
- Cost: MFA locks some users out. OWASP's MFA sheet: "Requiring MFA may prevent some users from accessing the application."
- Cost: lockout can be turned into a denial of service. OWASP: "When designing an account lockout system, care must be taken to prevent it from being used to cause a denial of service by locking out other users' accounts."
- Cost: browser events cannot end a session. OWASP: "Browser close events cannot reliably enforce logout."
- Cost: pick the right protocol. OWASP says: "Use OIDC for authentication/SSO; use OAuth for authorization to APIs."
- NEEDS SOURCE: the tip's advice to use a proven provider or library.
- NEEDS SOURCE: details of social login flows beyond the OIDC sentence above, including account linking.

**Likely follow-ups.**
1. *Why return the same error for a wrong password and an unknown user?* OWASP: "Using any of the authentication mechanisms (login, password reset, or password recovery), an application must respond with a generic error message regardless of whether: The user ID or password was incorrect." Source: [OWASP, Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html).
2. *How should a password reset behave?* OWASP's forgot password sheet: "Return a consistent message for both existent and non-existent accounts." Tokens should be "Single use and expire after an appropriate period." Abuse control: "Implement protections against excessive automated submissions such as rate-limiting on a per-account basis, requiring a CAPTCHA, or other controls." Source: [OWASP, Forgot Password Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).
3. *What should logout do?* OWASP: "Once logout of that session completes, none of these IDs may be accepted for authentication or renewal of the terminated session." For client state, MDN: "The HTTP Clear-Site-Data response header sends a signal to the client that it should remove all browsing data of certain types (cookies, storage, cache) associated with the requesting website." Sources: [OWASP, Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) and [MDN, Clear-Site-Data header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Clear-Site-Data).

**Sources**
- https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html (opened; title "Authentication - OWASP Cheat Sheet Series")
- https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html (opened; title "Forgot Password - OWASP Cheat Sheet Series")
- https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html (opened; title "Multifactor Authentication - OWASP Cheat Sheet Series")
- https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html (opened; title "Session Management - OWASP Cheat Sheet Series")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Clear-Site-Data (opened; title "Clear-Site-Data header - HTTP | MDN")

---

## 18. Session Timeout

**Plain explanation.** A session must end. OWASP: "In order to minimize the time period an attacker can launch attacks over active sessions and hijack them, it is mandatory to set expiration timeouts for every session, establishing the amount of time a session will remain active." There are two limits, idle and absolute. OWASP: "Both the idle and absolute timeout values are highly dependent on how critical the web application and its data are."

**Say it to the interviewer.** "I use two limits, an idle timeout and an absolute timeout, and the server enforces both. OWASP's common ranges are 2 to 5 minutes idle for high-value apps and 15 to 30 for low-risk ones, and 4 to 8 hours absolute for an app used all day. In the client I warn the user before time runs out and give them a simple way to extend, and I ask for re-authentication after risky events."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: a shorter window for hijacking. OWASP: "Insufficient session expiration by the web application increases the exposure of other session-based attacks, as for the attacker to be able to reuse a valid session ID and hijack the associated session, it must still be active."
- Cost: usability. OWASP: "The session expiration timeout values must be set accordingly with the purpose and nature of the web application, and balance security and usability, so that the user can comfortably complete the operations within the web application without the session frequently expiring."
- Cost: the server must do the real work. OWASP: "Enforce session expiration on the server and invalidate the session when the user logs out; deleting a cookie alone does not invalidate a stolen copy of the session ID."
- Cost: expiry has two sides. OWASP: "When a session expires, the web application must take active actions to invalidate the session on both sides, client and server."
- Cost: client-side logout is only a convenience. OWASP: "Use server-side idle and absolute timeouts and an explicit logout action to invalidate sessions."
- Gain: re-authentication for sensitive actions. OWASP: "Web applications should require reauthentication after high-risk events such as: Changes to critical user information (e.g., password, email address)".
- NEEDS SOURCE: the tip's design of short access tokens with a sliding refresh. No opened page describes it.
- NEEDS SOURCE: using one tab to log out all other tabs. MDN describes tab messaging in general (see follow-up 3), but no opened page ties it to logout.

**Likely follow-ups.**
1. *What is the difference between an idle and an absolute timeout?* OWASP gives ranges: "Common idle timeouts ranges are 2-5 minutes for high-value applications and 15-30 minutes for low risk applications." and "If the application is intended to be used by an office worker for a full day, an appropriate absolute timeout range could be between 4 and 8 hours." On upper bounds from NIST, OWASP says: "AAL2: the overall reauthentication timeout SHOULD be no more than 24 hours, and the inactivity timeout SHOULD be no more than 1 hour." Source: [OWASP, Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).
2. *How do I warn a user before the session ends?* WCAG 2.2.1 lists this option for a time limit: "The user is warned before time expires and given at least 20 seconds to extend the time limit with a simple action". OWASP describes client logout: "JavaScript code can be used by the web application in all (or critical) pages to automatically logout client sessions after the idle timeout expires, for example, by redirecting the user to the logout page". Sources: [W3C, Understanding Success Criterion 2.2.1: Timing Adjustable](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html) and [OWASP, Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).
3. *How can one tab tell the other tabs something?* With a `BroadcastChannel`. MDN says the API "can be used to detect user actions in other tabs within a same origin, like when the user logs in or out." When one tab logs out, it posts a message, and the other tabs clear their state and show the login page. Source: [MDN, Broadcast Channel API](https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API).

**Sources**
- https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html (opened; title "Session Management - OWASP Cheat Sheet Series")
- https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html (opened; title "Understanding Success Criterion 2.2.1: Timing Adjustable | WAI | W3C")
- https://developer.mozilla.org/en-US/docs/Web/API/BroadcastChannel (opened; title "BroadcastChannel - Web APIs | MDN")
- https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API (opened; title "Broadcast Channel API - Web APIs | MDN")

---

## 19. Security Headers

**Plain explanation.** A small set of response headers that tell the browser how to treat your pages. OWASP's header sheet describes several. For CSP: "Content Security Policy (CSP) is a security feature that is used to specify the origin of content that is allowed to be loaded on a website or in a web application." For nosniff: "The X-Content-Type-Options response HTTP header is used by the server to indicate to the browsers that the MIME types advertised in the Content-Type headers should be followed and not guessed."

**Say it to the interviewer.** "I set a baseline: Content-Security-Policy, Strict-Transport-Security, X-Content-Type-Options nosniff, Referrer-Policy and Permissions-Policy, and COOP and COEP when I need cross-origin isolation. I check the result with Mozilla's HTTP Observatory. Each header closes one specific gap, so I add them one at a time and test."

**Real-world example.** No public example verified yet. Mozilla's HTTP Observatory is a tool that scans sites, but that is not a report of a company's own header setup.

**Trade-offs.**
- Gain: nosniff stops mislabelled files being run. MDN: "if a server sends a response with Content-Type: text/plain and X-Content-Type-Options: nosniff, the browser will not interpret it as HTML, even if the content contains HTML markup."
- Gain: a privacy default exists and can be tightened. MDN: "This is the default policy if no policy is specified, or if the provided value is invalid".
- Gain: a scanner gives feedback. MDN: "Developed by Mozilla, the HTTP Observatory performs an in-depth assessment of a site's HTTP headers and other key security configurations."
- Cost: HSTS needs care. OWASP: "NOTE: Read carefully how this header works before using it."
- Cost: COEP blocks cross-origin resources that do not opt in. OWASP: "The HTTP Cross-Origin-Embedder-Policy (COEP) response header prevents a document from loading any cross-origin resources that don't explicitly grant the document permission (using CORP or CORS)."
- Gain: isolation unlocks powerful features. web.dev: "Use COOP and COEP to set up a cross-origin isolated environment and enable powerful features like SharedArrayBuffer".
- NEEDS SOURCE: the tip's advice to test with securityheaders.com. That site returned HTTP 403 and was not opened.
- NEEDS SOURCE: the tip's advice to enforce headers in CI or at the CDN. No opened page covers it.

**Likely follow-ups.**
1. *What does nosniff do?* MDN: "The header allows you to avoid MIME type sniffing by specifying that the MIME types are deliberately configured." Source: [MDN, X-Content-Type-Options header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Content-Type-Options).
2. *What does Referrer-Policy control, and what is the default?* MDN: "The HTTP Referrer-Policy response header controls how much referrer information (sent with the Referer header) should be included with requests." On the default: "This is the default policy if no policy is specified, or if the provided value is invalid". Source: [MDN, Referrer-Policy header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Referrer-Policy).
3. *What are COOP and COEP for?* OWASP: "The HTTP Cross-Origin-Opener-Policy (COOP) response header allows you to ensure a top-level document does not share a browsing context group with cross-origin documents." web.dev: "Use COOP and COEP to set up a cross-origin isolated environment and enable powerful features like SharedArrayBuffer". Sources: [OWASP, HTTP Headers Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html) and [web.dev, Make your website cross-origin isolated using COOP and COEP](https://web.dev/articles/coop-coep).

**Sources**
- https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html (opened; title "HTTP Headers - OWASP Cheat Sheet Series")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Content-Type-Options (opened; title "X-Content-Type-Options header - HTTP | MDN")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Referrer-Policy (opened; title "Referrer-Policy header - HTTP | MDN")
- https://web.dev/articles/coop-coep (opened; title "Make your website cross-origin isolated using COOP and COEP | Articles | web.dev")
- https://developer.mozilla.org/en-US/observatory (opened; title "HTTP Header Security Test - HTTP Observatory | MDN")

---

## 20. Third-Party Scripts

**Plain explanation.** Third-party scripts are code on your page that you did not write. web.dev: "Third-party JavaScript generally refers to scripts embedded in your website that are: Not authored by you Served from third-party servers". web.dev adds: "Third-party scripts can provide powerful functionality, but that's not the whole story." They also affect privacy, security, and page behavior, and they can hurt performance.

**Say it to the interviewer.** "Every third-party script is code I do not control, so I keep the list short and remove any script that does not add clear value. I load the ones I keep with async or defer so they do not block parsing. For heavy ones I can move them to a web worker with Partytown, knowing it may not work everywhere. I also limit what the page may load with CSP, and I use SRI when the file is fixed."

**Real-world example.** Telegraph, in a web.dev article: "For example, Telegraph deferred all their scripts, including ads and analytics, and improved the ad loading time by an average of four seconds." This is web.dev's account of Telegraph's change. The polyfill.io case in topic 12 is a security example of the same risk. Source: [web.dev, Efficiently load third-party JavaScript](https://web.dev/articles/efficiently-load-third-party-javascript).

**Trade-offs.**
- Gain: removing a script is the cheapest fix. web.dev: "If a third-party script is slowing down your page load, you have two options to improve performance: Remove it if it doesn't add clear value to your site."
- Gain: async loading. web.dev: "Because synchronous scripts delay DOM construction and rendering, you should always load third-party scripts asynchronously unless the script has to run before the page can be rendered."
- Gain: a worker keeps the main thread free. Partytown: "Its goal is to help speed up sites by dedicating the main thread to your code, and offloading third-party scripts to a web worker."
- Cost: async order is not guaranteed. web.dev: "This means it's possible (and likely) that async scripts won't run in the order in which they appear in the HTML."
- Cost: Partytown has limits. Partytown: "Partytown is not guaranteed to work in every scenario." Its trade-offs page: "DOM operations within the worker are purposely throttled, slowing down their execution compared to the same code running on the main thread."
- Cost: the supply chain. Cloudflare on polyfill.io: "The concerns are that any website embedding a link to the original polyfill.io domain, will now be relying on Funnull to maintain and secure the underlying project to avoid the risk of a supply chain attack."
- NEEDS SOURCE: that third-party scripts run with the page's full power. web.dev says they affect "privacy, security, and page behavior" but does not state the full-power claim.
- NEEDS SOURCE: the advice to audit scripts regularly and to load them through a tag manager with an approval step.
- Isolation in a worker is partial. Partytown: "It allows code executed from the web worker to access DOM synchronously." So the script still reaches the page. For frames, topic 14 gives the sandbox facts.
- NEEDS SOURCE: the tip's claim that iframes or workers fully isolate a script. The Partytown sentence above points the other way for workers.

**Likely follow-ups.**
1. *What is the difference between async and defer?* web.dev: "async Scripts with the async attribute execute at the first opportunity after they finish downloading and before the window's load event." and "defer ensures that scripts run in the order they appear in the HTML and don't block the parser." Source: [web.dev, Efficiently load third-party JavaScript](https://web.dev/articles/efficiently-load-third-party-javascript).
2. *What does Partytown do, and when does it not fit?* Partytown: "Partytown is a lazy-loaded library to help relocate resource-intensive scripts into a web worker, and off of the main thread." Limit: "For a third-party script that is UI intensive, meaning the script builds up a mini-app within your page, Partytown may not be best suited for that script." Opt-in: "Partytown does not automatically move all scripts to the web worker, but prefers an opt-in approach." Sources: [Partytown](https://partytown.qwik.dev/), [Partytown, Trade-Offs](https://partytown.qwik.dev/trade-offs/) and [Partytown, How Does Partytown Work](https://partytown.qwik.dev/how-does-partytown-work/).
3. *How can I limit what a page may load?* MDN on CSP: "It consists of a series of instructions from a website to a browser, which instruct the browser to place restrictions on the things that the code comprising the site is allowed to do." For scripts: "script-src sets allowed sources for JavaScript." Source: [MDN, Content Security Policy (CSP)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP).

**Sources**
- https://web.dev/articles/efficiently-load-third-party-javascript (opened; title "Efficiently load third-party JavaScript | Articles | web.dev")
- https://web.dev/articles/third-party-javascript (opened; title "Third-party JavaScript performance | Articles | web.dev")
- https://partytown.qwik.dev/ (opened; title "Introduction")
- https://partytown.qwik.dev/trade-offs/ (opened; title "Trade-Offs")
- https://partytown.qwik.dev/how-does-partytown-work/ (opened; title "How Does Partytown Work")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP (opened; title "Content Security Policy (CSP) - HTTP | MDN")
- https://blog.cloudflare.com/polyfill-io-now-available-on-cdnjs-reduce-your-supply-chain-risk/ (opened; title "polyfill.io now available on cdnjs: reduce your supply chain risk | Cloudflare Blog")

---

## Source gaps

- github.blog 2021 GitHub Pages FLoC post: HTTP 404. A WordPress core page proposing a Permissions-Policy value for FLoC was opened, but it is a proposal, so topic 15 says "No public example verified yet."
- securityheaders.com: HTTP 403. The tip's tool recommendation is NEEDS SOURCE in topic 19. Mozilla's HTTP Observatory page was used instead.
- web.dev/articles/loading-third-party-javascript and web.dev/learn/performance/third-party-javascript: HTTP 404. Other web.dev pages on third-party scripts were used.
- Chromium blog "A secure web is here to stay": no readable article text. Not used. Mozilla's post is the topic 13 example.
- OWASP Top 10 vulnerable components page: redirect with no text. Not used.
- Not verified: the tip's "largest attack surface" claim, advice to prefer fewer packages, SRI for "any" third-party file, preload removal, certificate operating cost, private URLs in bundles, a provider recommendation for auth, short tokens with sliding refresh, logout sync across tabs, CI and CDN enforcement of headers, tag-manager approval and isolation completeness. All are tagged NEEDS SOURCE.
- The polyfill.io pages do not say whether SRI would have helped. That inference is tagged NEEDS SOURCE in topic 12.
- The Sansec page carries an update dated December 18th, 2026, about other CDNs. It was not used.
