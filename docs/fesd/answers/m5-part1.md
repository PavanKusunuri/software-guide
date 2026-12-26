# Session 9: Architecture topics 1–10

Status: drafted. WebFetch is not available in this session, so every source was opened with curl through the session proxy. The text of each page was checked by a script, and every quote below was found word for word in the page text (backticks, curly quotes and dashes were normalised before the check). Where a claim could not be tied to an opened page, it is tagged NEEDS SOURCE.

Real-world examples: verified for topics 2, 4, 6 and 10. Topic 5 points to the Zalando example in topic 6, which is the closest verified case. Topics 1, 3, 7, 8 and 9 say "No public example verified yet." No example was invented.

Sources that could not be reached: blog.developer.adobe.com returned HTTP 403 (Cloudflare) and was not used. The VS Code Extension Host page returned only navigation text, so it was not used. github.com/javierbrea/eslint-plugin-boundaries returned HTTP 403, so the eslint-plugin-boundaries README was not used. developer.mozilla.org's reduced-motion guide was not needed for this session.

Gaps are listed in Source gaps.

---

## 1. Component Design

**Plain explanation.** A component is a small, focused piece of UI with clear inputs (props). React's own guide breaks a screen into a hierarchy of components, under the heading "Break the UI into a component hierarchy". When a component needs a lot of its own markup from its parent, React suggests composition: "Often, it indicates that you should split your components and pass children as JSX."

**Say it to the interviewer.** "I keep components small and give each one clear props. When a screen needs a custom shape, I pass children or nested components rather than adding a long list of configuration props. If one component is doing too many jobs, I split it. Logic that fetches or transforms data can live in hooks, so the visual component stays simple."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: composition lets the caller decide the structure. React's guide says that nesting your own components works the same way as nesting built-in tags: "Sometimes you'll want to nest your own components the same way:"
- Cost: more small pieces means more files and more indirection. NEEDS SOURCE: this is a general cost, and no opened page states it.
- The threshold of "15 props" as a sign to split is advice from the tip. NEEDS SOURCE.
- Separating presentation from container logic with hooks is advice from the tip. NEEDS SOURCE.

**Likely follow-ups.**
1. *How do I decide where to split a UI?* React: "Start by drawing boxes around every component and subcomponent in the mockup and naming them." Source: [React, Thinking in React](https://react.dev/learn/thinking-in-react).
2. *When should I pass JSX as children instead of props?* React: "Often, it indicates that you should split your components and pass children as JSX." Source: [React, Passing Props to a Component](https://react.dev/learn/passing-props-to-a-component).
3. *Can a component nest my own components, not just built-in tags?* React: "Sometimes you'll want to nest your own components the same way:" Source: [React, Passing Props to a Component](https://react.dev/learn/passing-props-to-a-component).

**Sources**
- https://react.dev/learn/thinking-in-react (opened; title "Thinking in React - React")
- https://react.dev/learn/passing-props-to-a-component (opened; title "Passing Props to a Component - React"; the Passing JSX as children section)

---

## 2. Design Systems

**Plain explanation.** A design system is a shared set of building blocks that give every product the same look and behaviour. Storybook is a tool that documents components in isolation, which helps a design system stay usable. Storybook's page says: "Build UIs in isolation" and: "Storybook is packaged as a small, development-only, workshop that lives alongside your app." GitHub's design system, Primer, describes itself as "The design system for GitHub".

**Say it to the interviewer.** "I'd start with tokens such as colour and spacing, plus a small set of core components. I'd document them in Storybook so teams can see each variant, and I'd version the library, because consumers depend on it. I'd treat the system as a product with its own users, not as a folder of shared files."

**Real-world example.** GitHub's Primer. The Primer homepage says: "The design system for GitHub" and "Build UI at GitHub with Primer Product UI". This is a production design system used by GitHub's own product teams. Source: [Primer](https://primer.style/).

**Trade-offs.**
- Gain: components can be built and checked in isolation. Storybook: "You can render a specific variation in isolation by passing in props, mocking data, or faking events."
- Cost: a shared system needs upkeep and owners. NEEDS SOURCE: the tip names this cost, and no opened page covers it.
- The advice to start with tokens and about 10 core components is from the tip. NEEDS SOURCE.

**Likely follow-ups.**
1. *What does Storybook actually do?* Storybook: "Build UIs in isolation". Source: [Storybook, Why Storybook?](https://storybook.js.org/docs/get-started/why-storybook).
2. *How do I show a component state without running the whole app?* Storybook: "You can render a specific variation in isolation by passing in props, mocking data, or faking events." Source: [Storybook, Why Storybook?](https://storybook.js.org/docs/get-started/why-storybook).
3. *Is there a real design system I can compare with?* Primer describes itself as "The design system for GitHub". Source: [Primer](https://primer.style/).

**Sources**
- https://storybook.js.org/docs/get-started/why-storybook (opened; title "Why Storybook? | Storybook docs")
- https://primer.style/ (opened; title "Primer"; short homepage, quotes come from the top navigation and intro)

---

## 3. Atomic Design

**Plain explanation.** Brad Frost's Atomic Design is a vocabulary for interface parts: atoms, molecules, organisms, templates and pages. Frost borrows the idea from chemistry. "Atoms are the basic building blocks of all matter." "Molecules are groups of two or more atoms held together by chemical bonds." "Organisms are assemblies of molecules functioning together as a unit."

**Say it to the interviewer.** "Atomic design is useful vocabulary. A button is an atom, a search field made of a button and an input is a molecule, and a header is an organism. I use the words to talk about the UI. I don't force the folder layout to match them, because real projects often group by feature."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: shared words for parts of the UI. Frost's chapter is titled "Atoms, molecules, organisms, templates, and pages".
- Cost: a rigid folder rule can work against how teams really build. NEEDS SOURCE: the tip says real projects often group by feature, and no opened page makes that claim.
- Frost's definitions use chemistry, so the analogy does not give a rule for where code lives. This is our reading, not a sourced claim.

**Likely follow-ups.**
1. *What is an atom in this method?* Frost: "Atoms are the basic building blocks of all matter." Source: [Brad Frost, Atomic Design Methodology](https://atomicdesign.bradfrost.com/chapter-2/).
2. *How do molecules differ from atoms?* Frost: "Molecules are groups of two or more atoms held together by chemical bonds." Source: [Brad Frost, Atomic Design Methodology](https://atomicdesign.bradfrost.com/chapter-2/).
3. *What is an organism?* Frost: "Organisms are assemblies of molecules functioning together as a unit." Source: [Brad Frost, Atomic Design Methodology](https://atomicdesign.bradfrost.com/chapter-2/).

**Sources**
- https://atomicdesign.bradfrost.com/chapter-2/ (opened; title "Atomic Design Methodology | Atomic Design by Brad Frost"; chapter 2 of the book)

---

## 4. Monorepos

**Plain explanation.** A monorepo keeps several apps and packages in one repository. pnpm's workspace page says: "pnpm has built-in support for monorepositories" (the page then lists the other names for this kind of repository). Its workspace guide adds: "You can create a workspace to unite multiple projects inside a single repository." Build tools then have to avoid repeating work. Turborepo's documentation says: "Turborepo uses caching to speed up builds, ensuring you never do the same work twice."

**Say it to the interviewer.** "A monorepo lets one change update several packages in a single pull request, and the tooling is shared. To keep it fast, I use build caching and run only the tasks affected by a change. Ownership must be clear, because everyone sees the same code."

**Real-world example.** Google. Its paper on the company's codebase, "Why Google Stores Billions of Lines of Code in a Single Repository", states in its abstract: "Google's monolithic repository provides a common source of truth for tens of thousands of developers around the world." Source: [Google Research publication page](https://research.google/pubs/why-google-stores-billions-of-lines-of-code-in-a-single-repository/). The abstract is the part that was opened. The full paper was not read.

**Trade-offs.**
- Gain: shared tooling and one place for shared code. pnpm: "pnpm has built-in support for monorepositories."
- Gain: caching avoids repeated work. Turborepo: "Turborepo uses caching to speed up builds, ensuring you never do the same work twice."
- Cost: a large repository needs clear ownership and scoped CI. NEEDS SOURCE: the tip says this, and no opened page covers the affected-only CI advice.

**Likely follow-ups.**
1. *What is a workspace?* pnpm: "You can create a workspace to unite multiple projects inside a single repository." Source: [pnpm, Workspace](https://pnpm.io/workspaces).
2. *Why does caching matter in a monorepo?* Turborepo: "Turborepo uses caching to speed up builds, ensuring you never do the same work twice." Source: [Turborepo, Caching](https://turborepo.com/docs/crafting-your-repository/caching).
3. *Does one repository scale to a large organisation?* Google's abstract describes its monolithic repository as "a common source of truth for tens of thousands of developers around the world." Source: [Google Research publication page](https://research.google/pubs/why-google-stores-billions-of-lines-of-code-in-a-single-repository/).

**Sources**
- https://pnpm.io/workspaces (opened; title "Workspace | pnpm")
- https://turborepo.com/docs/crafting-your-repository/caching (opened; title "Caching")
- https://research.google/pubs/why-google-stores-billions-of-lines-of-code-in-a-single-repository/ (opened; title "Why Google Stores Billions of Lines of Code in a Single Repository"; abstract only)

---

## 5. Micro Frontends

**Plain explanation.** Martin Fowler's article defines the style: "An architectural style where independently deliverable frontend applications are composed into a greater whole". Its main benefit is team independence: "As a higher-order benefit of decoupling both our codebases and our release cycles, we get a long way towards having fully independent teams, who can own a section of a product from ideation through to production and beyond."

**Say it to the interviewer.** "A micro frontend splits a large UI into pieces that separate teams build and deploy on their own, and the pieces are composed at build time, on the server or in the browser. I'd use it when team independence is worth the cost: duplicated dependencies, inconsistent UX and performance. For most teams, a well-structured single app is the better first step."

**Real-world example.** Zalando's modular portal, described in topic 6. Zalando writes: "Modularity was key to enabling independent feature development and deployment across teams." Source: [Zalando Engineering Blog, Building a Modular Portal with Webpack Module Federation](https://engineering.zalando.com/posts/2024/10/building-modular-portal-with-webpack-module-federation.html).

**Trade-offs.**
- Gain: teams release without waiting on each other. Fowler's sentence above is the source.
- Cost: dependencies drift between independently built pieces. Zalando: "With several teams working independently, version conflicts were a real concern."
- The tip lists duplicated dependencies, inconsistent UX and performance as costs. NEEDS SOURCE for the UX and performance costs.
- The advice that a modular monolith is usually better first is from the tip. NEEDS SOURCE.

**Likely follow-ups.**
1. *What is the definition?* Fowler: "An architectural style where independently deliverable frontend applications are composed into a greater whole". Source: [Martin Fowler, Micro Frontends](https://martinfowler.com/articles/micro-frontends.html).
2. *What does a team actually gain?* Fowler: "we get a long way towards having fully independent teams, who can own a section of a product from ideation through to production and beyond." Source: [Martin Fowler, Micro Frontends](https://martinfowler.com/articles/micro-frontends.html).
3. *What goes wrong in practice?* Zalando: "One of the significant challenges we encountered was managing shared dependencies across multiple federated modules." Source: [Zalando Engineering Blog](https://engineering.zalando.com/posts/2024/10/building-modular-portal-with-webpack-module-federation.html).

**Sources**
- https://martinfowler.com/articles/micro-frontends.html (opened; title "Micro Frontends")
- https://engineering.zalando.com/posts/2024/10/building-modular-portal-with-webpack-module-federation.html (opened; title "Building a Modular Portal with Webpack Module Federation")

---

## 6. Module Federation

**Plain explanation.** Module Federation is a build feature for webpack and Rspack. The project's homepage says: "Module Federation allows developers to share code between multiple projects in a decentralized way, making it easier to manage complex applications." One app can load code from another app at runtime, so the two can be built and released separately.

**Say it to the interviewer.** "Module Federation lets a host load a remote's code at runtime. I pin shared libraries, such as React, to one singleton version, and I plan a fallback for when a remote is down. Zalando used it to build a modular portal, where teams ship features on their own schedule."

**Real-world example.** Zalando's portal. Zalando writes: "We decided to use Webpack Module Federation while building a modular portal to address the challenges of scalability and development autonomy." Its post describes how the team used it to build the portal. Source: [Zalando Engineering Blog](https://engineering.zalando.com/posts/2024/10/building-modular-portal-with-webpack-module-federation.html).

**Trade-offs.**
- Gain: independent feature development and deployment. Zalando: "Modularity was key to enabling independent feature development and deployment across teams."
- Cost: shared dependencies can conflict. Zalando: "With several teams working independently, version conflicts were a real concern."
- Pinning shared singleton versions and planning fallbacks for remote failures are advice from the tip. NEEDS SOURCE.

**Likely follow-ups.**
1. *What problem does it solve?* The homepage: "Module Federation allows developers to share code between multiple projects in a decentralized way, making it easier to manage complex applications." Source: [Module Federation](https://module-federation.io/).
2. *How do teams handle shared libraries?* Zalando: "One of the significant challenges we encountered was managing shared dependencies across multiple federated modules." Source: [Zalando Engineering Blog](https://engineering.zalando.com/posts/2024/10/building-modular-portal-with-webpack-module-federation.html).
3. *Is it tied to one bundler?* The homepage says: "Supports Rspack and Webpack builds, accelerating your application builds." Source: [Module Federation](https://module-federation.io/).

**Sources**
- https://module-federation.io/ (opened; title "Module federation")
- https://engineering.zalando.com/posts/2024/10/building-modular-portal-with-webpack-module-federation.html (opened; title "Building a Modular Portal with Webpack Module Federation")

---

## 7. Folder Structure

**Plain explanation.** Feature-Sliced Design, a published convention, groups code in layers: "There are 7 layers in total, arranged from most responsibility and dependency to least". Its guide says: "In practice, layers are folders with lowercase names", with the example folders shared, pages and app. The idea behind feature folders is that code related to one feature sits together, rather than being sorted by file type.

**Say it to the interviewer.** "Once an app grows, I organise by feature, such as features/cart, rather than by file type. Each feature keeps its component, styles, tests and hooks together. A small shared folder holds only truly generic code. Feature-Sliced Design is one published convention for this layout, and I would only add the layers the project needs."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: a published convention with clear layers. The layers page says: "You don't have to use every layer in your project - only add them if you think it brings value to your project."
- Cost: more layers mean more to learn and more to keep consistent. NEEDS SOURCE: a general cost, not stated in an opened page.
- Co-locating component, styles, tests and hooks is advice from the tip. NEEDS SOURCE.

**Likely follow-ups.**
1. *What layers does Feature-Sliced Design define?* "There are 7 layers in total, arranged from most responsibility and dependency to least". Source: [Feature-Sliced Design, Layers](https://feature-sliced.design/docs/reference/layers).
2. *Do I have to use every layer?* "You don't have to use every layer in your project - only add them if you think it brings value to your project." Source: [Feature-Sliced Design, Layers](https://feature-sliced.design/docs/reference/layers).
3. *How do the layers appear on disk?* "In practice, layers are folders with lowercase names", with the example folders shared, pages and app. Source: [Feature-Sliced Design, Layers](https://feature-sliced.design/docs/reference/layers).

**Sources**
- https://feature-sliced.design/docs/reference/layers (opened; title "Layers | Feature-Sliced Design")

---

## 8. Feature Modules

**Plain explanation.** A feature module is a folder that owns its UI, state, API calls and tests, and it exposes one entry point. Feature-Sliced Design calls that entry point a public API: "A public API is a contract between a group of modules, like a slice, and the code that uses it." It also says the public API "acts as a gate, only allowing access to certain objects, and only through that public API."

**Say it to the interviewer.** "Each feature exposes one entry point, such as index.ts. Other features import only from that entry point. A lint rule enforces the rule, so features cannot reach into each other's internals. That keeps each feature free to change its files."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: a clear contract between features. The public API page's definition is quoted above.
- Cost: the entry point has to be kept up to date, and it can become a bottleneck. NEEDS SOURCE.
- The claim that lint rules such as eslint boundaries enforce this is advice from the tip. The eslint-plugin-boundaries README could not be opened (HTTP 403). NEEDS SOURCE for the lint claim. Nx's documentation has a page named "Enforce module boundaries" with a section "Ban dependencies with tags", which shows the idea exists in one tool, but its body was not read.

**Likely follow-ups.**
1. *What is a public API in this sense?* "A public API is a contract between a group of modules, like a slice, and the code that uses it." Source: [Feature-Sliced Design, Public API](https://feature-sliced.design/docs/reference/public-api).
2. *Why is it called a gate?* The page says the public API "acts as a gate, only allowing access to certain objects, and only through that public API." Source: [Feature-Sliced Design, Public API](https://feature-sliced.design/docs/reference/public-api).
3. *How is the rule enforced in one tool?* Nx's documentation lists a section "Ban dependencies with tags" under "Enforce module boundaries". Source: [Nx, Enforce Module Boundaries](https://nx.dev/docs/features/enforce-module-boundaries). The section body was not read, so this only shows that the feature exists.

**Sources**
- https://feature-sliced.design/docs/reference/public-api (opened; title "Public API | Feature-Sliced Design")
- https://nx.dev/docs/features/enforce-module-boundaries (opened; title "Enforce Module Boundaries | Nx"; navigation only)

---

## 9. Routing

**Plain explanation.** Routing maps a URL to a screen, a layout and the data the screen needs. In Next.js's App Router, layouts are shared parts of the UI. The docs say: "A layout is UI that is shared between multiple pages." They also say: "On navigation, layouts preserve state, remain interactive, and do not rerender."

**Say it to the interviewer.** "I use nested layouts so shared parts of the page, such as the header and nav, stay mounted while the page inside changes. Data for each route loads in parallel. I handle 404s, redirects and auth guards in one place, so they are not scattered across screens."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: layouts keep state and do not re-render on navigation. Next.js: "On navigation, layouts preserve state, remain interactive, and do not rerender."
- Cost: loading data per route needs care. NEEDS SOURCE: the parallel loading advice is from the tip.
- Choosing file-based or config-based routing is advice from the tip. NEEDS SOURCE.

**Likely follow-ups.**
1. *What is a layout?* Next.js: "A layout is UI that is shared between multiple pages." Source: [Next.js, Layouts and Pages](https://nextjs.org/docs/app/getting-started/layouts-and-pages).
2. *Does a layout re-render when the user navigates?* Next.js: "On navigation, layouts preserve state, remain interactive, and do not rerender." Source: [Next.js, Layouts and Pages](https://nextjs.org/docs/app/getting-started/layouts-and-pages).
3. *How do I define one?* The same page says a layout is defined by default exporting a React component from a layout file. Source: [Next.js, Layouts and Pages](https://nextjs.org/docs/app/getting-started/layouts-and-pages).

**Sources**
- https://nextjs.org/docs/app/getting-started/layouts-and-pages (opened; title "Layouts and Pages")
- https://reactrouter.com/start/framework/routing (opened; title "Routing | React Router"; navigation only, not quoted)

---

## 10. Plugin Architecture

**Plain explanation.** A plugin architecture has a stable core with named extension points. WordPress is a clear example. Its Plugin Handbook says: "Hooks are a way for one piece of code to interact/modify another piece of code at specific, pre-defined spots." It adds: "They make up the foundation for how plugins and themes interact with WordPress Core, but they're also used extensively by Core itself." There are two kinds: "There are two types of hooks: Actions and Filters."

**Say it to the interviewer.** "The core exposes hooks, and plugins register callbacks on them. The API is small and versioned, so plugins keep working when the core changes. A plugin that throws should be contained, so one bad plugin cannot take down the host."

**Real-world example.** WordPress. Its Plugin Handbook describes hooks as "the foundation for how plugins and themes interact with WordPress Core", and the handbook is public. Source: [WordPress Plugin Handbook, Hooks](https://developer.wordpress.org/plugins/hooks/).

**Trade-offs.**
- Gain: plugins extend the product without changing its core code. WordPress: "Hooks are a way for one piece of code to interact/modify another piece of code at specific, pre-defined spots."
- Cost: a public API becomes a contract that must be kept stable. NEEDS SOURCE: the tip calls for a small, versioned API, and no opened page makes that point.
- Isolating plugin failures is advice from the tip. NEEDS SOURCE.

**Likely follow-ups.**
1. *What is the difference between an action and a filter?* WordPress: "There are two types of hooks: Actions and Filters." Source: [WordPress Plugin Handbook, Hooks](https://developer.wordpress.org/plugins/hooks/).
2. *How does a plugin attach to the core?* WordPress: "you need to write a custom function known as a Callback, and then register it with a WordPress hook for a specific action". Source: [WordPress Plugin Handbook, Hooks](https://developer.wordpress.org/plugins/hooks/).
3. *Does the core use its own hooks?* WordPress: "they're also used extensively by Core itself." Source: [WordPress Plugin Handbook, Hooks](https://developer.wordpress.org/plugins/hooks/).

**Sources**
- https://developer.wordpress.org/plugins/hooks/ (opened; title "Hooks - Plugin Handbook | Developer.WordPress.org")

---

## Source gaps

- The Adobe engineering post on splitting a monolith returned HTTP 403, so it could not be used for topic 5.
- The VS Code Extension Host page returned only navigation text, so it could not be used for topic 10.
- The eslint-plugin-boundaries README returned HTTP 403, so the lint claim in topic 8 is tagged NEEDS SOURCE.
- The Nx "Enforce module boundaries" page was opened, but only its navigation text was read. Its section names are cited, and its body is not.
- Not verified: the 15-prop threshold, the presentational and container split, the Atomic Design folder advice, affected-only CI, the design-system token and version advice, the feature-folder co-location advice, the layer-cost claim, the layout data-loading advice, and the plugin isolation advice. All are tagged NEEDS SOURCE.
