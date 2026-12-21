# FESD interview answers: plan

## Goal
Rewrite all 180 Frontend System Design topics (9 modules × 20) into interview-ready answers. Each topic gets five parts:

1. **Plain explanation**: what it is, in simple words.
2. **Say it to the interviewer**: a short spoken answer.
3. **Real-world example**: a production app or team, with a source.
4. **Trade-offs**: what you gain and what you pay.
5. **Likely follow-ups**: three questions, each with a detailed explanation and links to read more.

## Rules (no hallucination)
- Every factual claim must come from a source we actually opened. Record the URL in the answer file.
- Follow-up links: open each one with WebFetch before using it. Keep it only if the page directly covers the question. Quote the sentence that supports the answer.
- Prefer primary sources: MDN, web.dev, react.dev, the W3C/IETF specs, official framework and vendor docs, and engineering blogs from the company named.
- Real-world examples: use only company claims we can link. If no verified example exists, write "No public example verified yet" and do not invent one. Use a generic example, labelled as generic.
- If a fact cannot be verified, leave the line marked `NEEDS SOURCE` instead of guessing.
- Do not change the topic set or the module structure. Stay on the topic's title.
- No em dashes in the prose of the answers, in line with the site's style.

## Output
- One file per session: `/mnt/project-files/fesd/answers/mN-part.md` (N = module, part = 1 or 2).
- Each file: for each topic, the five parts plus a `Sources` list.
- Once all sessions are done, the files are merged into the site source (`src/frontend/`) on a branch in a separate step, after your approval.

## Sessions
Each session covers 10 topics. Open a new window for each session. Paste the session prompt in the tracker.

| Session | Module | Topics |
|---|---|---|
| S1 | 1 Rendering | 1–10 |
| S2 | 1 Rendering | 11–20 |
| S3 | 2 Performance | 1–10 |
| S4 | 2 Performance | 11–20 |
| S5 | 3 State | 1–10 |
| S6 | 3 State | 11–20 |
| S7 | 4 Networking | 1–10 |
| S8 | 4 Networking | 11–20 |
| S9 | 5 Architecture | 1–10 |
| S10 | 5 Architecture | 11–20 |
| S11 | 6 Caching | 1–10 |
| S12 | 6 Caching | 11–20 |
| S13 | 7 Security | 1–10 |
| S14 | 7 Security | 11–20 |
| S15 | 8 Accessibility | 1–10 |
| S16 | 8 Accessibility | 11–20 |
| S17 | 9 Observability | 1–10 |
| S18 | 9 Observability | 11–20 |
| S19 | Final review | Merge, build check, format check |

## Session procedure
1. Read this PLAN.md and TRACKER.md. Do not change the rules.
2. Read the topic text for the session's topics from `src/frontend/mN.js` only (the `what` and `tip` fields).
3. For each topic: draft the five parts, then find and fetch the follow-up sources.
4. Write the session file and mark each topic done in TRACKER.md, with any `NEEDS SOURCE` lines.
5. Post a session summary: topics done, count of `NEEDS SOURCE` lines, and the next session number.

## Session prompt (paste into a new window)
> Continue the FESD interview answers plan. Read /mnt/project-files/fesd/PLAN.md and /mnt/project-files/fesd/TRACKER.md. Do the next session that is not done. Follow the rules exactly, verify every link with WebFetch before using it, and mark anything unverified as NEEDS SOURCE. Update TRACKER.md when finished.

## Completion
When a session is finished, I will say: "Session N is complete. Open a new window with the session prompt for session N+1." Then you can start the next one.
