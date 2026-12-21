# Session 18: Observability topics 11–20

Status: drafted. WebFetch is not available in this session, so every source was opened with curl through the session proxy. The text of each page was checked by a script, and every quote below was found word for word in the page text of a source listed for the same topic (curly quotes and apostrophes were normalised before the check). Where a claim could not be tied to an opened page, it is tagged NEEDS SOURCE.

Real-world examples: none was verified for topics 11 to 20, so each one says "No public example verified yet." The worked examples in the Google SRE Workbook and the Vercel documentation are product and tutorial text, not claims about a company's own releases, so they are not used as real-world examples.

Sources that could not be reached or used: docs.pact.io/faq/convinced returned HTTP 404. docs.github.com/en/actions/concepts/overview/understanding-github-actions and the GitHub how-to page for caching dependencies returned HTTP 404, so the dependency caching reference was used. The Percy page was used only for its definition of visual regression.

Gaps are listed in Source gaps.

---

## 11. E2E Tests

**Plain explanation.** An end-to-end test drives a real browser through a user journey against a running stack. Playwright's best practices say what to check: "Automated tests should verify that the application code works for the end users, and avoid relying on implementation details such as things which users will not typically use, see, or even know about such as the name of a function, whether something is an array, or the CSS class of some element." The Practical Test Pyramid says how many to write: "Write some more coarse-grained tests and very few high-level tests that test your application from end to end."

**Say it to the interviewer.** "I keep end-to-end tests for a few journeys that must never break, such as signing up or paying, and I test everything else lower down where tests are faster and steadier. I seed the data myself, I stub third-party services, and I let the tool wait for the page instead of using fixed sleeps. Each test runs on its own so one failure does not cause others."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: they test what the user does. Playwright: "Automated tests should verify that the application code works for the end users".
- Gain: isolation makes them easier to debug. Playwright: "Test isolation improves reproducibility, makes debugging easier and prevents cascading test failures."
- Cost: they flake. The pyramid article: "They are notoriously flaky and often fail for unexpected and unforeseeable reasons."
- Cost: they should stay few. The pyramid article: "The more high-level you get the fewer tests you should have".
- Cost: you must control your data and your dependencies. Playwright: "If working with a database then make sure you control the data." and "Don't try to test links to external sites or third party servers that you do not control."
- Which journeys count as critical (sign-up, checkout) is the tip's own example. NEEDS SOURCE.
- The rule "no sleeps" as a ban is NEEDS SOURCE. Playwright does say that "Playwright includes auto-retrying assertions that remove flakiness by waiting until the condition is met, similarly to auto-waiting before actions." but no opened page forbids sleeps.

**Likely follow-ups.**
1. *How many end-to-end tests should I write?* The pyramid article says: "The more high-level you get the fewer tests you should have". It also says: "Write some more coarse-grained tests and very few high-level tests that test your application from end to end." Source: [Martin Fowler, The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html).
2. *Why do end-to-end tests become flaky, and what do I do about it?* Fowler defines the problem: "A test is non-deterministic when it passes sometimes and fails sometimes, without any noticeable change in the code, tests, or environment." Playwright reduces one cause, timing: "It auto-waits for all the relevant checks to pass and only then performs the requested action." Source: [Martin Fowler, Eradicating Non-Determinism in Tests](https://martinfowler.com/articles/nonDeterminism.html) and [Playwright, Auto-waiting](https://playwright.dev/docs/actionability).
3. *How do I keep third-party services out of my tests?* Playwright says: "Don't try to test links to external sites or third party servers that you do not control." and "Playwright provides APIs to mock and modify network traffic, both HTTP and HTTPS." Source: [Playwright, Best Practices](https://playwright.dev/docs/best-practices) and [Playwright, Mock APIs](https://playwright.dev/docs/mock).

**Sources**
- https://playwright.dev/docs/best-practices (opened; title "Best Practices | Playwright")
- https://playwright.dev/docs/actionability (opened; title "Auto-waiting | Playwright")
- https://playwright.dev/docs/test-assertions (opened; title "Assertions | Playwright")
- https://playwright.dev/docs/mock (opened; title "Mock APIs | Playwright")
- https://martinfowler.com/articles/practical-test-pyramid.html (opened; title "The Practical Test Pyramid")
- https://martinfowler.com/articles/nonDeterminism.html (opened; title "Eradicating Non-Determinism in Tests")

---

## 12. Playwright

**Plain explanation.** Playwright is an end-to-end test framework. Its install page says: "Playwright Test is an end-to-end test framework for modern web apps. It bundles test runner, assertions, isolation, parallelization and rich tooling." It runs in all three browser engines: "Playwright supports Chromium, WebKit and Firefox on Windows, Linux and macOS, locally or in CI, headless or headed, with native mobile emulation for Chrome (Android) and Mobile Safari." Actions wait for the page: "It auto-waits for all the relevant checks to pass and only then performs the requested action."

**Say it to the interviewer.** "I use role-based locators such as getByRole, because they match what the user sees. I use expect with auto-retry, so I do not write sleeps. Each test gets a fresh browser context, so tests do not share state. When a test fails on CI I open the trace in the trace viewer, which shows the steps, the page at each step and the network calls."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: resilient locators. Playwright: "To make tests resilient, we recommend prioritizing user-facing attributes and explicit contracts such as page.getByRole()."
- Gain: assertions that retry. Playwright: "Prefer auto-retrying assertions whenever possible."
- Gain: isolation is cheap. Playwright: "They are fast and cheap to create and are completely isolated, even when running in a single browser."
- Gain: parallel by default. Playwright: "By default, test files are run in parallel."
- Cost: tests inside one file run in order. Playwright: "Tests in a single file are run in order, in the same worker process."
- Cost: CI is more conservative than local runs. The Playwright CI page says that if you have "a powerful self-hosted CI system, you may enable parallel tests." and offers sharding: "For wider parallelization, consider sharding - distributing tests across multiple CI jobs."
- Gain: traces for CI. Playwright: "For CI failures, use the Playwright trace viewer instead of videos and screenshots."
- Cost: traces are recorded only on a retry by default. Playwright: "Traces are setup to run on-first-retry, meaning they run on the first retry of a failed test."

**Likely follow-ups.**
1. *How do I pick elements so tests do not break on a redesign?* Playwright says: "To make tests resilient, we recommend prioritizing user-facing attributes and explicit contracts such as page.getByRole()." It also says: "When locating by role, you should usually pass the accessible name as well, so that the locator pinpoints the exact element." Source: [Playwright, Locators](https://playwright.dev/docs/locators).
2. *How are tests isolated from each other?* Playwright says: "Playwright achieves this using BrowserContexts which are equivalent to incognito-like profiles." Source: [Playwright, Isolation](https://playwright.dev/docs/browser-contexts).
3. *How do I debug a test that only fails on CI?* Playwright says: "Traces are normally run in a Continuous Integration (CI) environment, because locally you can use UI Mode for developing and debugging tests." Source: [Playwright, Trace viewer](https://playwright.dev/docs/trace-viewer-intro).

**Sources**
- https://playwright.dev/docs/intro (opened; title "Installation | Playwright")
- https://playwright.dev/docs/actionability (opened; title "Auto-waiting | Playwright")
- https://playwright.dev/docs/locators (opened; title "Locators | Playwright")
- https://playwright.dev/docs/test-assertions (opened; title "Assertions | Playwright")
- https://playwright.dev/docs/browser-contexts (opened; title "Isolation | Playwright")
- https://playwright.dev/docs/test-parallel (opened; title "Parallelism | Playwright")
- https://playwright.dev/docs/ci (opened; title "Continuous Integration | Playwright")
- https://playwright.dev/docs/best-practices (opened; title "Best Practices | Playwright")
- https://playwright.dev/docs/trace-viewer-intro (opened; title "Trace viewer | Playwright")

---

## 13. Visual Regression

**Plain explanation.** Visual regression testing compares screenshots between builds. Percy defines the problem: "Visual regression refers to unintended changes in the visual appearance of a web or mobile application due to code updates." Playwright describes the mechanism: "On first execution, Playwright test will generate reference screenshots." and "Subsequent runs will compare against the reference." Chromatic works the same way for Storybook: "Then, whenever you push code, Chromatic compares your new snapshots to baseline versions to identify visual changes."

**Say it to the interviewer.** "Screenshots are only useful if they are stable, so I run them in one fixed environment, stop animations, hide anything that changes such as dates or live data, and compare per component, so a diff points to one thing. A person reviews each diff and approves or rejects it, so a deliberate change becomes the new baseline."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: it catches changes no assertion checks. Chromatic: "Visual Tests are a powerful tool for catching visual regressions and ensuring your app functions as expected."
- Gain: per component. Storybook: "When you enable visual testing, every story is automatically turned into a test."
- Cost: rendering differs between machines. Playwright: "Browser rendering can vary based on the host OS, version, settings, hardware, power source (battery vs. power adapter), headless mode, and other factors."
- Cost: baselines must come from the same setup. Playwright: "For consistent screenshots, run tests in the same environment where the baseline screenshots were generated."
- Gain: noise can be controlled. Playwright's screenshot options include masking: "Specify locators that should be masked when the screenshot is taken." An animation option exists too: it "stops CSS animations, CSS transitions and Web Animations."
- Cost: a small tolerance can hide real changes. Playwright: "maxDiffPixels is an acceptable amount of pixels that could be different."
- Stabilising fonts, dates and data is the tip's advice. NEEDS SOURCE for fonts, dates and data. No opened page covers them.
- Reviewing diffs per component to limit noise is NEEDS SOURCE as a rule. Storybook's per-story behaviour is quoted above.

**Likely follow-ups.**
1. *What is a baseline?* Storybook says you can "take snapshots of every story in your Storybook and compare those snapshots to baselines". Percy says it compares "new screenshots against previously approved ones (baseline) to highlight any unintended visual differences." Source: [Storybook, Visual tests](https://storybook.js.org/docs/writing-tests/visual-testing) and [Percy, Visual testing basics](https://www.browserstack.com/docs/percy/overview/visual-testing-basics).
2. *Why do my screenshots differ on CI?* Playwright says: "Browser rendering can vary based on the host OS, version, settings, hardware, power source (battery vs. power adapter), headless mode, and other factors." Source: [Playwright, Visual comparisons](https://playwright.dev/docs/test-snapshots).
3. *How do I hide the parts that always change?* Playwright says: "Specify locators that should be masked when the screenshot is taken." and "Masked elements will be overlaid with a pink box #FF00FF (customized by maskColor) that completely covers its bounding box." Source: [Playwright, PageAssertions](https://playwright.dev/docs/api/class-pageassertions).

**Sources**
- https://playwright.dev/docs/test-snapshots (opened; title "Visual comparisons | Playwright")
- https://playwright.dev/docs/api/class-pageassertions (opened; title "PageAssertions | Playwright")
- https://www.chromatic.com/docs/visual/ (opened; title "Visual tests • Chromatic docs")
- https://storybook.js.org/docs/writing-tests/visual-testing (opened; title "Visual tests | Storybook docs")
- https://www.browserstack.com/docs/percy/overview/visual-testing-basics (opened; title "Visual Testing with Percy | BrowserStack Docs")

---

## 14. Contract Tests

**Plain explanation.** A contract test checks that two applications agree on the messages they exchange, without running both in one environment. Pact says: "Contract tests assert that inter-application messages conform to a shared understanding that is documented in a contract." For a frontend, the consumer is the one that makes the request: "For applications that use HTTP, the consumer is always the application that initiates the HTTP request (eg. the web front end), regardless of the direction of data flow." The agreement is written down by the consumer's tests: "A contract between a consumer and provider is called a pact."

**Say it to the interviewer.** "The frontend states what it expects from the API: the request it sends and the parts of the response it uses. Those expectations become a contract file. The backend replays the contract against its real code in its own pipeline, so a breaking API change fails before it is deployed. That is faster and steadier than a full end-to-end environment."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: no shared test environment. Pact: "Without contract testing, the only way to ensure that applications will work correctly together is by using expensive and brittle integration tests."
- Gain: the provider checks only what consumers use. Pact: "In provider verification, each request is sent to the provider, and the actual response it generates is compared with the minimal expected response described in the consumer test."
- Gain: protects your stubs from drifting. Fowler: "A good way to deal with this is to continue to run your own tests against the double, but in addition to periodically run a separate set of contract tests."
- Cost: both teams must run the process. The contract file is produced by the consumer tests: "Once all of the interactions have been tested on the consumer side, the Pact framework generates a pact file, which describes each interaction".
- Cost: a contract covers what consumers wrote down, not the whole API. This is the author's reading of the "minimal expected response" quote. NEEDS SOURCE.
- Validating responses against an OpenAPI or GraphQL schema in CI is the tip's advice. The OpenAPI page defines the format but does not say to run it in CI. NEEDS SOURCE.

**Likely follow-ups.**
1. *Why not just use end-to-end tests?* Pact says: "Without contract testing, the only way to ensure that applications will work correctly together is by using expensive and brittle integration tests." Fowler's pyramid also says: "End-to-End tests come with their own kind of problems." Source: [Pact, Introduction](https://docs.pact.io/) and [Martin Fowler, The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html).
2. *Who writes the contract?* The consumer's tests. Pact says: "Using the Pact DSL, the expected request and response are registered with the mock service." Then: "The consumer test code fires a real request to a mock provider (created by the Pact framework)." Source: [Pact, How Pact works](https://docs.pact.io/getting_started/how_pact_works).
3. *How is this different from an OpenAPI description?* OpenAPI describes the interface: "The OpenAPI Specification (OAS) defines a standard, programming language-agnostic interface description for HTTP APIs, which allows both humans and computers to discover and understand the capabilities of a service without requiring access to source code, additional documentation, or inspection of network traffic." Pact's contract is built from consumer tests and replayed against the provider, as quoted above. Source: [OpenAPI Specification](https://spec.openapis.org/oas/latest.html) and [Pact, How Pact works](https://docs.pact.io/getting_started/how_pact_works).

**Sources**
- https://docs.pact.io/ (opened; title "Introduction | Pact Docs")
- https://docs.pact.io/getting_started/how_pact_works (opened; title "How Pact works | Pact Docs")
- https://martinfowler.com/bliki/ContractTest.html (opened; title "Contract Test")
- https://martinfowler.com/articles/practical-test-pyramid.html (opened; title "The Practical Test Pyramid")
- https://spec.openapis.org/oas/latest.html (opened; title "OpenAPI Specification v3.2.1")

---

## 15. CI Checks

**Plain explanation.** CI checks are automated gates that run on every change. Martin Fowler describes the core idea: "The whole point of Continuous Integration is to provide rapid feedback." The build must test itself, and it must stay quick: "For most projects, however, the XP guideline of a ten minute build is perfectly within reason." In GitHub Actions a workflow is split into jobs, and "A workflow run is made up of one or more jobs, which run in parallel by default."

**Say it to the interviewer.** "On every pull request I run type-check, lint, unit and component tests, the build, and a short end-to-end smoke test, with jobs in parallel and dependencies cached. I try to run only what the change affects, and I keep the whole pipeline near ten minutes. A flaky test is quarantined at once and then fixed, because a test nobody trusts is worse than none."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: fast feedback. Fowler: "The whole point of Continuous Integration is to provide rapid feedback."
- Gain: parallel jobs. GitHub: "By default, GitHub will maximize the number of jobs run in parallel depending on runner availability."
- Gain: caching. GitHub: "Using expressions to create a key allows you to automatically create a new cache when dependencies change."
- Gain: affected-only runs. Nx: "Most pull requests change a few files, so CI should only run the tasks those files affect."
- Cost: a slow pipeline loses its value, so the ten-minute guideline is a limit to design to. Fowler: "For most projects, however, the XP guideline of a ten minute build is perfectly within reason."
- Cost: flaky tests. Fowler: "Left uncontrolled, non-deterministic tests can completely destroy the value of an automated regression suite." and "Initially quarantine helps to reduce their damage to other tests, but you still have to fix them soon."
- Cost: an unbounded run can hang. Playwright: "Always set a global timeout in CI."
- The tip's rule that a quarantined test needs a named owner is NEEDS SOURCE. Fowler's page says to fix quarantined tests soon, but names no owner.
- The exact list of gates (bundle size, accessibility, end-to-end smoke) is NEEDS SOURCE. No opened page lists them.

**Likely follow-ups.**
1. *Why keep the pipeline short?* Fowler says: "The whole point of Continuous Integration is to provide rapid feedback." Source: [Martin Fowler, Continuous Integration](https://martinfowler.com/articles/continuousIntegration.html).
2. *What do I do with a flaky test?* Fowler says: "Initially quarantine helps to reduce their damage to other tests, but you still have to fix them soon." Source: [Martin Fowler, Eradicating Non-Determinism in Tests](https://martinfowler.com/articles/nonDeterminism.html).
3. *How do I avoid running everything on every pull request?* Nx says: "nx affected selects and runs only the tasks that need to run for the given changes." Source: [Nx, Run Only Tasks Affected by a PR](https://nx.dev/ci/features/affected).

**Sources**
- https://martinfowler.com/articles/continuousIntegration.html (opened; title "Continuous Integration")
- https://martinfowler.com/articles/nonDeterminism.html (opened; title "Eradicating Non-Determinism in Tests")
- https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax (opened; title "Workflow syntax for GitHub Actions - GitHub Docs")
- https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching (opened; title "Dependency caching reference - GitHub Docs")
- https://nx.dev/ci/features/affected (opened; redirects to nx.dev/docs/features/ci-features/affected, title "Run Only Tasks Affected by a PR | Nx")
- https://playwright.dev/docs/ci (opened; title "Continuous Integration | Playwright")

---

## 16. Canary Releases

**Plain explanation.** A canary release sends a new version to a small part of your traffic first. Google's SRE Workbook defines it: "We define canarying as a partial and time-limited deployment of a change in a service and its evaluation." Martin Fowler describes the setup: "Similar to a BlueGreenDeployment, you start by deploying the new version of your software to a subset of your infrastructure, to which no users are routed." Vercel's version for web apps: "After you enable Rolling Releases, Vercel does not immediately serve new deployments to 100% of traffic."

**Say it to the interviewer.** "I release to a small share of users, compare the canary's error rate and Web Vitals with the current version for the same period, and only then widen. If the canary looks worse, I send the traffic back to the old version. I look at the canary group's own numbers, because a problem in a small group is hidden inside the overall average."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: limited damage and an easy way back. Fowler: "If you find any problems with the new version, the rollback strategy is simply to reroute users back to the old version until you have fixed the problem."
- Gain: a real production test. Fowler: "A benefit of using canary releases is the ability to do capacity testing of the new version in a production environment with a safe rollback strategy if issues are found."
- Gain: a comparison, not a guess. Google: "Canarying is effectively an A/B testing process."
- Gain: metrics side by side. Vercel: "You can leave your rolling release in this state for as long as you want, and Vercel shows you a breakdown of key metrics, such as Speed Insights, between the canary and current deployment."
- Cost: a small group dilutes the signal. Google's worked example shows a caption: "Error rate of canary deployment; because the canary population is a small subset of production, the overall error rate is reduced".
- Gain: automation is possible. Google: "We can now tune our deployment to automatically react based on the HTTP error rate by App Engine version."
- Pairing canaries with feature flags is the tip's advice. NEEDS SOURCE. Fowler's feature toggle article does say: "Toggles introduce complexity."

**Likely follow-ups.**
1. *How is a canary different from blue-green?* Fowler's canary page says the canary starts "by deploying the new version of your software to a subset of your infrastructure, to which no users are routed" and then users are moved over. Blue-green swaps two full environments: "At any time one of them, let's say blue for the example, is live." Source: [Martin Fowler, Canary Release](https://martinfowler.com/bliki/CanaryRelease.html) and [Martin Fowler, Blue Green Deployment](https://martinfowler.com/bliki/BlueGreenDeployment.html).
2. *What do I watch during a canary?* Google's worked example tracks error rate by version: "we can look at our key metric (HTTP response codes) by App Engine application version". For a frontend, Vercel shows "key metrics, such as Speed Insights, between the canary and current deployment." Source: [Google SRE Workbook, Canarying Releases](https://sre.google/workbook/canarying-releases/) and [Vercel, Rolling Releases](https://vercel.com/docs/rolling-releases).
3. *What makes it a canary and not a normal release?* Google defines it by two limits and an evaluation: "We define canarying as a partial and time-limited deployment of a change in a service and its evaluation." Source: [Google SRE Workbook, Canarying Releases](https://sre.google/workbook/canarying-releases/).

**Sources**
- https://martinfowler.com/bliki/CanaryRelease.html (opened; title "Canary Release")
- https://martinfowler.com/bliki/BlueGreenDeployment.html (opened; title "Blue Green Deployment")
- https://sre.google/workbook/canarying-releases/ (opened; title "Google SRE - Canary Release: Deployment Safety and Efficiency")
- https://vercel.com/docs/rolling-releases (opened; title "Rolling Releases")
- https://martinfowler.com/articles/feature-toggles.html (opened; title "Feature Toggles (aka Feature Flags)")

---

## 17. Rollbacks

**Plain explanation.** A rollback returns users to the last good version. Vercel describes the platform feature: "Vercel provides Instant Rollback as a way to quickly revert to a previous production deployment." Blue-green deployment gives the same ability by switching traffic back: "Blue-green deployment also gives you a rapid way to rollback - if anything goes wrong you switch the router back to your blue environment." A frontend has an extra problem, which Vercel calls version skew: "Version skew occurs when different versions of your application run on client and server, causing application errors and other unexpected behavior."

**Say it to the interviewer.** "Every deploy is a separate version I can switch back to in one step. The risky part is not the frontend but what it talks to, so API and database changes are made backward compatible, in an expand then contract order, so the old frontend still works after a rollback. Browser tabs that stay open from before the deploy keep working because the old assets stay available."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: speed. Vercel: "Vercel provides Instant Rollback as a way to quickly revert to a previous production deployment."
- Cost: configuration can be stale after a rollback. Vercel: "The configuration used for the rolled-back deployment may become stale".
- Cost: environment variable changes do not follow. Vercel: "Vercel won't update environment variables if you change them in the project settings and will roll back to a previous build".
- Gain: open tabs stay consistent with their own version. Vercel: "Users get the latest version on their next full-page navigation while their current page stays stable."
- Cost: backward compatibility takes more work. Fowler describes the order: "So first apply a database refactoring to change the schema to support both the new and old version of the application, deploy that, check everything is working fine so you have a rollback point, then deploy the new version of the application."
- The tip's advice that deploys should be immutable is NEEDS SOURCE as a rule. The opened pages treat each deployment as a restored version, but do not state immutability as a requirement.
- How long old assets should be kept is NEEDS SOURCE. Vercel has a threshold setting, but no opened page gives a recommended duration.

**Likely follow-ups.**
1. *What is version skew and why does a rollback make it worse?* Vercel says: "Version skew occurs when different versions of your application run on client and server, causing application errors and other unexpected behavior." Its example: "imagine your newest deployment modifies the data structure by adding a required field to a user's profile." Source: [Vercel, Skew Protection](https://vercel.com/docs/skew-protection).
2. *How do I make an API change safe to roll back?* Fowler describes parallel change: "Parallel change, also known as expand and contract, is a pattern to implement backward-incompatible changes to an interface in a safe manner, by breaking the change into three distinct phases: expand, migrate, and contract." Source: [Martin Fowler, Parallel Change](https://martinfowler.com/bliki/ParallelChange.html).
3. *What is the fastest way back?* Switching traffic. Fowler: "if anything goes wrong you switch the router back to your blue environment." Source: [Martin Fowler, Blue Green Deployment](https://martinfowler.com/bliki/BlueGreenDeployment.html).

**Sources**
- https://vercel.com/docs/instant-rollback (opened; title "Performing an Instant Rollback on a Deployment")
- https://vercel.com/docs/skew-protection (opened; title "Skew Protection")
- https://martinfowler.com/bliki/BlueGreenDeployment.html (opened; title "Blue Green Deployment")
- https://martinfowler.com/bliki/ParallelChange.html (opened; title "Parallel Change")

---

## 18. Source Maps

**Plain explanation.** A source map links the code the browser runs to the code you wrote. Mozilla's docs say: "A source map is a file that maps from the transformed source to the original source, enabling the browser to reconstruct the original source and present the reconstructed original in the debugger." The reason: "sources are often combined and minified to make delivering them from the server more efficient." The format is a standard: "This Ecma Standard defines the Source map format, used for mapping transpiled source code back to the original sources." One stated goal of the format is "Support server-side stack trace deobfuscation".

**Say it to the interviewer.** "I generate source maps in the production build and upload them to the error tracker during CI, tied to the release ID, so stack traces show the original file and line. If I do not want the public to read the source, I use hidden maps, which are built but not referenced from the shipped files, and I upload them privately."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: readable stack traces. Sentry: "To enable readable stack traces in your Sentry errors, you need to upload your source maps to Sentry."
- Gain: a hidden option exists. Vite: "'hidden' works like true except that the corresponding sourcemap comments in the bundled files are suppressed."
- Cost: they must match the release. Sentry: "releases are used for applying source maps to minified JavaScript to view original, untransformed source code."
- Cost: setup is part of the build. Sentry: "Note: Source maps are only generated and uploaded during production builds."
- Cost: a map is a second file per bundle. Vite: "If true, a separate sourcemap file will be created."
- The risk that public source maps expose sensitive source code is the tip's own warning. NEEDS SOURCE. The opened pages describe the hidden option but do not describe the risk.
- The browser finds a map through a comment in the file. Mozilla: "include a comment in the transformed file, that points to the source map".

**Likely follow-ups.**
1. *What is in a source map and who made the format?* The Ecma standard says: "This Ecma Standard defines the Source map format, used for mapping transpiled source code back to the original sources." Source: [Ecma-426, Source map format specification](https://tc39.es/ecma426/).
2. *How do I keep source maps private?* Vite documents the build option: "'hidden' works like true except that the corresponding sourcemap comments in the bundled files are suppressed." Sentry's upload guides cover the next step: "We provide guides on uploading source maps to Sentry for the most popular JavaScript build tools." Source: [Vite, Build Options](https://vite.dev/config/build-options.html) and [Sentry, Uploading Source Maps](https://docs.sentry.io/platforms/javascript/sourcemaps/uploading/).
3. *Why does the release ID have to match?* Sentry says: "Additionally, releases are used for applying source maps to minified JavaScript to view original, untransformed source code." Source: [Sentry, Releases and Health](https://docs.sentry.io/platforms/javascript/configuration/releases/).

**Sources**
- https://firefox-source-docs.mozilla.org/devtools-user/debugger/how_to/use_a_source_map/index.html (opened; title "Use a source map" in the Firefox Source Docs)
- https://tc39.es/ecma426/ (opened; title "Source map format specification")
- https://vite.dev/config/build-options.html (opened; title "Build Options | Vite")
- https://docs.sentry.io/platforms/javascript/sourcemaps/ (opened; title "Source Maps | Sentry for JavaScript")
- https://docs.sentry.io/platforms/javascript/sourcemaps/uploading/ (opened; title "Uploading Source Maps | Sentry for JavaScript")
- https://docs.sentry.io/platforms/javascript/configuration/releases/ (opened; title "Releases & Health | Sentry for JavaScript")

---

## 19. Alerting

**Plain explanation.** Alerting tells a person when something needs action. Google's SRE book says what a monitoring system must answer: "Your monitoring system should address two questions: what’s broken, and why?" Grafana's guidance is to alert on the first: "The best practice of alerting is to alert on symptoms rather than causes, so alerting should be done on RED dashboards." The SRE Workbook ties alerts to objectives: "Your goal is to be notified for a significant event: an event that consumes a large fraction of the error budget."

**Say it to the interviewer.** "I alert on what users feel, such as an error-rate spike or a Web Vitals regression, and not on every internal metric. Each alert has an owner and a clear action, and before I add one I ask whether it is urgent and actionable. Alerts that nobody acts on get removed or turned into tickets, because too many alerts make people ignore all of them."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: a test for each alert. SRE book: "Does this rule detect an otherwise undetected condition that is urgent, actionable, and actively or imminently user-visible?"
- Cost: too many pages cause fatigue. SRE book: "I can only react with a sense of urgency a few times a day before I become fatigued."
- Cost: routine pages are a warning sign. SRE book: "Pages with rote, algorithmic responses should be a red flag."
- Gain: a way to measure alert quality. SRE Workbook: "Precision The proportion of events detected that were significant." and "Recall The proportion of significant events detected."
- Gain: routing. Sentry: "Send a notification to your team's Slack channel when a new issue is created."
- Gain: dashboards behind alerts. Grafana: "Most dashboards should be linked to by alerts."
- Including runbook links in alerts is the tip's advice. NEEDS SOURCE. The opened SRE pages mention playbook-style responses only as a warning about routine pages.
- Routing by owner as a rule is NEEDS SOURCE beyond the Sentry example above.

**Likely follow-ups.**
1. *Why alert on symptoms and not causes?* The SRE book says: "Your monitoring system should address two questions: what’s broken, and why?" Grafana says: "RED reports on user experience and is more likely to report symptoms of problems." Source: [Google SRE book, Monitoring Distributed Systems](https://sre.google/sre-book/monitoring-distributed-systems/) and [Grafana, Dashboard best practices](https://grafana.com/docs/grafana/latest/dashboards/build-dashboards/best-practices/).
2. *How do I avoid alert fatigue?* The SRE book says: "Every time the pager goes off, I should be able to react with a sense of urgency." and "I can only react with a sense of urgency a few times a day before I become fatigued." Source: [Google SRE book, Monitoring Distributed Systems](https://sre.google/sre-book/monitoring-distributed-systems/).
3. *What is an SLO-based alert?* The SRE Workbook says: "This chapter explains how to turn your SLOs into actionable alerts on significant events." Source: [Google SRE Workbook, Alerting on SLOs](https://sre.google/workbook/alerting-on-slos/).

**Sources**
- https://sre.google/sre-book/monitoring-distributed-systems/ (opened; title as served "Google SRE: SRE Responsibilities and Management Frameworks"; the chapter text reads "Monitoring Distributed Systems")
- https://sre.google/workbook/alerting-on-slos/ (opened; title "Google SRE - Prometheus Alerting: Turn SLOs into Alerts")
- https://docs.sentry.io/product/monitors-and-alerts/alerts/ (opened; title "Alerts | Sentry Docs")
- https://grafana.com/docs/grafana/latest/dashboards/build-dashboards/best-practices/ (opened; title "Grafana dashboard best practices | Grafana documentation")

---

## 20. Dashboards

**Plain explanation.** A dashboard is a shared view of system health. Sentry describes its own: "Sentry's Dashboards provide you with a broad overview of your application’s health by allowing you to navigate through error and performance data across multiple projects." Grafana's best practices give a starting set of charts, the four golden signals: "According to the Google SRE handbook, if you can only measure four metrics of your user-facing system, focus on these four." For services, the RED method fits: "A well-designed RED dashboard is a proxy for user experience."

**Say it to the interviewer.** "One overview per team, with a few charts that drive decisions: error rate, Web Vitals at p75, API latency, the release in use and the key funnel step. Every chart marks deploys, so a change in the line can be tied to a release. I link the dashboard from the alerts that point at it and I keep it in version control."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: one place to look. Sentry: "Dashboards are made up of one or more widgets, and each widget visualizes one or more dataset."
- Gain: deploy markers. Grafana: "Annotations provide a way to mark points on a visualization with rich events." and "They are visualized as vertical lines and icons on all graph panels."
- Gain: less sprawl. Grafana: "Prevent sprawl by using template variables."
- Gain: dashboards behind alerts. Grafana: "Most dashboards should be linked to by alerts."
- Cost: a chart that is not tied to a decision is clutter. This is the author's view. NEEDS SOURCE.
- Choosing one overview board per team with only a few charts is the tip's advice. NEEDS SOURCE. Grafana's best practices page lists maturity levels and methods, but no opened passage sets a number of charts.
- Release adoption and funnel conversion as dashboard content are the tip's list. NEEDS SOURCE for those two.

**Likely follow-ups.**
1. *Which metrics go on the first dashboard?* Grafana says: "According to the Google SRE handbook, if you can only measure four metrics of your user-facing system, focus on these four." For services it names rate, errors and duration: "Rate - Requests per second Errors - Number of requests that are failing Duration - Amount of time these requests take, distribution of latency measurements". Source: [Grafana, Dashboard best practices](https://grafana.com/docs/grafana/latest/dashboards/build-dashboards/best-practices/).
2. *How do I show when a release went out?* Grafana says: "Annotations provide a way to mark points on a visualization with rich events." Source: [Grafana, Annotate visualizations](https://grafana.com/docs/grafana/latest/dashboards/build-dashboards/annotate-visualizations/).
3. *Can a dashboard cover frontend health?* Sentry says its curated views give "a high-level overview of your application's health with widgets for Web Vitals, queries, outbound API requests, session health, and more." Source: [Sentry, Dashboards](https://docs.sentry.io/product/dashboards/).

**Sources**
- https://grafana.com/docs/grafana/latest/dashboards/build-dashboards/best-practices/ (opened; title "Grafana dashboard best practices | Grafana documentation")
- https://grafana.com/docs/grafana/latest/dashboards/build-dashboards/annotate-visualizations/ (opened; title "Annotate visualizations | Grafana documentation")
- https://docs.sentry.io/product/dashboards/ (opened; title "Dashboards | Sentry Docs")

---

## Source gaps

- docs.pact.io/faq/convinced returned HTTP 404. The GitHub understanding-actions page and the cache-dependencies how-to page returned HTTP 404.
- Not verified, all tagged NEEDS SOURCE: which journeys count as critical, and the no-sleeps rule (topic 11); none for Playwright beyond the quotes above (topic 12); stabilising fonts, dates and data, and reviewing diffs per component as a rule (topic 13); what a contract does not cover, and schema validation in CI (topic 14); a named owner for quarantined tests, and the exact list of CI gates (topic 15); pairing canaries with feature flags (topic 16); immutable deploys as a rule, and how long old assets should stay (topic 17); the exposure risk of public source maps (topic 18); runbook links and routing by owner as a rule (topic 19); clutter, a number of charts per board, release adoption and funnel conversion on a dashboard (topic 20).
- No real-world example was verified for any of topics 11 to 20. Each says "No public example verified yet."
- Some pages carry a "Last updated" date that is later than common knowledge (for example Sentry pages dated late 2026). They were quoted as served on the day they were opened.

**NEEDS SOURCE count:** 17 claim lines in the topic bodies (topic 11: 2, 12: 0, 13: 2, 14: 2, 15: 2, 16: 1, 17: 2, 18: 1, 19: 2, 20: 3). The grep count over the whole file is 20, which also includes the status line and the Source gaps lines.
