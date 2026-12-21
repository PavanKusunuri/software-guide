# Session 10: Architecture topics 11–20

Status: drafted. WebFetch is not available in this session, so every source was opened with curl through the session proxy. The text of each page was checked by a script, and every quote below was found word for word in the page text (backticks, curly quotes and dashes were normalised before the check). Where a claim could not be tied to an opened page, it is tagged NEEDS SOURCE.

Real-world examples: verified for topics 13, 14, 19 and 20. Topic 19 uses Google's monorepo, already verified in topic 4 of session 9. Topics 11, 12, 15, 16, 17 and 18 say "No public example verified yet." No example was invented.

Sources that could not be reached: web.dev's performance budgets article loaded only its navigation, so it was not quoted. The Nx enforce-module-boundaries page loaded only its navigation, so only its section names are cited. The eslint-plugin-boundaries README returned HTTP 403. A search for feature-flag internals returned mostly vendor pages, so none is cited beyond Optimizely's own post.

Gaps are listed in Source gaps.

---

## 11. Shared Libraries

**Plain explanation.** A shared library is a package that several apps depend on. Semantic Versioning tells consumers what an upgrade means. Its summary begins "Given a version number MAJOR.MINOR.PATCH, increment the:" and then lists three rules: "MAJOR version when you make incompatible API changes", "MINOR version when you add functionality in a backward compatible manner" and "PATCH version when you make backward compatible bug fixes".

**Say it to the interviewer.** "I publish the library with semantic versioning, so a major bump is a warning that consumers must change code. I keep it small and light on dependencies, and I wait until two or three real apps need the code before I extract it. Then I publish a changelog so each release is easy to read."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: consumers can judge risk from the version number. The semver rules above are the source.
- Cost: a breaking change means a major version and a migration for every consumer. This follows from the MAJOR rule above.
- Waiting for two or three real users before sharing is advice from the tip. NEEDS SOURCE.
- Keeping the package dependency-light, avoiding a "utils" dumping ground and publishing a changelog are advice from the tip. NEEDS SOURCE.

**Likely follow-ups.**
1. *What does a major version mean?* Semver: "MAJOR version when you make incompatible API changes". Source: [Semantic Versioning 2.0.0](https://semver.org/).
2. *What does a minor version mean?* Semver: "MINOR version when you add functionality in a backward compatible manner". Source: [Semantic Versioning 2.0.0](https://semver.org/).
3. *What does a patch change?* Semver: "PATCH version when you make backward compatible bug fixes". Source: [Semantic Versioning 2.0.0](https://semver.org/).

**Sources**
- https://semver.org/ (opened; title "Semantic Versioning 2.0.0 | Semantic Versioning")

---

## 12. Theming

**Plain explanation.** Theming changes how the UI looks without touching the components. CSS custom properties make this possible. MDN says: "Custom properties (sometimes referred to as CSS variables or cascading variables) are entities defined by CSS authors that represent specific values to be reused". The browser can also report the user's preference. MDN on prefers-color-scheme: "The prefers-color-scheme CSS media feature is used to detect if a user has requested light or dark color themes." It adds: "A user indicates their preference through an operating system setting (e.g., light or dark mode) or a user agent setting."

**Say it to the interviewer.** "Components use semantic tokens, such as a surface colour, rather than raw colour values. A theme is just a different set of token values. I respect the user's operating-system setting with prefers-color-scheme, and I load the saved choice before first paint so the page does not flash."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: one token change restyles the whole app. The custom-properties definition above is the source.
- Gain: the theme can follow the user's system setting. MDN's prefers-color-scheme quote above is the source.
- Cost: a flash of the wrong theme on load. NEEDS SOURCE: the tip names this risk, and no opened page covers it.
- Naming tokens by purpose (for example, a surface colour) rather than by raw value is advice from the tip. NEEDS SOURCE.

**Likely follow-ups.**
1. *What are CSS custom properties?* MDN: "Custom properties (sometimes referred to as CSS variables or cascading variables) are entities defined by CSS authors that represent specific values to be reused". Source: [MDN, Using CSS custom properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties).
2. *How do I detect dark mode?* MDN: "The prefers-color-scheme CSS media feature is used to detect if a user has requested light or dark color themes." Source: [MDN, prefers-color-scheme](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-color-scheme).
3. *Where does the preference come from?* MDN: "A user indicates their preference through an operating system setting (e.g., light or dark mode) or a user agent setting." Source: [MDN, prefers-color-scheme](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-color-scheme).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties (opened; title "Using CSS custom properties (variables) - CSS | MDN")
- https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-color-scheme (opened; title "prefers-color-scheme CSS media feature - CSS | MDN")

---

## 13. Feature Flags

**Plain explanation.** A feature flag is a switch that turns a feature on or off without a deploy. Martin Fowler's article describes release toggles: "Release Toggles allow incomplete and un-tested codepaths to be shipped to production as latent code which may never be turned on." Flags let teams ship code that is not yet on, roll it out gradually and turn it off quickly.

**Say it to the interviewer.** "A flag separates deploy from release. I can ship the code dark, turn it on for a small group, watch the metrics, and roll it out in steps. If something breaks, a kill switch turns it off in seconds without a deploy. Once a flag is no longer needed, I remove it."

**Real-world example.** Optimizely, writing about its own team. Its post says: "We use feature flags to run canary tests for gradual, data-informed rollouts that turn risky releases into safe, scalable launches." It also says: "we can disable problematic ones instantly through our feature flag dashboard." This is a vendor describing its own internal use, so it is the company's account of its practice. Source: [Optimizely, Flags on flags: How Optimizely uses feature flags](https://www.optimizely.com/insights/blog/how-optimizely-uses-feature-flags/).

**Trade-offs.**
- Gain: code can ship before it is on. Fowler's sentence above is the source.
- Gain: a bad feature can be disabled without a deploy. Optimizely's "disable problematic ones instantly" sentence is the source.
- Cost: stale flags become technical debt. NEEDS SOURCE: the tip says this, and no opened page makes the claim.
- Cost: long-lived toggles need their own handling. NEEDS SOURCE.

**Likely follow-ups.**
1. *What is a release toggle?* Fowler: "Release Toggles allow incomplete and un-tested codepaths to be shipped to production as latent code which may never be turned on." Source: [Martin Fowler, Feature Toggles (aka Feature Flags)](https://martinfowler.com/articles/feature-toggles.html).
2. *How do teams roll a feature out safely?* Optimizely: "We use feature flags to run canary tests for gradual, data-informed rollouts that turn risky releases into safe, scalable launches." Source: [Optimizely, Flags on flags](https://www.optimizely.com/insights/blog/how-optimizely-uses-feature-flags/).
3. *What happens when a feature misbehaves?* Optimizely: "we can disable problematic ones instantly through our feature flag dashboard." Source: [Optimizely, Flags on flags](https://www.optimizely.com/insights/blog/how-optimizely-uses-feature-flags/).

**Sources**
- https://martinfowler.com/articles/feature-toggles.html (opened; title "Feature Toggles (aka Feature Flags)")
- https://www.optimizely.com/insights/blog/how-optimizely-uses-feature-flags/ (opened; title "Flags on flags: How Optimizely uses feature flags")

---

## 14. Config-Driven UI

**Plain explanation.** Server-driven UI means the server describes a screen as data, and the app renders it. Careem's engineering post describes its framework this way: "With AppEngine, our Server-Driven UI (SDUI) framework, we have transformed how we build, deploy, and scale new app experiences". The company says that before this, "Weeks of planning across Marketing, Product, Product Ops, and Engineering" were needed to change discovery screens.

**Say it to the interviewer.** "The backend describes each screen as a typed schema: components and their props. The app knows how to render each component, so a campaign can change the layout without an app release. I keep the schema small and validate every payload, so a bad one fails in a safe state."

**Real-world example.** Careem, whose app covers several services that its engineering site lists as Food, DineOut, Pay, Bike and Quik. Its post, dated March 22, 2025, describes AppEngine. It says that "No engineering intervention is needed" for a campaign, and that "campaigns, promotions, and experiences can be launched in hours instead of weeks." Source: [Careem Engineering, How server-driven UI is revolutionizing mobile app experiences](https://engineering.careem.com/posts/app-engine-server-driven-ui).

**Trade-offs.**
- Gain: content and layout change without a release. Careem: "campaigns, promotions, and experiences can be launched in hours instead of weeks."
- Cost: the schema becomes a small language that must be maintained. NEEDS SOURCE: the tip says this, and no opened page makes the claim.
- The risk of building a worse programming language than the one you started with is advice from the tip. NEEDS SOURCE.

**Likely follow-ups.**
1. *What is server-driven UI?* Careem's definition: "With AppEngine, our Server-Driven UI (SDUI) framework, we have transformed how we build, deploy, and scale new app experiences". Source: [Careem Engineering](https://engineering.careem.com/posts/app-engine-server-driven-ui).
2. *Why did Careem need it?* Its post says the company needs "to move fast to react to customer behaviour during different times of the year, such as Ramadan". Source: [Careem Engineering](https://engineering.careem.com/posts/app-engine-server-driven-ui).
3. *Who makes the change?* The post describes "a self-serve authoring tool" with "No engineering intervention is needed". Source: [Careem Engineering](https://engineering.careem.com/posts/app-engine-server-driven-ui).

**Sources**
- https://engineering.careem.com/posts/app-engine-server-driven-ui (opened; title "How server-driven UI is revolutionizing mobile app experiences"; dated March 22, 2025)

---

## 15. Separation of Concerns

**Plain explanation.** Separation of concerns means dividing a problem into parts that can be handled on their own. Wikipedia's article describes it this way: a complex problem "should be divided into distinct "concerns"" that "can be analyzed, addressed or managed individually, even when they belong to the same system". In an app, the usual concerns are UI, business rules, data access and side effects.

**Say it to the interviewer.** "I keep UI, business rules, data fetching and side effects in separate places, so each can change and be tested alone. Components stay thin. Hooks or services hold the logic. A mapper turns API shapes into the shapes the view needs, so the view does not depend on the API's format."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: each part can be tested and changed alone. Wikipedia's definition above describes the goal. The Clean Architecture article below states the testing benefit for business rules.
- Cost: more layers and more indirection to follow. NEEDS SOURCE: a general cost, not stated in an opened page.
- Moving logic into hooks and keeping components thin are advice from the tip. NEEDS SOURCE.

**Likely follow-ups.**
1. *What is the goal?* Wikipedia: a complex problem "should be divided into distinct "concerns"" that "can be analyzed, addressed or managed individually". Source: [Wikipedia, Separation of concerns](https://en.wikipedia.org/wiki/Separation_of_concerns).
2. *Can concerns be separated in more than one way?* Wikipedia says separation "can be achieved in several ways", including by "module boundary (modularity)". Source: [Wikipedia, Separation of concerns](https://en.wikipedia.org/wiki/Separation_of_concerns).
3. *What does a clean split buy?* Uncle Bob's article says business rules "can be tested without the UI, Database, Web Server, or any other external element." Source: [Robert C. Martin, The Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html).

**Sources**
- https://en.wikipedia.org/wiki/Separation_of_concerns (opened; title "Separation of concerns - Wikipedia")
- https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html (opened; title "Clean Coder Blog")

---

## 16. Clean Architecture

**Plain explanation.** Clean Architecture puts business rules at the centre and keeps frameworks, databases and the UI on the outside. Robert C. Martin states the rule that makes it work: "The overriding rule that makes this architecture work is The Dependency Rule. This rule says that source code dependencies can only point inwards." He calls the inner circles policies and the outer circles mechanisms.

**Say it to the interviewer.** "Business rules sit at the centre and know nothing about React, HTTP or the database. The UI and the data adapters depend on the rules, never the reverse. That pays off for a long-lived, complex domain. For a simple CRUD app, the layers cost more than they give back."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: business rules can be tested alone. Martin: "The business rules can be tested without the UI, Database, Web Server, or any other external element."
- Gain: the UI can change without changing the rest. Martin lists "Independent of UI" as a property of the architecture.
- Cost: more layers for a simple app. The claim that it is over-engineering for simple CRUD apps is advice from the tip. NEEDS SOURCE.

**Likely follow-ups.**
1. *What is the dependency rule?* Martin: "This rule says that source code dependencies can only point inwards." Source: [Robert C. Martin, The Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html).
2. *What sits in the centre?* Martin: "The inner circles are policies." Source: [Robert C. Martin, The Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html).
3. *Does the architecture depend on a framework?* Martin lists "Independent of Frameworks" and says it allows you "to use such frameworks as tools, rather than having to cram your system into their limited constraints." Source: [Robert C. Martin, The Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html).

**Sources**
- https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html (opened; title "Clean Coder Blog"; the article is titled "The Clean Architecture")

---

## 17. Code Ownership

**Plain explanation.** Code ownership means every module has a team that answers for it. GitHub's CODEOWNERS feature records that: "You can use a CODEOWNERS file to define individuals or teams that are responsible for code in a repository." GitHub also says code owners "are automatically requested for review when someone opens a pull request that modifies code that they own."

**Say it to the interviewer.** "I put a CODEOWNERS file in the repository, so a pull request that touches a team's code asks that team for review automatically. The owners are also the people who get paged when that code breaks, so ownership is tied to on-call as well as to review."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: reviews reach the right people automatically. GitHub's sentence above is the source.
- Cost: owners can become a review bottleneck. NEEDS SOURCE: a general cost, not stated in an opened page.
- Linking owners to on-call and review turnaround targets is advice from the tip. NEEDS SOURCE.

**Likely follow-ups.**
1. *What does CODEOWNERS record?* GitHub: "You can use a CODEOWNERS file to define individuals or teams that are responsible for code in a repository." Source: [GitHub Docs, About code owners](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners).
2. *Does it route reviews?* GitHub: "Code owners are automatically requested for review when someone opens a pull request that modifies code that they own." Source: [GitHub Docs, About code owners](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners).
3. *Can a team own a path, or only a person?* GitHub's definition includes "individuals or teams". Source: [GitHub Docs, About code owners](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners).

**Sources**
- https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners (opened; title "About code owners - GitHub Docs")

---

## 18. Dependency Boundaries

**Plain explanation.** Dependency boundaries are rules about who may import whom. The clearest rule in the architecture sources is Martin's: "This rule says that source code dependencies can only point inwards." Feature-Sliced Design adds that a public API "acts as a gate, only allowing access to certain objects, and only through that public API." Tools can check these rules. Nx's documentation includes a section called "Enforce module boundaries", with a sub-section "Ban dependencies with tags".

**Say it to the interviewer.** "I write the import rules down and enforce them in continuous integration with a lint or graph tool. The UI may import the domain, but the domain may not import the UI, and one feature may not reach into another feature's internals. A cycle or a forbidden import then fails the build instead of reaching review."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: rules are checked by a tool, not by memory. Nx documents this as "Enforce module boundaries". The section was not read, so this shows only that the feature exists.
- Cost: the rules need setup and upkeep. NEEDS SOURCE: a general cost, not stated in an opened page.
- Naming eslint-plugin-boundaries, Nx and dependency-cruiser as checks, and calling cycles a problem to prevent, are advice from the tip. NEEDS SOURCE for the tool-specific claims.

**Likely follow-ups.**
1. *Which way should imports point?* Martin: "This rule says that source code dependencies can only point inwards." Source: [Robert C. Martin, The Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html).
2. *How does a module hide its internals?* The public API "acts as a gate, only allowing access to certain objects, and only through that public API." Source: [Feature-Sliced Design, Public API](https://feature-sliced.design/docs/reference/public-api).
3. *Is there a tool for this?* Nx's documentation has a page, "Enforce module boundaries", with a section "Ban dependencies with tags". Source: [Nx, Enforce Module Boundaries](https://nx.dev/docs/features/enforce-module-boundaries). The section body was not read.

**Sources**
- https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html (opened; title "Clean Coder Blog")
- https://feature-sliced.design/docs/reference/public-api (opened; title "Public API | Feature-Sliced Design")
- https://nx.dev/docs/features/enforce-module-boundaries (opened; title "Enforce Module Boundaries | Nx"; navigation only)

---

## 19. Scalability

**Plain explanation.** Scaling a frontend means handling more code, more teams and more traffic. Build speed is one limit. Turborepo describes caching this way: "Turborepo uses caching to speed up builds, ensuring you never do the same work twice." It restores results "using a fingerprint from the first time the task ran". At the largest scale, Google's monolithic repository "provides a common source of truth for tens of thousands of developers around the world."

**Say it to the interviewer.** "To scale, I invest in build caching so unchanged work is skipped, in codemods for large migrations, and in strong typing so changes are safe. Build speed decides how many teams can work in one codebase, so I measure it."

**Real-world example.** Google's monolithic repository, as described in its publication page. This is the same source as topic 4 of session 9. Its abstract says the repository serves "tens of thousands of developers around the world." Source: [Google Research, Why Google Stores Billions of Lines of Code in a Single Repository](https://research.google/pubs/why-google-stores-billions-of-lines-of-code-in-a-single-repository/).

**Trade-offs.**
- Gain: caching avoids repeated work. The Turborepo sentence above is the source.
- Cost: the tooling needs its own maintenance. NEEDS SOURCE.
- The point that bottlenecks are often people and process rather than technology is advice from the tip. NEEDS SOURCE.
- Codemods and strong typing are advice from the tip. NEEDS SOURCE.

**Likely follow-ups.**
1. *How does a cache know a task can be skipped?* Turborepo: it restores results "using a fingerprint from the first time the task ran." Source: [Turborepo, Caching](https://turborepo.com/docs/crafting-your-repository/caching).
2. *Does this approach work at very large scale?* Google's publication page: its repository "provides a common source of truth for tens of thousands of developers around the world." Source: [Google Research](https://research.google/pubs/why-google-stores-billions-of-lines-of-code-in-a-single-repository/).
3. *What does caching promise?* Turborepo: "Turborepo uses caching to speed up builds, ensuring you never do the same work twice." Source: [Turborepo, Caching](https://turborepo.com/docs/crafting-your-repository/caching).

**Sources**
- https://turborepo.com/docs/crafting-your-repository/caching (opened; title "Caching")
- https://research.google/pubs/why-google-stores-billions-of-lines-of-code-in-a-single-repository/ (opened; abstract only)

---

## 20. Documentation

**Plain explanation.** An architecture decision record, or ADR, records one decision. Michael Nygard, who introduced the idea, writes: "An architecture decision record is a short text file in a format similar to an Alexandrian pattern." A decision may be "proposed" or "accepted". AWS's guidance on the ADR process says: "When the team accepts an ADR, it becomes immutable. If new insights require a different decision, the team proposes a new ADR. When the team accepts the new ADR, it supersedes the previous ADR."

**Say it to the interviewer.** "I keep ADRs in the repository next to the code. Each one records the context, the decision and why, including the options we rejected. Once accepted, a record is not rewritten. If the decision changes, a new record supersedes the old one, so the history stays visible."

**Real-world example.** AWS Prescriptive Guidance, which publishes its own ADR process. It says that "ADRs and the decision log they create represent decisions made by the team and provide a history of all decisions." Source: [AWS Prescriptive Guidance, Architectural decision record process](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html).

**Trade-offs.**
- Gain: a history of why decisions were made. AWS: "ADRs and the decision log they create represent decisions made by the team and provide a history of all decisions."
- Cost: records need upkeep, and an accepted record is never edited. The immutability rule above is the source for the second part.
- Writing "why, not just how" and documenting decisions you nearly reversed are advice from the tip. NEEDS SOURCE.
- Keeping docs next to code and reviewing them in pull requests is advice from the tip. NEEDS SOURCE.

**Likely follow-ups.**
1. *What is an ADR?* Nygard: "An architecture decision record is a short text file in a format similar to an Alexandrian pattern." Source: [Michael Nygard, Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions).
2. *What happens when a decision changes?* AWS: "If new insights require a different decision, the team proposes a new ADR. When the team accepts the new ADR, it supersedes the previous ADR." Source: [AWS Prescriptive Guidance, Architectural decision record process](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html).
3. *What statuses does a record have?* Nygard: a decision may be "proposed" if the project stakeholders haven't agreed with it yet, or "accepted" once it is agreed. Source: [Michael Nygard, Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions).

**Sources**
- https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions (opened; title "Documenting Architecture Decisions")
- https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html (opened; title "Architectural decision record process - AWS Prescriptive Guidance")

---

## Source gaps

- web.dev's "Performance budgets 101" loaded only its navigation, so the scalability section does not cite it.
- The Nx enforce-module-boundaries page loaded only its navigation. Its section names are cited, and its body is not.
- The eslint-plugin-boundaries README returned HTTP 403, so the tool claims in topic 18 are tagged NEEDS SOURCE.
- Not verified: the shared-library waiting rule and changelog advice, the flash-of-theme risk, stale-flag debt, the over-engineering claim for CRUD apps, the schema-language risk in config-driven UI, the separation-of-concerns cost, the CODEOWNERS bottleneck, the dependency-tool claims, the build-tool maintenance cost, the people-and-process claim, and the ADR documentation advice. All are tagged NEEDS SOURCE.
- No public company example was found for topics 11, 12, 15, 16, 17 and 18.
