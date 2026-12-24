# Rules for working in this repo (token-saving)

1. **Read `TRACKER.md` first.** It lists what exists, where, and the next number. Never re-scan `src/` or re-list topics.
2. **Branch: `main` only.** Commit and push straight to `main`. No side branches, no PRs unless asked.
3. **Batch = 10 lessons**, numbered from the tracker's "Next lesson number". Pick topics from the Backlog.
4. **Read only what you must.** To learn the format, read ONE lesson (e.g. first 40 lines of the latest `content/moreN.js`) and ONE demo (first 50 lines of the latest `demos/moreN.jsx`). Do not read whole files.
5. **New files, not edits.** Add `content/moreN.js` + `demos/moreN+1.jsx`; touch existing files only for the 4 wiring edits (see tracker). Use `sed`/small Edits, not rewrites.
6. **Lesson schema** (all required): id, n, cat, icon, title, tagline, problem, idea[3], steps[4], tryIt[4], terms[3], use[3], watch[3], code{title,lang,src}, real, quiz{q,options[3-4],answer,why,notes} (`notes[i]` = why wrong option i is wrong, `''` for the answer; the UI shuffles options, so never refer to them by letter or position; wrong options must be believable mistakes, not jokes). `cat` in scale|database|reliability|architecture. Every lesson gets a demo keyed by `id` in `demos/index.js`.
7. **Strings**: single-quoted strings must escape apostrophes (`\'`) or switch to double quotes. This broke a build once.
8. **Verify once, cheaply**: `npx vite build` (must pass) + schema check script. Browser smoke test only if demos changed; never run long-lived servers in the foreground.
9. **Update `TRACKER.md` in the same commit**: state, table rows, batch log, backlog, and `NEXT_UP` in `content/index.js`.
10. **Reply short.** Summarise in a few lines; don't paste lesson text back to the user.

## Interview-prep roadmap (non-DSA)

`ROADMAP.md` holds the plan to make this the #1 interview-prep site (DSA lives on a separate site), a checklist of what is done, and a session log. When the user says "continue the roadmap", read it, do the next unchecked item, tick it and add a session-log row in the same commit. The Interview Prep section lives in `src/interview/` (curriculum in `plan.js`; registered in `nav/routes.js` and `App.jsx`).
