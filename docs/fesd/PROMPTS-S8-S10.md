# FESD session prompts: S8, S9, S10

Each prompt below is for its own window, as PLAN.md says (one session per window). The three blocks are kept together here so they can be pasted one at a time.

Hallucination control: a prompt cannot guarantee that. What it can do is make every claim depend on a page that was opened and quoted, and make anything unverified visible as NEEDS SOURCE. The checks at the end of each prompt catch most slips. Each session still has to open its own sources; prior sessions' sources do not carry over.

---

## Shared rules (apply to S8, S9 and S10)

Paste the shared rules with the session prompt, or open this file in the session.

1. Read docs/fesd/PLAN.md and docs/fesd/TRACKER.md from origin/main. Do not change the rules or the topic set.
2. Read the topic text for your session from origin/main:src/frontend/mN.js, the `what` and `tip` fields only. Use `git show origin/main:src/frontend/mN.js`.
3. WebFetch is not available in this session. Open every source with the web-fetch agent (subagent_type "web-fetch"). Put the full URLs and the exact claims to check in the prompt. Ask for verbatim quotes, copied exactly.
4. Every factual claim must come from a page you opened in this session. Re-open any page you cite, even if an earlier session opened it.
5. Quote verbatim. Do not shorten with ellipses. If a sentence is too long, quote a whole clause or leave it out. A tail summary from the fetch tool is not a quote; do not quote from it.
6. Every follow-up link must be opened before use. Quote the sentence that supports the answer.
7. Prefer primary sources: MDN, web.dev, react.dev, the W3C and IETF specs, official framework and vendor docs, and engineering blogs from the company named.
8. Real-world examples: use only a company claim you opened and can link. Otherwise write "No public example verified yet." Do not invent one. Do not use search snippets, tutorials, personal blogs or community posts as examples.
9. A fact you cannot verify is marked NEEDS SOURCE on its own line. Do not guess.
10. No em dashes anywhere in the file. Use commas, colons or full stops.
11. Do not use these hosts as sources: lodash.com, developer.chrome.com, webpack.js.org, medium.com. A host that fails goes under "Source gaps", and the claim is marked NEEDS SOURCE.
12. Output: one answer file, with five parts per topic (plain explanation, say it to the interviewer, real-world example, trade-offs, three likely follow-ups with a link each), a Sources list per topic, then "Source gaps" and "NEEDS SOURCE count" sections.
13. Update docs/fesd/TRACKER.md: mark your session done, record the NEEDS SOURCE count, and set "Next" to the following session.
14. Do not include any model identifier in commit messages, file text or PR text.

Checks before you commit (run them and report the output):
- `grep -c 'NEEDS SOURCE' <file>` gives the count. Report it.
- Count the em dash character (U+2014) with `grep -c $'\xe2\x80\x94' <file>`. It must print 0.
- `grep -n 'lodash.com\|developer.chrome.com\|webpack.js.org\|medium.com' <file>` must match only in "Source gaps" text, never in a link or a Sources entry.
- Every quotation in the file must appear in a web-fetch report from this session. Compare them one by one and fix any that do not match.

Branch and commit: work on a new branch `claude/fesd-sN` from origin/main (N = session number). Commit only the answer file and TRACKER.md, plus the prompt file if it changed. Do not push to main. Report the commit hash and wait for approval before any push.

---

## Session S8: Networking topics 11–20

Topics: Request Cancellation → HTTP/2 and HTTP/3 (module 4, topics 11 to 20).
Topic text: origin/main:src/frontend/m4.js, topics 11 to 20 (Request Cancellation, Batching Requests, BFF Pattern, CORS, Handling Rate Limits, Offline Queue, Error Handling, Timeouts, API Contracts, HTTP/2 and HTTP/3).
Answer file: docs/fesd/answers/m4-part2.md.
Next session: S9.

Suggested sources to start from (open each one, then check the claims): MDN AbortController and AbortSignal pages, MDN fetch timeouts, MDN CORS and Access-Control headers, MDN 429 and Retry-After, the W3C or WHATWG Fetch standard, the GraphQL batching docs, the IETF RFC 9113 (HTTP/2) and RFC 9114 (HTTP/3), and the OpenAPI specification. Add any other official page you need.

---

## Session S9: Architecture topics 1–10

Topics: Component Design → Plugin Architecture (module 5, topics 1 to 10).
Topic text: origin/main:src/frontend/m5.js, topics 1 to 10.
Answer file: docs/fesd/answers/m5-part1.md.
Next session: S10.

Suggested sources to start from (open each one, then check the claims): react.dev pages on components and composition, MDN pages on custom elements and Web Components, the Micro Frontends write-ups from the companies that use them (open each one and quote only what it says), the Module Federation documentation, and the official docs of any framework you cite. Add any other official page you need.

---

## Session S10: Architecture topics 11–20

Topics: Shared Libraries → Documentation (module 5, topics 11 to 20).
Topic text: origin/main:src/frontend/m5.js, topics 11 to 20.
Answer file: docs/fesd/answers/m5-part2.md.
Next session: S11.

Suggested sources to start from (open each one, then check the claims): the npm and package.json documentation on peer dependencies, the semver specification, the Changesets documentation, the Storybook documentation, the Architecture Decision Records write-ups (open each one), and official docs of any tool you cite. Add any other official page you need.

---

## Notes for whoever runs these

- Each session takes a long time because every source is opened. Do not try to do two sessions in one window.
- A session that runs out of room should stop after the last complete topic, mark the rest "not started" in TRACKER.md, and say so in its summary.
- Real-world examples will mostly be "No public example verified yet." That is expected.
