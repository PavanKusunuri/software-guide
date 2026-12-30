# Making ScaleLab clear to engineers without a computer science background

## The reader

Someone who works as a software engineer and can write code, call an API and ship a feature,
but never studied computer science. They know the tools. They often do not know the theory the
tools rest on: data structures, Big-O, how memory and disk differ, threads, transactions,
hashing, networking layers, or the vocabulary of distributed systems.

## Verdict before this work

**Not clearly understandable.** The content is accurate and well structured, and its problem
statements and code are good. It is written for someone who already has the foundations.

| Finding | Evidence |
| --- | --- |
| No place teaches the prerequisites | Six sections plus case studies, none of them a starting point. The Playbook intro says "written for developers with a couple of years of experience". |
| Far more jargon than definitions | A Playbook lesson uses about 14 distinct technical terms and its own "terms" box covers about 2 of them; a Security lesson, about 13 and 2. (Counted against the glossary built for this work.) |
| Terms are used before, or instead of, being defined | A Playbook lesson defines 3 terms, a Security lesson 4, and both list them *after* the explanation that uses them. |
| Definitions lean on more jargon | B-tree is defined as "balanced sorted tree". |
| Notation is unexplained | `O(log n)`, `hash % N`, `(1 − e^(−kn/m))^k`, "sargable", "double dispatch", "N × M". |
| Two large sections have no everyday picture | 0 of 40 Playbook and 0 of 20 Security topics have a dedicated analogy. AWS, Design Patterns and Architectures have one per topic. |

### Core CS (`/cs`), 52 lessons

The same problem, more so. Operating systems, networking, database internals and Java concurrency
were written for someone who has met them before.

| Finding | Evidence |
| --- | --- |
| Heavy jargon | About 10 distinct technical terms per lesson, counted before adding the Core CS words to the glossary, so the true figure is higher. The Vocabulary box has under 4. |
| No everyday pictures | 0 of 52 lessons have one. |
| Assumes unstated basics | Nothing on the site explained what an operating system does, or how packets and connections work. |

## Plan

Add a beginner layer. Do not water down or rewrite the existing lessons: experienced readers
keep what they have, and beginners get a way in.

1. **Start Here** (new section, 19 short lessons, including two that Core CS depends on: networks and the operating system). Teaches the ideas every other section
   assumes, with everyday pictures, small interactive demos and a quiz. Each lesson links to
   the topics it unlocks.
2. **"In plain words" on every topic** (Core CS first, then the other sections listed under Coverage). A few short
   sentences before the detail, an everyday picture where the topic had none, and
   "read first" links into Start Here.
3. **Tappable definitions everywhere.** Jargon gets a dotted underline on any page, including
   case studies. Tap it for a plain definition. A "Words" button lists every such word on the
   current page and searches the whole glossary; it is also the keyboard-accessible route.
4. **Keep it that way.** `src/__tests__/basics.test.js` (part of `npm test`, so it runs in CI)
   fails on a broken link, an entry for a page that does not exist or a term defined twice.
   It does not require a new lesson to have an introduction.

All four are built. The code is in `src/basics/`.

## Coverage

| Section | Lessons with "In plain words" |
| --- | --- |
| Core CS | 52 of 52 |
| Security, Design Patterns, Architectures | all (20, 32, 10) |
| AWS | 30 of 46 |
| Scaling Playbook | 40 of 137 |
| Case studies | 7 of 24 |
| Every other section (42 of them, about 800 lessons) | none |

Start Here and tappable words work on every page. The gaps were added to the site after, or
outside, the first pass. Next in line: the rest of AWS, then the Playbook.

## Adding a topic later

Add an entry with the topic's id to the matching file in `src/basics/plain/`, add any new
jargon to `src/basics/glossary.js`, then run `npm test`. A section that has no file there yet
also needs `PlainWords` added to its page.

## Writing rules for the beginner layer

- Short sentences. One idea each.
- Start from something the reader has seen at work or in daily life.
- A new term is explained in the same sentence, or is tappable.
- One picture per topic. Say what happens, not only what it is called.
- Never trade accuracy for simplicity. If something is a simplification, say "roughly".

## Suggested reading order for a beginner

1. Start Here, lessons 1–19.
2. Scaling Playbook 1–10, then the rest in order.
3. One case study (Netflix is the gentlest).
4. Architectures, AWS, Security. Design Patterns after "Classes, interfaces and composition".

## Limits and next steps

- The original lesson text is unchanged, so deeper paragraphs are still dense. Plain words and
  tappable definitions make them approachable; they do not make them short.
- Case studies get one plain-words introduction each, not one per chapter.
- Words are matched by spelling, not meaning, so an occasional word with an everyday sense may
  get the technical definition. Fix by narrowing its entry in the glossary.
- Underlines rely on a recent browser. In an older one the "Words" button still works.
- Nobody from the target audience has tested this yet. The best next step is to watch one such
  engineer read three topics and note where they stop.
