# FESD tracker

Status key: ⬜ not started · 🟨 in progress · ✅ done

| Session | Module | Topics (number: name) | Status | NEEDS SOURCE lines |
|---|---|---|---|---|
| S1 | 1 Rendering | 1–10: CSR vs SSR → Critical Rendering Path | ✅ | 11 |
| S2 | 1 Rendering | 11–20: Reflow and Repaint → Choosing a Strategy | ✅ | 6 |
| S3 | 2 Performance | 1–10: Core Web Vitals → Font Loading | ✅ | 12 |
| S4 | 2 Performance | 11–20: Bundle Analysis → Real User Monitoring | ✅ | 16 |
| S5 | 3 State | 1–10: Local vs Global State → Optimistic Updates | ✅ | 14 |
| S6 | 3 State | 11–20: Cache Invalidation → Choosing a Store | ✅ | 18 |
| S7 | 4 Networking | 1–10: REST vs GraphQL → Request Deduping | ✅ | 23 |
| S8 | 4 Networking | 11–20: Request Cancellation → HTTP/2 and HTTP/3 | ⬜ | – |
| S9 | 5 Architecture | 1–10: Component Design → Plugin Architecture | ⬜ | – |
| S10 | 5 Architecture | 11–20: Shared Libraries → Documentation | ⬜ | – |
| S11 | 6 Caching | 1–10: Browser Cache → PWA Basics | ⬜ | – |
| S12 | 6 Caching | 11–20: Offline First → Push Notifications | ⬜ | – |
| S13 | 7 Security | 1–10: XSS → Input Sanitization | ⬜ | – |
| S14 | 7 Security | 11–20: Dependency Audits → Third-Party Scripts | ⬜ | – |
| S15 | 8 Accessibility | 1–10: Semantic HTML → Reduced Motion | ⬜ | – |
| S16 | 8 Accessibility | 11–20: Live Regions → Translation Workflow | ⬜ | – |
| S17 | 9 Observability | 1–10: Error Tracking → Component Tests | ⬜ | – |
| S18 | 9 Observability | 11–20: E2E Tests → Dashboards | ⬜ | – |
| S19 | Final | Merge into site source, build check | ⬜ | – |


## Notes
- S1 is done: 10 topics, 5 parts each, verified sources. Real-world examples that could not be verified are marked NEEDS SOURCE, not invented.
- S2 is done: answers/m1-part2.md, 10 topics, 5 parts each. Pages were read with curl, not WebFetch, because WebFetch is not available in this session. 6 NEEDS SOURCE lines: topic 13 key remount, topic 14 helper libraries, topic 15 compositor-only list, topic 18 bots list, topic 20 Netflix example (Medium host blocked, not re-verified), topic 20 decision rule. Topic 12, 17 and 19 real-world examples are "No public example verified yet".
- Network: the default environment blocked the doc hosts. A personal environment "software-guide (FESD doc sources)" was created with developer.mozilla.org, web.dev, react.dev, developers.google.com and vuejs.org, and this session uses it. legacy.reactjs.org and medium.com are still blocked.
- The three samples in samples.md were written before this session. Their follow-up links and wording are superseded by answers/m1-part1.md.
- Branch: claude/project-thread-up664p in pavankusunuri/software-guide. Nothing pushed.
- S3 is done: answers/m2-part1.md, 10 topics, 5 parts each. Sources were opened with the web-fetch agent (WebFetch is not available here) and quotes were taken verbatim from its reports. Real-world examples: all 10 "No public example verified yet". 12 NEEDS SOURCE lines: topic 2 (lazy-loading rule, twice), topic 4 trade-offs, topic 5 (CDN and caching lower TTFB, plus trade-offs), topic 6 waterfalls, topic 7 barrel files, topic 8 (lazy-loading rule, twice), topic 9 trade-offs, topic 10 visible text change. Unreachable: developer.chrome.com and webpack.js.org (DNS failed), web.dev browser-level-lazy-loading and codecs-by-content-type (404).
- S4 is done: answers/m2-part2.md, 10 topics, 5 parts each. Sources were opened with the web-fetch agent (WebFetch is not available here). Real-world examples: topic 20 uses Fotocasa (web.dev case study, opened); the other 9 are "No public example verified yet." 16 NEEDS SOURCE lines. Unreachable: lodash.com and developer.chrome.com (DNS failed). medium.com not opened. developer.mozilla.org/.../Transferable returned 404; Transferable_objects was used instead.
- S5 is done: answers/m3-part1.md, 10 topics, 5 parts each. Sources were opened with the web-fetch agent (WebFetch is not available here), and quotes are verbatim from its reports. Real-world examples: topic 10 uses Duolingo's mobile app (Duolingo blog post "Seeing the future: frontend prediction", opened); the other 9 are "No public example verified yet." 14 NEEDS SOURCE lines. No fetch failures. Gaps: TanStack deduplication claim (topic 5), memoized selectors and compute-during-render (topic 8), and Redux and Zustand trade-off advice (topics 3 and 4) have no opened source. Searched but not used: PrimeStack and LeoVegas Zustand pages (content not opened).
- S6 is done: answers/m3-part2.md, 10 topics, 5 parts each. Sources were opened with the web-fetch agent (WebFetch is not available here), and quotes are verbatim from its reports. Real-world examples: all 10 "No public example verified yet". Four searches were run; the company-blog candidates were not usable (the InMobi article redirected to another host's root). NEEDS SOURCE count: 18 is the grep match count for the marker over the whole file. Two of those lines are meta (the Status line and the count heading), so 16 lines are claims or gaps. No em dashes in the file. Unreachable: docs.solidjs.com (403, Solid signals claim NEEDS SOURCE), zustand.docs.pmnd.rs/integrations/persisting-store-data (404; persist reference page used), developer.mozilla.org Form_validation (404), technology.inmobi.com (301 to engg.inmobi.com root, not followed). reselect.js.org redirected (301) to redux.js.org/reselect/, which was used. Claims not found as worded: TanStack partial key matching (query-keys page), XState "creating, interpreting and executing". Gaps: no verified source for Solid, form re-render per keystroke, the tip's queries/conflict rules, secrets in storage, and the "demo above" reference in topic 20.
- S7 is done: answers/m4-part1.md, 10 topics, 5 parts each. Sources were opened with the web-fetch agent (WebFetch is not available here), and quotes are verbatim from its reports. Eight agent calls covered 37 URLs, all reported HTTP 200. Real-world examples: topic 1 (Meta engineering blog on the mobile rebuild), topic 3 (GitHub REST API best practices), topic 4 (Stripe pagination docs), topic 7 (Figma blog, 2019), topic 8 (Anthropic streaming docs), topic 9 (Google SRE book, retry budget). Topics 2, 5, 6 and 10: "No public example verified yet". No extra search was run. NEEDS SOURCE count: 23 is the grep match count over the whole file. One of those lines is the count heading, so 22 lines are claims or gaps (topic 1: 1, topic 2: 2, topic 3: 0, topic 4: 2, topic 5: 3, topic 6: 3, topic 7: 2, topic 8: 1, topic 9: 4, topic 10: 4). No em dashes in the file. Unverified: hashed-file-name reason and no-store advice (topic 2), offset repeat/skip and no cursor jump (topic 4), footer escape, virtualization and accessibility reason (topic 5), polling backoff and throttling wording (topic 6), reconnect/heartbeat/sticky details (topic 7), SSE connection count (topic 8), exponential backoff, jitter (AWS article body not retrieved) and idempotency keys (topic 9), TanStack dedupe, custom in-flight map and Apollo default (topic 10). Gaps: RFC 9111 section 5.2 not reached (about 36% read); RFC 6455 section 5.5 not read; Intersection Observer page truncated; MDN idempotent definition not on the Methods page; TanStack Important Defaults has no dedupe wording. Unreachable: none. Several MDN tail summaries said NOT FOUND for text in the verbatim part; verbatim text was used.
- Next: S8 (Networking 11–20: Request Cancellation → HTTP/2 and HTTP/3).
- Live site (S1 to S7): topic panels for modules 1 to 4 now show the five-part answers from docs/fesd/answers, generated into src/frontend/answers.js by scripts/fesd-answers.mjs. Topics 11 to 20 of module 4 still show the original text. Source-rule corrections made before publishing: links to banned hosts (Medium Netflix case in topics 1 and 20; webpack.js.org in topic 7 of module 2; lodash.com in topic 14 and developer.chrome.com in topic 19 of module 2) were removed from source lists, and the Netflix real-world examples were set to NEEDS SOURCE.
