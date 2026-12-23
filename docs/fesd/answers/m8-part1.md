# Session 15: Accessibility topics 1–10

Status: drafted. WebFetch is not available in this session, so every source was opened with curl through the session proxy. The text of each page was checked by a script, and every quote below was found word for word in the page text (curly quotes and apostrophes were normalised before the check). Where a claim could not be tied to an opened page, it is tagged NEEDS SOURCE.

Real-world examples: verified for topics 8 and 9, both from the GOV.UK Design System, the UK government's design system. Its components page says: "Using pre-built, core elements allows government teams to build consistent services." Topics 1 to 7 and 10 say "No public example verified yet." No example was invented.

Sources that could not be reached or used: github.com/dequelabs/axe-core returned HTTP 403 and was not used. developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/autocomplete and the aria-describedby page under Global_attributes returned HTTP 404, so the MDN pages under Reference/Attributes and Web/Accessibility/ARIA were used instead. The WCAG page for dimensions of motion returned HTTP 404 and was not used. The W3C assistive technology list returned HTTP 404.

This session was run out of order at the user's request. Sessions S11 to S14 were not done when this one started.

Gaps are listed in Source gaps.

---

## 1. Semantic HTML

**Plain explanation.** Semantic HTML means choosing the element whose name says what the content is. MDN says: "Use semantic HTML, aka "The right element for the right job", because the browser provides so many built-in accessibility hooks." A native `<button>` already responds to the mouse, the keyboard, a finger and voice commands. MDN describes it as "an interactive element activated by a user with a mouse, keyboard, finger, voice command, or other assistive technology." The ARIA guide says the same thing about native elements: "native elements have built-in keyboard accessibility, roles and states."

**Say it to the interviewer.** "I pick the element that matches the job: a real button for an action, a real link for navigation, and a main element for the page content. That gives me keyboard focus, the right role and the right announcement without extra code. A div with a click handler gets none of that by default, so I would have to add the role, the focus and the key handling myself. I also keep headings in a logical order, because screen reader users use them to move around the page."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: built-in behaviour and meaning. The ARIA guide: "native elements have built-in keyboard accessibility, roles and states."
- Gain: landmarks come for free. The ARIA guide: "HTML landmark elements (<main>, <header>, <nav>, etc.) have built-in implicit ARIA roles, so there is no need to duplicate them."
- Cost: a native element can clash with the design. The W3C guide allows an exception: "If the visual design constraints rule out the use of a particular native element, because the element cannot be styled as required." Then ARIA is needed.
- The advice to use exactly one `h1` per page is NEEDS SOURCE. The opened pages do not say it.
- The claim that a div with a click handler "is not a button" is only partly covered. The keyboard guide quoted in follow-up 1 supports the manual steps, but no page states the rule in those words. NEEDS SOURCE.

**Likely follow-ups.**
1. *Why is a div with a click handler not a button?* The keyboard guide says: "Authors can also make a <div> or <span> keyboard accessible by adding a tabindex of 0." That is extra work that a native `<button>` does not need, as the MDN button page shows. Source: [MDN, Keyboard-navigable JavaScript widgets](https://developer.mozilla.org/en-US/docs/Web/Accessibility/Guides/Keyboard-navigable_JavaScript_widgets) and [MDN, button element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button).
2. *Why does heading order matter?* The WAI checks say: "Screen reader users often use page headings as a way to navigate a web page." Source: [W3C WAI, Easy Checks](https://www.w3.org/WAI/test-evaluate/easy-checks/).
3. *What is a landmark?* The MDN ARIA page says: "HTML landmark elements (<main>, <header>, <nav>, etc.) have built-in implicit ARIA roles, so there is no need to duplicate them." Source: [MDN, ARIA](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA).

**Sources**
- https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility/HTML (opened; title "HTML: A good basis for accessibility - Learn web development | MDN")
- https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button (opened; title "<button> HTML button element - HTML | MDN")
- https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA (opened; title "ARIA - Accessibility | MDN")
- https://developer.mozilla.org/en-US/docs/Web/Accessibility/Guides/Keyboard-navigable_JavaScript_widgets (opened; title "Keyboard-navigable JavaScript widgets - Accessibility | MDN")
- https://www.w3.org/TR/using-aria/ (opened; title "Using ARIA")
- https://www.w3.org/WAI/test-evaluate/easy-checks/ (opened; title "[Draft] Easy Checks – A First Review of Web Accessibility | Web Accessibility Initiative (WAI) | W3C")

---

## 2. ARIA Roles

**Plain explanation.** ARIA adds attributes that tell assistive technology what an element is and what state it is in. MDN says ARIA "supplements HTML so that interactions and widgets commonly used in applications can be passed to assistive technologies when there is not otherwise a mechanism." Roles such as `role` describe the element. States such as `aria-expanded` describe what it is doing. MDN: "The aria-expanded attribute is set on an element to indicate if a control is expanded or collapsed, and whether or not the controlled elements are displayed or hidden."

**Say it to the interviewer.** "I reach for ARIA only when no native element does the job. The first rule of ARIA is: if a native element has the semantics and behaviour I need, use it. When I do use ARIA, it has to match the real state of the control. A disclosure button that shows its panel must say `aria-expanded="true"`, and I update that attribute in the same change that opens the panel."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: ARIA covers widgets that HTML does not have. The MDN ARIA page: "ARIA roles can be used to describe elements that don't natively exist in HTML or those which exist but don't yet have wide browser support."
- Gain: states are exposed through the accessibility tree. The MDN ARIA page: "ARIA attributes enable modifying an element's states and properties as defined in the accessibility tree."
- Cost: change native semantics only when you must. The W3C guide: "Do not change native semantics, unless you really have to."
- Cost: keep states in sync. The instruction to keep `aria-expanded` in step with the panel is the author's own rule. NEEDS SOURCE: no opened page states it as a requirement.
- The tip's claim that "bad ARIA is worse than none" is NEEDS SOURCE. The opened pages do not say it.
- The claim that ARIA adds no keyboard behaviour of its own is NEEDS SOURCE.

**Likely follow-ups.**
1. *When should I use ARIA?* The W3C guide says: "If you can use a native HTML element or attribute with the semantics and behavior you require already built in, instead of re-purposing an element and adding an ARIA role, state or property to make it accessible, then do so." Source: [W3C, Using ARIA](https://www.w3.org/TR/using-aria/).
2. *What does aria-expanded tell a screen reader?* The MDN page says: "The aria-expanded attribute is set on an element to indicate if a control is expanded or collapsed, and whether or not the controlled elements are displayed or hidden." Source: [MDN, aria-expanded attribute](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-expanded).
3. *Can ARIA change what a native element is?* The W3C guide says: "Do not change native semantics, unless you really have to." Source: [W3C, Using ARIA](https://www.w3.org/TR/using-aria/).

**Sources**
- https://www.w3.org/TR/using-aria/ (opened; title "Using ARIA")
- https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA (opened; title "ARIA - Accessibility | MDN")
- https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-expanded (opened; title "ARIA: aria-expanded attribute - ARIA | MDN")

---

## 3. Keyboard Navigation

**Plain explanation.** Keyboard navigation means every function works with a keyboard alone. WCAG 2.1.1 says: "Everything can be done with a keyboard except freehand movements." By default, Tab moves between links and form controls. Custom widgets need more. MDN: "Web applications often use JavaScript to mimic desktop widgets such as menus, tree views, rich text fields, and tab panels." For those widgets, the page has to handle the arrow keys itself: "Once keyboard focus lands on the containing <ul> element, the JavaScript developer must programmatically manage focus and respond to arrow keys."

**Say it to the interviewer.** "I test every page with the keyboard alone and check that Tab reaches each control in a sensible order. Menus and other composite widgets use arrow keys inside them. Esc closes an overlay. I never use a positive tabindex, because it puts those elements ahead of everything else and breaks the order for the whole page. The focus outline must stay visible."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: one way of working for every user. WCAG 2.1.1 says: "Everything can be done with a keyboard except freehand movements."
- Gain: a visible focus indicator helps keyboard users see where they are. WCAG 2.4.7 says: "Any keyboard operable user interface has a mode of operation where the keyboard focus indicator is visible."
- Cost: custom widgets need code for arrow keys. The MDN quote above shows that the developer must manage it.
- Cost: positive tabindex values break the order. MDN: "Elements with a positive tabindex are put before the default interactive elements on the page, which means page authors will have to set (and maintain) tabindex values for all focusable elements on the page whenever they use one or more positive values for tabindex."
- The Enter and Space behaviour for each control is NEEDS SOURCE. The opened pages do not list the keys for each control.
- The advice "test by unplugging your mouse" is NEEDS SOURCE.

**Likely follow-ups.**
1. *What does tabindex="-1" do?* The MDN page says: "tabindex="-1" may be useful for elements that should not be navigated to directly using the Tab key, but need to have keyboard focus set to them." Source: [MDN, tabindex global attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/tabindex).
2. *Why should I avoid positive tabindex?* The keyboard guide says: "Avoid using positive values for tabindex." Source: [MDN, Keyboard-navigable JavaScript widgets](https://developer.mozilla.org/en-US/docs/Web/Accessibility/Guides/Keyboard-navigable_JavaScript_widgets).
3. *What must a focus indicator do?* WCAG 2.4.7 says: "Any keyboard operable user interface has a mode of operation where the keyboard focus indicator is visible." Source: [W3C WAI, Understanding 2.4.7 Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html).

**Sources**
- https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html (opened; title "Understanding Success Criterion 2.1.1: Keyboard | WAI | W3C")
- https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html (opened; title "Understanding Success Criterion 2.4.7: Focus Visible | WAI | W3C")
- https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/tabindex (opened; title "tabindex HTML global attribute - HTML | MDN")
- https://developer.mozilla.org/en-US/docs/Web/Accessibility/Guides/Keyboard-navigable_JavaScript_widgets (opened; title "Keyboard-navigable JavaScript widgets - Accessibility | MDN")

---

## 4. Focus Management

**Plain explanation.** Focus is the element that receives keyboard input. When a dialog opens, a route changes or new content appears, focus has to go somewhere sensible, or the user loses their place. The dialog pattern from the W3C says: "When a dialog opens, focus moves to an element inside the dialog." It also says: "When a dialog closes, focus returns to the element that invoked the dialog unless either:" and then lists the exceptions on the page. MDN adds that when a dialog opens, "the browser, by default, gives focus to the first element that can be focused within the dialog."

**Say it to the interviewer.** "When a dialog opens, focus moves inside it, to the control the user most likely needs. Tab stays inside while the dialog is open. When the dialog closes, focus goes back to the button that opened it. After a route change in a single-page app, I move focus to the new page heading so a screen reader announces where the user is now. Only a modal traps focus. A non-modal panel does not."

The rule for moving focus to the heading after a single-page app route change is NEEDS SOURCE (see Trade-offs).

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: users keep their place. The dialog pattern's focus return is what makes this work: "When a dialog closes, focus returns to the element that invoked the dialog unless either:"
- Cost: a modal has to keep focus inside. The dialog pattern says: "That is, Tab and Shift + Tab do not move focus outside the dialog."
- Cost: the page behind a modal must be inert. MDN on `showModal()`: "Elements inside the same document as the dialog, except the dialog and its descendants, become inert (as if the inert attribute is specified)."
- The rule to focus the heading after navigation in a single-page app is NEEDS SOURCE.
- The rule for moving focus when dynamic content changes is NEEDS SOURCE.

**Likely follow-ups.**
1. *Where should focus go when a dialog opens?* The dialog pattern says: "Generally, focus is initially set on the first focusable element." It adds: "However, the most appropriate focus placement will depend on the nature and size of the content." Source: [W3C APG, Dialog (Modal) Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialogmodal/).
2. *What keeps focus inside a modal?* The dialog pattern says: "However, unlike most non-modal dialogs, modal dialogs do not provide means for moving keyboard focus outside the dialog window without closing the dialog." Source: [W3C APG, Dialog (Modal) Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialogmodal/).
3. *What happens to the page behind an open modal?* MDN on `showModal()`: "Elements inside the same document as the dialog, except the dialog and its descendants, become inert (as if the inert attribute is specified)." Source: [MDN, HTMLDialogElement: showModal() method](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal).

**Sources**
- https://www.w3.org/WAI/ARIA/apg/patterns/dialogmodal/ (opened; title "Dialog (Modal) Pattern | APG | WAI | W3C")
- https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog (opened; title "<dialog> HTML dialog element - HTML | MDN")
- https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal (opened; title "HTMLDialogElement: showModal() method - Web APIs | MDN")

---

## 5. Screen Readers

**Plain explanation.** A screen reader is software that reads the page aloud from the accessibility tree, a structured version of the page that the browser builds. MDN describes ARIA states as "defined in the accessibility tree." Users move around the page with headings and links. The W3C checks say: "Screen reader users often use page headings as a way to navigate a web page." The names of the products in the topic text (NVDA, JAWS, VoiceOver, TalkBack) are NEEDS SOURCE: the opened pages do not list them.

**Say it to the interviewer.** "A screen reader does not see the page. It reads the accessibility tree, so I check what it announces, not only what the code says. I make sure headings and link text make sense when read on their own, because many users jump between them. Before release, I test with at least one screen reader on a real device."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: manual tests with a screen reader find problems that code checks miss. This claim is NEEDS SOURCE: the axe page was not reachable, and the opened pages do not make the comparison.
- Cost: testing takes time and skill. NEEDS SOURCE.
- Link text should describe the destination. WCAG 2.4.4 says: "Provide descriptive names or context for all links."
- The claim that users navigate "by headings, landmarks and links" is only partly covered. Headings are quoted in follow-up 2. Landmarks and links are NEEDS SOURCE for the wording.
- The advice to test with VoiceOver or NVDA is NEEDS SOURCE.

**Likely follow-ups.**
1. *Why does link text need to work out of context?* WCAG 2.4.4 says: "Provide descriptive names or context for all links." Source: [W3C WAI, Understanding 2.4.4 Link Purpose (In Context)](https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context.html).
2. *Why do headings matter to screen reader users?* The WAI checks say: "Headings communicate the organization of the content on the page, like a table of contents. Screen reader users often use page headings as a way to navigate a web page." Source: [W3C WAI, Easy Checks](https://www.w3.org/WAI/test-evaluate/easy-checks/).
3. *What does a screen reader read?* The MDN ARIA page says that ARIA states are "defined in the accessibility tree." Source: [MDN, ARIA](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA).

**Sources**
- https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context.html (opened; title "Understanding Success Criterion 2.4.4: Link Purpose (In Context) | WAI | W3C")
- https://www.w3.org/WAI/test-evaluate/easy-checks/ (opened; title "[Draft] Easy Checks – A First Review of Web Accessibility | Web Accessibility Initiative (WAI) | W3C")
- https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA (opened; title "ARIA - Accessibility | MDN")

---

## 6. Color Contrast

**Plain explanation.** Text has to stand out from its background. WCAG 1.4.3 (Level AA) says: "The visual presentation of text and images of text has a contrast ratio of at least 4.5:1, except for the following:" Large text has a lower bar: "Large-scale text and images of large-scale text have a contrast ratio of at least 3:1;" The WCAG page defines large text as: "text is at least 18 point if not bold and at least 14 point if bold." WCAG 1.4.11 (Level AA) sets 3:1 for meaningful visual cues: "Ensure meaningful visual cues achieve 3:1 against the background."

**Say it to the interviewer.** "Body text needs a contrast ratio of at least 4.5 to 1 against its background. Large text, meaning at least 18 point or 14 point bold, needs 3 to 1. Icons and other visual cues that carry meaning also need 3 to 1. I never use colour alone to show an error or a state. I add text or an icon too. I check the ratios with a contrast checker during design, not at the end."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: text is readable for more people. The WAI checks say: "Some people cannot read text or find elements if there is insufficient contrast between colors."
- Gain: a second signal helps everyone. WCAG 1.4.1 says: "Color is not the only way of distinguishing information."
- Cost: the palette has to meet the ratios. The cost to brand colour choices is NEEDS SOURCE.
- Cost: the exceptions in WCAG 1.4.3 are specific and must be read. The WCAG page lists them after "except for the following:".

**Likely follow-ups.**
1. *Does 4.5:1 apply to all text?* WCAG 1.4.3 says: "The visual presentation of text and images of text has a contrast ratio of at least 4.5:1, except for the following:" Source: [W3C WAI, Understanding 1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
2. *What counts as large text?* The WCAG page says: "text is at least 18 point if not bold and at least 14 point if bold." Source: [W3C WAI, Understanding 1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
3. *Is colour alone enough to signal an error?* WCAG 1.4.1 says: "Color is not the only way of distinguishing information." Source: [W3C WAI, Understanding 1.4.1 Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html).

**Sources**
- https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html (opened; title "Understanding Success Criterion 1.4.3: Contrast (Minimum) | WAI | W3C")
- https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html (opened; title "Understanding Success Criterion 1.4.1: Use of Color | WAI | W3C")
- https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html (opened; title "Understanding Success Criterion 1.4.11: Non-text Contrast | WAI | W3C")
- https://www.w3.org/WAI/test-evaluate/easy-checks/ (opened; title "[Draft] Easy Checks – A First Review of Web Accessibility | Web Accessibility Initiative (WAI) | W3C")

---

## 7. Alt Text

**Plain explanation.** Alt text is the text alternative for an image, which a screen reader reads aloud when the user cannot see the image. WAI says: "Images must have text alternatives that describe the information or function represented by them. This ensures that images can be used by people with various disabilities." Decorative images get an empty alt: "Provide a null text alternative (alt="") when the only purpose of an image is to add visual decoration to the page, rather than to convey information that is important to understanding the page." An image used as a button describes the action: "The text alternative of an image used as a link or as a button should describe the functionality of the link or button rather than the visual image."

**Say it to the interviewer.** "I ask what the image is for. If it carries information, the alt says that information. If it is decoration, alt is empty so a screen reader skips it. If the image is a button or a link, the alt names the action, like "Print", not "printer icon". For a chart, I give a short text summary or a data table (NEEDS SOURCE)."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: people who cannot see the image get the same information. The WAI tutorial quoted above says the text alternative "ensures that images can be used by people with various disabilities."
- Cost: the author must judge the context. WAI: "The text alternative needs to be determined by the author, depending on the usage, context, and content of an image."
- Cost: charts and complex images need more work. The advice to give a summary or data table is NEEDS SOURCE.
- The advice to describe the function, not the picture ("image of" is a weak start) is covered by the functional image quote, not by a separate rule.

**Likely follow-ups.**
1. *When should alt be empty?* WAI says: "Decorative images: Provide a null text alternative (alt="") when the only purpose of an image is to add visual decoration to the page, rather than to convey information that is important to understanding the page." Source: [W3C WAI, Images Tutorial](https://www.w3.org/WAI/tutorials/images/).
2. *What should an icon-only button say?* WAI says: "The text alternative of an image used as a link or as a button should describe the functionality of the link or button rather than the visual image." Source: [W3C WAI, Images Tutorial](https://www.w3.org/WAI/tutorials/images/).
3. *How long should alt text be?* The WAI checks say: "Image alternative text (“alt text”) is a short description that conveys the purpose of an image." Source: [W3C WAI, Easy Checks](https://www.w3.org/WAI/test-evaluate/easy-checks/).

**Sources**
- https://www.w3.org/WAI/tutorials/images/ (opened; title "Images Tutorial | Web Accessibility Initiative (WAI) | W3C")
- https://www.w3.org/WAI/test-evaluate/easy-checks/ (opened; title "[Draft] Easy Checks – A First Review of Web Accessibility | Web Accessibility Initiative (WAI) | W3C")

---

## 8. Forms and Labels

**Plain explanation.** Every form control needs a name that assistive technology can read. That name is a label, tied to the control. WAI says: "A label and a form control should be associated with each other either implicitly or explicitly." It advises: "Whenever possible, use the label element to associate text with form elements explicitly." Errors also have to be announced in words. WCAG 3.3.1 says: "Provide descriptive notification of errors."

**Say it to the interviewer.** "Every input has a visible label tied to it with a `label` element and `for`, which must match the input's `id`. When validation fails, I show an error summary that links to each field, and I connect each field's error with `aria-describedby`. I never use placeholder text as the label, because it disappears while the user types."

**Real-world example.** GOV.UK Design System, the UK government's design system. Its text input page says: "Do not use placeholder text in place of a label, or for hints or examples, as:" and gives the reasons "it vanishes when the user starts typing, which can cause problems for users with memory conditions or when reviewing answers" and "not all screen readers read it out". Its error summary page says: "When a user makes an error, you must show both an error summary and an Error message component next to each answer that contains an error."

**Trade-offs.**
- Gain: a label gives a bigger click area and a clear name. WAI: "Web browsers provide the label as a larger clickable area, for example, to select or activate the control."
- Gain: marking required fields helps everyone. The WAI checks say: "Marking which fields are required in a form makes it easier for everyone to complete forms."
- Gain: keeping autocomplete tokens lets the browser fill fields. WCAG 1.3.5 says: "The HTML autocomplete attribute only accepts a certain number of specific well-defined fixed values."
- Cost: error summaries add UI and code. The cost is NEEDS SOURCE: the GOV.UK pages require the pattern, but the trade-off is not stated.

**Likely follow-ups.**
1. *Why not use placeholder text as the label?* The GOV.UK page says the placeholder "vanishes when the user starts typing, which can cause problems for users with memory conditions or when reviewing answers". Source: [GOV.UK Design System, Text input](https://design-system.service.gov.uk/components/text-input/).
2. *How do I link an error to its field?* The MDN page says: "The global aria-describedby attribute identifies the element (or elements) that describes the element on which the attribute is set." The GOV.UK error summary page says: "link to each of the answers that have validation errors". Source: [MDN, aria-describedby attribute](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-describedby) and [GOV.UK Design System, Error summary](https://design-system.service.gov.uk/components/error-summary/).
3. *What does autocomplete do?* The MDN page says: "The HTML autocomplete attribute lets web developers specify what if any permission the user agent has to provide automated assistance in filling out form field values, as well as guidance to the browser as to the type of information expected in the field." Source: [MDN, autocomplete attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete).

**Sources**
- https://www.w3.org/WAI/tutorials/forms/labels/ (opened; title "Labeling Controls | Web Accessibility Initiative (WAI) | W3C")
- https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html (opened; title "Understanding Success Criterion 3.3.1: Error Identification | WAI | W3C")
- https://www.w3.org/WAI/WCAG22/Understanding/identify-input-purpose.html (opened; title "Understanding Success Criterion 1.3.5: Identify Input Purpose | WAI | W3C")
- https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete (opened; title "autocomplete HTML attribute - HTML | MDN")
- https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-describedby (opened; title "ARIA: aria-describedby attribute - ARIA | MDN")
- https://design-system.service.gov.uk/components/ (opened; title "Components – GOV.UK Design System")
- https://design-system.service.gov.uk/components/text-input/ (opened; title "Text input – GOV.UK Design System")
- https://design-system.service.gov.uk/components/error-summary/ (opened; title "Error summary – GOV.UK Design System")
- https://www.w3.org/WAI/test-evaluate/easy-checks/ (opened; title "[Draft] Easy Checks – A First Review of Web Accessibility | Web Accessibility Initiative (WAI) | W3C")

---

## 9. Skip Links

**Plain explanation.** A skip link is the first interactive element on a page. The WAI checks say: "A skip link is the first interactive element on a page." Keyboard users can use it to jump past repeated navigation to the main content. WCAG 2.4.1 says: "A mechanism is available to bypass blocks of content that are repeated on multiple web pages." A skip link is one such mechanism.

**Say it to the interviewer.** "The first thing a keyboard user reaches is a "Skip to main content" link. It stays hidden until it gets focus, then it appears. It points at the main element, and I give that element tabindex="-1" so the focus really moves there. I do this on every page that repeats navigation, so keyboard users do not have to tab through the menu each time."

**Real-world example.** GOV.UK Design System, the UK government's design system. Its skip link page says: "All GOV.UK pages must include a skip link." It also says: "Including the skip link component gives users the option to bypass the top-level navigation links and jump to the main content on a page." And: "The skip link component is visually hidden until a keyboard press activates it."

**Trade-offs.**
- Gain: keyboard users skip past many links. The GOV.UK page: "Including the skip link component gives users the option to bypass the top-level navigation links and jump to the main content on a page."
- Gain: the target is reachable. MDN on tabindex: "tabindex="-1" may be useful for elements that should not be navigated to directly using the Tab key, but need to have keyboard focus set to them."
- Cost: the link adds one more element to maintain. NEEDS SOURCE: the opened pages do not describe the maintenance cost.
- The claim that the skip link should not sit in a navigation region is supported by the GOV.UK page: "Do not wrap the skip link in a <nav> region, or move it inside the header."

**Likely follow-ups.**
1. *Where should the skip link go?* The GOV.UK page says: "Usually, you should place the skip link immediately after the opening <body> tag." Source: [GOV.UK Design System, Skip link](https://design-system.service.gov.uk/components/skip-link/).
2. *Why does the main element need tabindex="-1"?* The MDN page says: "tabindex="-1" may be useful for elements that should not be navigated to directly using the Tab key, but need to have keyboard focus set to them." Source: [MDN, tabindex global attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/tabindex).
3. *Is a skip link required?* WCAG 2.4.1 says: "A mechanism is available to bypass blocks of content that are repeated on multiple web pages." A skip link is one mechanism that meets this. Source: [W3C WAI, Understanding 2.4.1 Bypass Blocks](https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html).

**Sources**
- https://design-system.service.gov.uk/components/skip-link/ (opened; title "Skip link – GOV.UK Design System")
- https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html (opened; title "Understanding Success Criterion 2.4.1: Bypass Blocks | WAI | W3C")
- https://www.w3.org/WAI/test-evaluate/easy-checks/ (opened; title "[Draft] Easy Checks – A First Review of Web Accessibility | Web Accessibility Initiative (WAI) | W3C")
- https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/tabindex (opened; title "tabindex HTML global attribute - HTML | MDN")

---

## 10. Reduced Motion

**Plain explanation.** The `prefers-reduced-motion` media feature reads a device setting. MDN says: "The prefers-reduced-motion CSS media feature is used to detect if a user has enabled a setting on their device to minimize the amount of non-essential motion." The setting tells the page that the user "prefers an interface that removes, reduces, or replaces motion-based animations." In CSS, the reduced rule is written as "@media (prefers-reduced-motion: reduce)". The value "no-preference" means that the user has made no choice: MDN says it "Indicates that a user has made no preference known on the device."

**Say it to the interviewer.** "People can get sick from motion effects, so I respect the device setting. Non-essential animation gets a reduced version: a fade or a static change instead of a slide or a zoom. I skip parallax and auto-playing motion in that mode. Motion that the content needs to convey stays. Moving or auto-updating content that runs on its own also needs a way to pause it under WCAG 2.2.2."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: fewer people are affected by motion. MDN: "Readers with vestibular motion disorders may wish to enable the reduce motion feature on their device before viewing the animation."
- Cost: each animation needs a reduced version. The design work is NEEDS SOURCE: the opened pages do not describe it.
- Cost: essential motion must stay. WCAG 2.3.3 says: "Motion animation triggered by interaction can be disabled, unless the animation is essential to the functionality or the information being conveyed."
- The advice to replace parallax with a static alternative is NEEDS SOURCE. No opened page names parallax.

**Likely follow-ups.**
1. *Who is affected by motion?* WCAG 2.3.3 says: "People can get sick from motion effects." MDN says: "Readers with vestibular motion disorders may wish to enable the reduce motion feature on their device before viewing the animation." Source: [W3C WAI, Understanding 2.3.3 Animation from Interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) and [MDN, prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion).
2. *What does "no-preference" mean?* The MDN page says: "Indicates that a user has made no preference known on the device." Source: [MDN, prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion).
3. *Does auto-playing content count?* WCAG 2.2.2 says: "For moving, blinking, scrolling, or auto-updating information, all of the following are true:" and then lists the conditions, including that it starts automatically. Source: [W3C WAI, Understanding 2.2.2 Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion (opened; title "prefers-reduced-motion CSS media feature - CSS | MDN")
- https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html (opened; title "Understanding Success Criterion 2.3.3: Animation from Interactions | WAI | W3C")
- https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html (opened; title "Understanding Success Criterion 2.2.2: Pause, Stop, Hide | WAI | W3C")

---

## Source gaps

- The axe-core repository (github.com/dequelabs/axe-core) returned HTTP 403, so it was not used. Its claims are not in this file.
- MDN's Global_attributes pages for autocomplete and aria-describedby returned HTTP 404. The Reference/Attributes and Web/Accessibility/ARIA pages were used instead.
- The WCAG dimensions-of-motion page returned HTTP 404 and was not used.
- The W3C assistive technology list returned HTTP 404. The names NVDA, JAWS, VoiceOver and TalkBack are NEEDS SOURCE.
- Not verified, all tagged NEEDS SOURCE: exactly one h1 per page; a div with a click handler "is not a button" as a rule; "bad ARIA is worse than none"; keeping ARIA states in sync as a requirement; ARIA adds no keyboard behaviour; Enter and Space behaviour for each control; "test by unplugging your mouse"; focusing the heading after single-page app navigation; moving focus when dynamic content changes; comparing automated and manual testing; the cost of testing with a screen reader; the test advice (VoiceOver or NVDA); charts need a summary or data table; the cost of error summaries; the maintenance cost of a skip link; the design cost of reduced-motion alternatives; replacing parallax; the cost to brand colour choices.
- No real-world example was verified for topics 1 to 7 and 10. Those topics say "No public example verified yet."
