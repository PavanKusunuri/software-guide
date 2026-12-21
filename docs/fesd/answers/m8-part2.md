# Session 16: Accessibility topics 11–20

Status: drafted. WebFetch is not available in this session, so every source was opened with curl through the session proxy. The text of each page was extracted and a script checked that every quote below (written inside curly double quotes) appears word for word in the fetched page text. Backticks, asterisks, curly quotes and dashes were normalised before the check. Where a claim could not be tied to an opened page, it is tagged NEEDS SOURCE.

Real-world examples: verified for topics 13 (GOV.UK accessibility team audit of ten automated tools), 14 (GOV.UK public sector rule), 18 (Mozilla's Fluent page, Firefox messages) and 20 (Android platform pseudolocales). Topics 11, 12, 15, 16, 17 and 19 say "No public example verified yet." No example was invented.

Sources that could not be reached: developer.mozilla.org/.../Attributes/hreflang and .../Intl/Locale returned HTTP 404 and were not used. crowdin.com/blog/.../how-to-start-localization-process returned 404. mozilla.github.io/pontoon-docs returned 404. m2.material.io, m3.material.io and developer.apple.com returned a page shell with no readable text, so none of them were used. docs.crowdin.com and docs.lokalise.com returned no readable text; support.crowdin.com/for-managers was read instead.

The topic text and the sources disagree in four places, and each is flagged in the topic: the axe coverage figure (topic 13), the legal baseline (topic 14), the number of Russian plural forms (topic 18) and the "German ~30% longer" figure (topic 15).

Gaps are listed in Source gaps.

---

## 11. Live Regions

**Plain explanation.** A live region is a part of the page whose changes are announced by a screen reader. MDN says: “ARIA live regions fill this gap and provide a way to programmatically expose dynamic content changes in a way that can be announced by assistive technologies.” A live region is marked with the `aria-live` attribute: “A live region is explicitly denoted using the aria-live attribute.” The setting has three values: “off, polite or assertive”.

**Say it to the interviewer.** "When part of the page changes without a reload, like a search result count or a form error, sighted users see it but screen reader users may not. I put the changing text inside an element with `aria-live="polite"`, so it is read when the user is idle. I use `assertive` only for urgent messages, because it interrupts. And the region has to be in the page before I change its text, so I render it empty first and fill it later."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: updates reach the user without moving their focus. MDN's aria-live page: “When aria-live's attribute is set to polite, assistive technologies will notify users of updates but generally do not interrupt the current task, with the updates having a low priority.”
- Cost: `assertive` is disruptive. MDN: “As such, it can be extremely annoying and disruptive and should only be used sparingly.”
- Cost: behaviour is not uniform. MDN: “Behavior can vary across browser and assistive technology combinations.”
- Cost: the content is read as plain text. MDN: “Live regions are typically announced as plain text, so links, buttons, and other semantics in the updated content may not be conveyed in the announcement itself.”
- Cost: a region added late can be missed. NEEDS SOURCE for how many real screen reader and browser pairs miss it; MDN only says that the most reliable way is initial markup.

**Likely follow-ups.**
1. *When do I use `polite` and when `assertive`?* MDN: “Normally, only aria-live="polite" is used.” and “aria-live="assertive" should only be used for time-sensitive/critical notifications that absolutely require the user's immediate attention.” Source: [MDN, ARIA live regions](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions).
2. *Why must the region exist before the content changes?* MDN: “Establish the live region before updating its content. Start with an empty live region, then allow time for it to be exposed to assistive technologies before updating its content.” It adds: “The most reliable way to ensure that live regions are registered is to include them in the initial markup.” Source: [MDN, ARIA live regions](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions).
3. *Should I use `role="alert"` instead?* MDN's table says the role is for an “Error or warning message that flashes on the screen. Alerts are particularly important for client-side validation notices to users.” It also warns: “However, adding both aria-live and role="alert" causes double speaking issues in VoiceOver on iOS.” Source: [MDN, ARIA live regions](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions (opened; title "ARIA live regions - ARIA | MDN")
- https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-live (opened; title "ARIA: aria-live attribute - ARIA | MDN")

---

## 12. Accessible Modals

**Plain explanation.** A modal dialog sits on top of the page and blocks the rest of it until the user closes it. MDN says: “Modal dialog boxes block interaction with other UI elements, making the rest of the page inert, while non-modal dialog boxes allow interaction with the rest of the page.” The W3C ARIA Authoring Practices pattern adds the focus rules: when a dialog opens, focus moves inside; Tab and Shift + Tab stay inside; Escape closes it; when it closes, focus goes back to the element that opened it.

**Say it to the interviewer.** "I use the native `<dialog>` element and open it with `showModal()`. That makes the rest of the page inert, shows a backdrop, and lets Escape close it. I give the dialog a label with `aria-labelledby`, put focus on the right control on open, and return focus to the button that opened it on close. If I cannot use the native element, I use a tested library, because the focus handling is easy to get wrong."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: the native element does a lot for free. MDN's showModal page: “Elements inside the same document as the dialog, except the dialog and its descendants, become inert (as if the inert attribute is specified).”
- Gain: Escape works by default. MDN: “By default, a dialog invoked by the showModal() method can be dismissed by pressing the Esc key.”
- Cost of a hand-rolled dialog: MDN says the native element “provides usability and accessibility features that must be replicated if you use other elements for a similar purpose.”
- Cost of marking a dialog modal wrongly. APG: “users of those technologies will experience severe negative ramifications if a dialog is marked modal but does not behave as a modal for other users.”
- Library docs list the behaviours they handle. Radix: “Focus is automatically trapped within modal.” and “Esc closes the component automatically.” React Aria: “By default, a modal restores focus to the trigger element when it closes.”
- NEEDS SOURCE: that `showModal()` alone keeps Tab inside the dialog. The inert text above implies it, but no opened page says it in those words.
- NEEDS SOURCE: the tip's description of Radix and React Aria as "battle-tested". The docs describe features, not track record.

**Likely follow-ups.**
1. *Why use the native `<dialog>`?* MDN: “While dialogs can be created using other elements, the native <dialog> element provides usability and accessibility features that must be replicated if you use other elements for a similar purpose. If you're creating a custom dialog implementation, ensure that all expected default behaviors are supported and proper labeling recommendations are followed.” Source: [MDN, the dialog element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog).
2. *Where does focus go when it opens and closes?* APG: “When a dialog opens, focus moves to an element inside the dialog.” and “When a dialog closes, focus returns to the element that invoked the dialog unless either:” the invoking element no longer exists or the workflow makes another element more logical. Source: [W3C APG, Dialog (Modal) Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).
3. *How is the dialog labelled?* APG: the dialog has either “A value set for the aria-labelledby property that refers to a visible dialog title.” or “A label specified by aria-label.” Source: [W3C APG, Dialog (Modal) Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog (opened; title "<dialog> HTML dialog element - HTML | MDN")
- https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal (opened; title "HTMLDialogElement: showModal() method - Web APIs | MDN")
- https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/ (opened; title "Dialog (Modal) Pattern | APG | WAI | W3C")
- https://www.radix-ui.com/primitives/docs/components/dialog (opened; title "Dialog – Radix Primitives")
- https://react-aria.adobe.com/Modal (opened; title "Modal | React Aria")

---

## 13. Testing with axe

**Plain explanation.** axe-core is an open source engine that checks a page against accessibility rules. Its README says: “Axe is an accessibility testing engine for websites and other HTML-based user interfaces. It's fast, secure, lightweight, and was built to seamlessly integrate with any existing test environment so you can automate accessibility testing alongside your regular functional testing.” It cannot judge everything: “axe-core will return elements as "incomplete" where axe-core could not be certain, and manual review is needed.”

**Say it to the interviewer.** "I run axe in three places: the browser extension while I build, jest-axe in component tests, and the Playwright integration in end to end tests. It catches real, common problems like missing labels and bad contrast, and it is built to avoid false positives. But it is not a full audit. Many problems, like a confusing reading order or a poor screen reader experience, need a person. So I add manual keyboard and screen reader passes."

**Real-world example.** The GOV.UK accessibility team (GDS) tested ten automated tools, including aXe, on a page it built with 143 known failures. Its blog post says: “Of the 143 barriers we created, a total of 42 were missed by all of the tools we tested.” It also says: “While the tools picked up the majority of the accessibility barriers we created – 71% – there was a large minority that would only have been picked up by manual checking.” This was a deliberately broken test page, not a production deployment of axe. Source: [Accessibility in government, What we found when we tested tools on the world's least-accessible webpage](https://accessibility.blog.gov.uk/2017/02/24/what-we-found-when-we-tested-tools-on-the-worlds-least-accessible-webpage/).

**Trade-offs.**
- Gain: axe-core's README claims: “It returns zero false positives (bugs notwithstanding).”
- Gain: it fits existing tests. README: “It integrates with your existing functional/acceptance automated tests.”
- Cost: it misses things. GDS: “No tool will be able to pick up every accessibility barrier on a website. So just because a tool hasn't picked up any accessibility issues on a website, doesn't mean those issues don't exist.”
- Cost: jest-axe cannot check colour contrast in jsdom. Its README: “Color contrast checks do not work in JSDOM so are turned off in jest-axe.”
- The coverage figure is disputed. The topic text says "roughly 30–40%". axe-core's README says “you can find **on average 57% of WCAG issues automatically**” and Deque's study says 57 percent of issues by volume. Deque notes the older belief: “the widely-accepted belief that automated accessibility testing only provides 20-30 percent of coverage”. NEEDS SOURCE for the "30–40%" figure itself. State the range and how it is measured, and do not quote a single number as fact.
- NEEDS SOURCE: that focus order specifically is missed by automation. GDS lists other missed barriers (italics on long text, empty table cells, links identified by colour alone), not focus order.

**Likely follow-ups.**
1. *How much does automated testing actually find?* axe-core README: “With axe-core, you can find on average 57% of WCAG issues automatically.” Deque's press release explains the measure: “Measuring the total volume of issues detected by severity and impact is a more meaningful and accurate metric.” Sources: [axe-core README](https://raw.githubusercontent.com/dequelabs/axe-core/develop/README.md) and [Deque, study press release](https://www.deque.com/blog/automated-testing-study-identifies-57-percent-of-digital-accessibility-issues/).
2. *What does automation miss, and what do I add?* Playwright's docs: “Automated accessibility tests can detect some common accessibility problems such as missing or invalid properties. But many accessibility problems can only be discovered through manual testing. We recommend using a combination of automated testing, manual accessibility assessments, and inclusive user testing.” Source: [Playwright, Accessibility testing](https://playwright.dev/docs/accessibility-testing).
3. *How do I run axe in end to end tests?* Playwright: “The following examples rely on the @axe-core/playwright package which adds support for running the axe accessibility testing engine as part of your Playwright tests.” The example test calls `new AxeBuilder({ page }).analyze()`. Source: [Playwright, Accessibility testing](https://playwright.dev/docs/accessibility-testing).

**Sources**
- https://raw.githubusercontent.com/dequelabs/axe-core/develop/README.md (opened; raw README of dequelabs/axe-core)
- https://raw.githubusercontent.com/nickcolley/jest-axe/main/README.md (opened; raw README of jest-axe)
- https://playwright.dev/docs/accessibility-testing (opened; title "Accessibility testing | Playwright")
- https://www.deque.com/blog/automated-testing-study-identifies-57-percent-of-digital-accessibility-issues/ (opened; title "Automated Testing Identifies 57% Digital Accessibility | Deque")
- https://accessibility.blog.gov.uk/2017/02/24/what-we-found-when-we-tested-tools-on-the-worlds-least-accessible-webpage/ (opened; title "What we found when we tested tools on the world's least-accessible webpage")

---

## 14. WCAG Levels

**Plain explanation.** WCAG is the W3C's standard for accessible web content. The W3C overview says: “The WCAG 2.2 has 13 guidelines. The guidelines are organized under 4 principles: perceivable, operable, understandable, and robust.” Each guideline has testable success criteria: “The success criteria are at three levels: A, AA, and AAA.” The four principles spell POUR.

**Say it to the interviewer.** "WCAG has four principles, perceivable, operable, understandable and robust, and three conformance levels, A, AA and AAA. Level AA means meeting all the A and AA criteria. I target WCAG 2.2 AA. AAA is not usually a whole-site requirement because some AAA criteria cannot be met for all content. And I would check which version the law or contract in my market names, because it may not be 2.2."

**Real-world example.** GOV.UK's guidance for public sector bodies says they must “meet the Web Content Accessibility Guidelines (WCAG) 2.2 AA accessibility standard - although there may be valid legal reasons for not meeting accessibility standards”. Source: [GOV.UK, Understanding accessibility requirements for public sector bodies](https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps).

**Trade-offs.**
- Gain: later versions are backwards compatible. W3C: “Content that meets WCAG 2.2 also meets WCAG 2.1 and WCAG 2.0.”
- Cost of aiming for AAA everywhere. W3C: “It is not recommended that Level AAA conformance be required as a general policy for entire sites because it is not possible to satisfy all Level AAA success criteria for some content.”
- The legal baseline is not one number. The US Department of Justice page for state and local governments says: “complying with WCAG 2.1 Level AA is required under the rule.” Section508.gov says the 508 refresh was harmonized with “WCAG 2.0”. The W3C says for the European Accessibility Act: “The 2026 version of EN 301 549 uses WCAG 2.2.” So the topic text's "WCAG 2.2 AA is the usual legal and procurement baseline (ADA, EAA, Section 508)" is only partly supported. NEEDS SOURCE for the claim as worded, and for any procurement baseline.

**Likely follow-ups.**
1. *What are POUR and the levels?* W3C overview: “The WCAG 2.2 has 13 guidelines. The guidelines are organized under 4 principles: perceivable, operable, understandable, and robust.” Source: [W3C WAI, WCAG 2 Overview](https://www.w3.org/WAI/standards-guidelines/wcag/).
2. *What does Level AA mean?* W3C: “For Level AA conformance, the web page satisfies all the Level A and Level AA success criteria, or a Level AA conforming alternate version is provided.” Source: [W3C WAI, Understanding Conformance](https://www.w3.org/WAI/WCAG22/Understanding/conformance).
3. *Why target 2.2 rather than 2.1?* W3C: “W3C encourages you to use the latest version of WCAG.” and “WCAG 2.0, 2.1, and 2.2 are designed to be “backwards compatible”, which means content that conforms to WCAG 2.2 also conforms to WCAG 2.1 and WCAG 2.0.” Source: [W3C WAI, WCAG 2 Overview](https://www.w3.org/WAI/standards-guidelines/wcag/).

**Sources**
- https://www.w3.org/WAI/standards-guidelines/wcag/ (opened; title "WCAG 2 Overview | Web Accessibility Initiative (WAI) | W3C")
- https://www.w3.org/WAI/WCAG22/Understanding/conformance (opened; title "Understanding Conformance | WAI | W3C")
- https://www.w3.org/TR/WCAG22/ (opened; title "Web Content Accessibility Guidelines (WCAG) 2.2"; the four principle statements were read)
- https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps (opened; title "Understanding accessibility requirements for public sector bodies - GOV.UK")
- https://www.ada.gov/resources/web-rule-first-steps/ (opened; title "State and Local Governments: First Steps Toward Complying with the Americans with Disabilities Act Title II Web and Mobile Application Accessibility Rule")
- https://www.section508.gov/manage/laws-and-policies/ (opened; title "IT Accessibility Laws and Policies | Section508.gov")

---

## 15. Internationalization

**Plain explanation.** Internationalization (i18n) is building the product so it can be translated and adapted later. The W3C says: “Internationalization is the design and development of a product, application or document content that enables easy localization for target audiences that vary in culture, region, or language.” Localization is the adaptation itself. In W3C's words: “Designers and developers internationalize products, so that they can be easily localized by translators and localizers.”

**Say it to the interviewer.** "I take every user-facing string out of the components and into message files, keyed by id. I never build a sentence by gluing pieces together, because other languages reorder them, so each message is a whole sentence with placeholders, in ICU message format. I leave room for text to grow. And I do this at the start, because retrofitting is much harder."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: cheaper localisation later. W3C: “Retrofitting a linguistically- and culturally-centered deliverable for a global market is obviously much more difficult and time-consuming than designing a deliverable with the intent of presenting it globally.”
- Gain: it helps even if you never translate. W3C: these practices “may have significant utility even if no localization ever takes place.”
- Cost: more up-front work. W3C lists the work: “taking care over the concatenation of strings, avoiding dependance in code of user-interface string values, etc.”
- Cost: layouts must handle longer text. W3C's translation page: “text will normally expand, but note carefully how the smaller the source message, the higher the likely translation length.” The page's table gives average expansion by source length (for example 200–300% for up to 10 characters and 130% for over 70), not per language. NEEDS SOURCE for "German ~30% longer": no opened page gives a German figure.

**Likely follow-ups.**
1. *What is the difference between i18n and l10n?* W3C: “Localization refers to the adaptation of a product, application or document content to meet the language, cultural and other requirements of a specific target market (a locale).” Source: [W3C, Localization vs. Internationalization](https://www.w3.org/International/questions/qa-i18n).
2. *Why not build a sentence from pieces?* The ICU guide: “For this to work in many languages, a message has to be written and translated as a single unit, typically a string with placeholder syntax for the variable elements.” It adds: “If the user-visible string were concatenated directly from fragments and formatted elements, then translators would not be able to rearrange the pieces”. Source: [ICU documentation, Formatting Messages](https://unicode-org.github.io/icu/userguide/format_parse/messages/).
3. *How much room does translated text need?* W3C: “The general message is that text will normally expand, but note carefully how the smaller the source message, the higher the likely translation length.” Source: [W3C, Text size in translation](https://www.w3.org/International/articles/article-text-size).

**Sources**
- https://www.w3.org/International/questions/qa-i18n (opened; title "Localization vs. Internationalization")
- https://unicode-org.github.io/icu/userguide/format_parse/messages/ (opened; title "Formatting Messages | ICU Documentation")
- https://www.w3.org/International/articles/article-text-size (opened; title "Text size in translation")

---

## 16. RTL Support

**Plain explanation.** Arabic and Hebrew are written right to left, so the layout is mirrored. In HTML you declare the base direction with the `dir` attribute. MDN says: “Even for documents in a single script, it is recommended to explicitly set dir on the root element, which is especially important for RTL scripts, because the default LTR base direction is wrong. The lang attribute declares the language, but does not imply the base direction.” With the direction set, CSS can follow it. W3C: “If you write the style sheet correctly, CSS will automatically mirror the layout.”

**Say it to the interviewer.** "I set `dir="rtl"` on the root element for right-to-left languages. In CSS I use logical properties like `margin-inline-start` instead of `margin-left`, so the same rule works in both directions. Icons that show direction, like a back arrow, get mirrored; symmetric icons do not. I would test the layout with a real RTL language or a pseudo-locale."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: one stylesheet serves both directions. MDN on logical properties: “The logical properties defined in this module enable defining properties relative to the content's writing direction, rather than a physical direction. This means content translated into languages with different writing modes will be rendered as intended.”
- Gain: the browser mirrors a lot. W3C: with `dir` on the html element, “Paragraphs and other blocks will be right-aligned.” and “Table columns will progress from right-to-left, and their contents will be right-aligned.”
- Cost: you must retire physical properties. MDN: logical properties are “direction-relative equivalents to their corresponding physical properties.”, so existing `left` and `right` rules need to change.
- Cost: icons need individual decisions. A developer's blog (not a primary source) says: “Symmetrical icons don't need to be flipped between LTR and RTL layouts.” and “For some icons, though, it's important to flip their direction in RTL layouts, so that they can be clearly understood by the user.”
- NEEDS SOURCE: that logos are not mirrored. No opened page says it. The same blog says playback icons “represent the direction of the tape being played, not the direction of the time”, which supports leaving media controls unflipped.

**Likely follow-ups.**
1. *How do I declare direction?* MDN's dir page: “ltr, which sets a left-to-right base direction; rtl, which sets a right-to-left base direction; auto, which lets the user agent determine the base direction from the text”. It also says: “The auto value should be used for data with an unknown directionality, like data coming from user input or external data.” Source: [MDN, dir global attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/dir).
2. *What is a logical property?* MDN: “The margin-inline-start CSS property defines the logical inline start margin of an element, which maps to a physical margin depending on the element's writing mode, directionality, and text orientation.” Source: [MDN, margin-inline-start](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/margin-inline-start).
3. *Do I use the CSS `direction` property or the `dir` attribute?* MDN: “Where possible, authors are encouraged to avoid using the direction CSS property and use the HTML dir global attribute instead.” Source: [MDN, direction](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/direction).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/dir (opened; title "dir HTML global attribute - HTML | MDN")
- https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/direction (opened; title "direction CSS property - CSS | MDN")
- https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_logical_properties_and_values (opened; redirects to /Guides/Logical_properties_and_values; title "CSS logical properties and values - CSS | MDN")
- https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/margin-inline-start (opened; title "margin-inline-start CSS property - CSS | MDN")
- https://www.w3.org/International/questions/qa-html-dir (opened; title "Structural markup and right-to-left text in HTML")
- https://rtlstyling.com/posts/rtl-styling (opened; a personal technical blog, so used only for the icon guidance and labelled as such)

---

## 17. Date and Number Formats

**Plain explanation.** Dates, numbers, currency and units are written differently in different places, and JavaScript has built-in formatters for this. MDN: “The Intl.DateTimeFormat object enables language-sensitive date and time formatting.” and “The Intl.NumberFormat object enables language-sensitive number formatting.” and “The Intl.RelativeTimeFormat object enables language-sensitive relative time formatting.”

**Say it to the interviewer.** "I keep the real value, a timestamp or a number, and format it only at display time with `Intl.DateTimeFormat` and `Intl.NumberFormat`, using the user's locale. A timestamp is one instant, so I can show it in any time zone. I never format by slicing strings, because the order and separators change by locale."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: no hand-written locale tables. The formatters take the locale and options for you.
- Gain: an instant is the same everywhere. MDN's Date page: “This timestamp is timezone-agnostic and uniquely defines an instant in history.”
- Gain: you choose the zone at display time. MDN, `timeZone` option: “The default is the runtime's time zone, the same time zone used by Date.prototype.toString().”
- Cost: a Date's local-time methods surprise. MDN: “While the time value at the heart of a Date object is UTC, the basic methods to fetch the date and time or its components all work in the local (i.e., host system) time zone and offset.”
- NEEDS SOURCE: "store UTC" as a database rule. The Date page supports the idea that a timestamp is zone-free, but no opened page gives the storage advice.
- NEEDS SOURCE: "never format by string slicing". The reason is implied by the Intl pages but not stated in any opened page.

**Likely follow-ups.**
1. *Why use `Intl` instead of my own formatting?* MDN: “The Intl.DateTimeFormat object enables language-sensitive date and time formatting.” and “The Intl.NumberFormat object enables language-sensitive number formatting.” Sources: [MDN, Intl.DateTimeFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat) and [MDN, Intl.NumberFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat).
2. *Which time zone does it use?* MDN: “The time zone to use. Can be any IANA time zone name, including named identifiers such as "UTC", "America/New_York", and "Etc/GMT+8", and offset identifiers such as "+01:00", "-2359", and "+23".” Source: [MDN, Intl.DateTimeFormat() constructor](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/DateTimeFormat).
3. *How do I show "yesterday" or "in 3 days"?* MDN: “The Intl.RelativeTimeFormat object enables language-sensitive relative time formatting.” The page's example with `numeric: "auto"` produces the literal "yesterday". Source: [MDN, Intl.RelativeTimeFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/RelativeTimeFormat).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat (opened; title "Intl.DateTimeFormat - JavaScript | MDN")
- https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/DateTimeFormat (opened; title "Intl.DateTimeFormat() constructor - JavaScript | MDN")
- https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat (opened; title "Intl.NumberFormat - JavaScript | MDN")
- https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/RelativeTimeFormat (opened; title "Intl.RelativeTimeFormat - JavaScript | MDN")
- https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date (opened; title "Date - JavaScript | MDN")

---

## 18. Pluralization

**Plain explanation.** Languages count nouns in different ways, so "1 item / 2 items" does not carry over. MDN: “English has two forms for expressing cardinal numbers: one for the singular "item" (1 hour, 1 dog, 1 fish) and the other for zero or any other number of "items" (0 hours, 2 lemmings, 100000.5 fish), while Chinese has only one form, and Arabic has six!” The standard set of category names is from CLDR: zero, one, two, few, many and other.

**Say it to the interviewer.** "I never write `count === 1 ? 'item' : 'items'`. I write the message as an ICU `plural` message, or ask `Intl.PluralRules` which category a number falls in. English needs one and other; Arabic needs six. The translator then adds whatever forms the target language needs. The code does not change."

**Real-world example.** Mozilla's Project Fluent page uses a Firefox message to show plural handling: “The tabs-close-warning message appears in Firefox when the user tries to close a window with more than one tab.” It also says: “The names of the variants, [one] and [other], are standard names of the plural categories defined by the Unicode in CLDR.” The page describes Fluent as “a research project by Mozilla”, and it does not say in these words that Firefox ships Fluent, so this is an example of Mozilla's own message design, not a deployment claim. Source: [Project Fluent](https://projectfluent.org/).

**Trade-offs.**
- Gain: correct grammar in every language. CLDR: the categories allow “more natural phrasing than constructions like “1 hour(s)””.
- Gain: translators control the forms. The ICU guide: “The translation system and the translator together need to add “one”, “few” etc. if and as necessary per target language.”
- Cost: more work for translators and tools, and a message with a plural inside it needs full sentences. ICU: “If possible, use complex arguments as the outermost structure of a message, and write full sentences in their sub-messages.”
- Cost: the categories are not the old grammar categories. CLDR: “The CLDR plural categories do not necessarily match the traditional grammatical categories.”
- The topic text says Russian has 3 forms. The CLDR chart lists Russian cardinals as one, few, many, and also other, which is used for fractions like 1.5 (sample text in the chart: “из 1,5 книги за 1,5 дня”). For whole numbers that is three forms, so the statement holds for integers only. State it that way.
- NEEDS SOURCE: that `count === 1 ? ... : ...` is wrong in general. The sources show why it fails for languages with more forms, but none calls the pattern a mistake in those words.

**Likely follow-ups.**
1. *How many plural forms are there?* MDN: “The full set of tags that might be returned are: zero, one, two, few, many, and other (the "general" plural form, also used if the language only has one form).” Source: [MDN, Intl.PluralRules](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/PluralRules).
2. *How do I pick the right form in JavaScript?* MDN: “Given a particular language and set of formatting options, the methods Intl.PluralRules.prototype.select() and Intl.PluralRules.prototype.selectRange() return a tag that represents the plural form of a single or a range of numbers, cardinal or ordinal.” Source: [MDN, Intl.PluralRules](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/PluralRules).
3. *How does an ICU message handle it?* ICU: “Use a "plural" argument to select sub-messages based on a numeric value, together with the plural rules for the specified language.” Source: [ICU documentation, Formatting Messages](https://unicode-org.github.io/icu/userguide/format_parse/messages/). The per-language categories are in the [CLDR language plural rules chart](https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/PluralRules (opened; title "Intl.PluralRules - JavaScript | MDN")
- https://cldr.unicode.org/index/cldr-spec/plural-rules (opened; title "Plural Rules")
- https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html (opened; title "Language Plural Rules"; Arabic rows: zero, one, two, few, many, other; Russian rows: one, few, many, other)
- https://unicode-org.github.io/icu/userguide/format_parse/messages/ (opened; title "Formatting Messages | ICU Documentation")
- https://projectfluent.org/ (opened; title "Project Fluent")

---

## 19. Locale Routing

**Plain explanation.** Locale routing decides which language a visitor sees. The simplest reliable signal is the URL. Next.js's guide: “Routing can be internationalized by either the sub-path (/fr/products) or domain (my-site.fr/products).” The browser's language preference is a weaker hint. MDN: “This header serves as a hint when the server cannot determine the target content language otherwise (for example, use a specific URL that depends on an explicit user decision).”

**Say it to the interviewer.** "I put the locale in the URL, like `/fr/...`, so every language version has its own address that can be linked, cached and indexed. If there is no locale in the URL, I use the `Accept-Language` header as a hint to pick a default, then let the user switch and remember their choice. I link the language versions to each other with `hreflang`. I avoid forcing a redirect based on a guess."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: separate URLs per language. Google: “Google recommends using different URLs for each language version of a page rather than using cookies or browser settings to adjust the content language on the page.”
- Gain: a subdirectory is cheap to run. Google's URL options table lists for subdirectories: “Easy to set up” and “Low maintenance (same host)”. Its cons: “Single server location” and “Separation of sites harder”.
- Cost: automatic redirects. Google: “Avoid automatically redirecting users from one language version of a site to a different language version of a site.”
- Cost: header-based detection is unreliable. MDN: “It's best for site designers to avoid using language detection via this header as it can lead to a poor user experience.”
- NEEDS SOURCE: the order "URL, then cookie, then Accept-Language" as a standard rule. MDN and Next.js support the URL and header parts; no opened page gives the full order.
- NEEDS SOURCE: "persist the choice" through a cookie. MDN says the server “should never override an explicit user language choice”, but names no storage method.
- NEEDS SOURCE: that path prefixes are better "for SEO". Google lists subdirectories as one option and does not rank them above others.

**Likely follow-ups.**
1. *What does `Accept-Language` give me, and should I trust it?* MDN: “The server should never override an explicit user language choice. The content of Accept-Language is often out of a user's control (when traveling, for instance).” Source: [MDN, Accept-Language header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Accept-Language).
2. *How do I link the language versions?* Google: “Each language version must list itself as well as all other language versions.” and “If two pages don't both point to each other, the tags will be ignored.” It also says: “Consider adding a fallback page for unmatched languages”, using the `x-default` value. Source: [Google Search Central, Localized versions of your pages](https://developers.google.com/search/docs/specialty/international/localized-versions).
3. *Should I let the user override the detected language?* MDN's content negotiation guide: “They should always provide a way to override the server-chosen language, e.g., by providing a language menu on the site.” Google: “Consider adding hyperlinks to other language versions of a page. That way users can click to choose a different language version of the page.” Sources: [MDN, Content negotiation](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Content_negotiation) and [Google Search Central, Managing multi-regional and multilingual sites](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Accept-Language (opened; title "Accept-Language header - HTTP | MDN")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Content_negotiation (opened; title "Content negotiation - HTTP | MDN")
- https://developers.google.com/search/docs/specialty/international/localized-versions (opened; title "Localized Versions of your Pages | Google Search Central")
- https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites (opened; title "Managing Multi-Regional and Multilingual Sites | Google Search Central")
- https://nextjs.org/docs/app/guides/internationalization (opened; title "Internationalization")

---

## 20. Translation Workflow

**Plain explanation.** The workflow is how text gets from your code to translators and back. Tools called translation management systems hold the strings, the translators and the context. Crowdin's manager guide describes the context tools: “Screenshots are another great way to provide additional context so translators can understand better how they should translate the source strings.” Your side of the work is to keep strings extractable and to catch mistakes before they reach translators.

**Say it to the interviewer.** "Developers extract strings into key files. A translation management system, like Crowdin or Lokalise, receives them, and translators work there with context, such as screenshots and descriptions. After review the translations are synced back to the repo and shipped. On my side, I add a pseudo-locale in testing, so hard-coded text and broken layouts show up before anything is sent out, and I check for missing keys."

**Real-world example.** The Android platform ships pseudolocales for developers. Android's documentation: “A pseudolocale is a locale that is designed to simulate characteristics of languages that cause UI, layout, and other translation-related problems when an app is translated.” and “Hardcoded strings, which can't be sent to translation, display as unaccented text in the pseudolocale to make them noticeable.” This is a platform feature from Google, not a claim about one app. Source: [Android Developers, Test your app with pseudolocales](https://developer.android.com/guide/topics/resources/pseudolocales).

**Trade-offs.**
- Gain: problems are found early and cheaply. Android: “Pseudolocales save time and money because you can make adjustments to the UI text and its layout before you commit your messages to the source repository to be sent for translation later.”
- Gain: pseudo-locales find split sentences. Android: “String concatenation, which displays as one message split across two or more brackets.”
- Gain: pseudo-locales help RTL work. Android: “Pseudolocales can help you make an RTL version of your app, even if you don't write or speak any RTL languages.”
- Cost: translators cannot guess. Crowdin's page headline: “No Context, No Quality.” So screenshots and descriptions must be maintained.
- Cost: translators need freedom in grammar. Mozilla's Fluent: “Translators should be able to use the entire expressive power of their language without asking developers for permission.”
- NEEDS SOURCE: the exact pipeline "extract keys, send to a TMS, review, sync back, ship" as one standard process. Crowdin's page lists upload, integrations, translation memory and roles, but not that sequence in order.
- NEEDS SOURCE: running pseudo-localization "in CI". The Android page describes enabling it in builds and on a device, not in a CI job.
- NEEDS SOURCE: linting for missing keys. No opened page describes such a lint.

**Likely follow-ups.**
1. *How do I give translators context?* Crowdin: “To upload screenshots, open your project and go to the Screenshots tab. Tag the source strings on the screenshots. This way, screenshots with tagged strings will appear under each string in the Editor's Context and Translations section.” Source: [Crowdin Docs, For Managers](https://support.crowdin.com/for-managers/).
2. *What is pseudo-localization and what does it catch?* Android: “English (XA): adds Latin accents to the base English UI text, expands the original text by adding non-accented text, and brackets each message unit to expose potential issues from expanded text.” Source: [Android Developers, Test your app with pseudolocales](https://developer.android.com/guide/topics/resources/pseudolocales).
3. *What if a language needs a different sentence structure?* Android: “String concatenation can also make correct translation impossible, because different languages might require a different order of parts or a completely different sentence structure.” Mozilla's Fluent: “In Fluent, translations are asymmetric. A simple string in English can map to a complex multi-variant translation in another language.” Sources: [Android Developers, Test your app with pseudolocales](https://developer.android.com/guide/topics/resources/pseudolocales) and [Project Fluent](https://projectfluent.org/).

**Sources**
- https://developer.android.com/guide/topics/resources/pseudolocales (opened; title "Test your app with pseudolocales | App architecture | Android Developers")
- https://support.crowdin.com/for-managers/ (opened; title "For Managers | Crowdin Docs")
- https://projectfluent.org/ (opened; title "Project Fluent")

---

## Source gaps

- Topic 13: the topic text's "roughly 30–40%" figure for axe has no opened source. Opened sources give 57% (axe-core README, Deque), 20-30% as an older belief (Deque), and 29% of barriers missed by all ten tools on one deliberately broken page (GDS). Different studies measure different things.
- Topic 14: ADA, Section 508 and the EAA do not all name WCAG 2.2 AA. The ADA page opened names WCAG 2.1 Level AA for state and local governments, Section508.gov names WCAG 2.0, and the W3C names WCAG 2.2 for the 2026 EN 301 549 under the EAA. A "procurement baseline" has no opened source.
- Topic 15: no opened page gives a German text expansion figure. The W3C table is by source length, not by language.
- Topic 16: no opened page says logos are not mirrored. The icon guidance comes from a personal blog.
- Topic 17: "store UTC" and "never format by string slicing" have no opened source.
- Topic 18: the "Russian 3 forms" statement holds for integers only; the CLDR chart adds "other" for fractions.
- Topic 19: the cookie, order of signals and "path prefix is better for SEO" claims have no opened source. developer.mozilla.org/.../Attributes/hreflang returned HTTP 404, so Google's page was used for hreflang.
- Topic 20: no TMS vendor page opened describes the full extract, review, sync flow, CI pseudo-localization or a missing-key lint. mozilla.github.io/pontoon-docs returned 404 and the Crowdin blog page returned 404.
- Not opened as sources: rtlstyling.com is a personal blog and is labelled as such. Lokalise's blog mentions Airbnb as a model of i18n, but that is a vendor's view of another company, so it was not used as a real-world example.
- Note on search coverage: no web search was run. All sources were chosen from known primary documentation URLs and opened directly.
