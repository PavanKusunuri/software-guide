/* HTML & CSS track: 10 lessons on layout, HTML5, graphics, Sass and the shadow DOM. Labs: labs3.jsx. */
const P = (id, label, kind) => ({ id, label, kind });

export const CSS_TRACK = {
  id: 'css', icon: '🎨', name: 'HTML & CSS',
  headline: 'HTML & CSS for interviews: the box, the layers and the layout',
  intro: 'Frontend interviews often begin here, and strong React developers fail here. How wide is this box? Why is the menu behind the banner? Which rule wins? Each lesson lets you change real CSS and see the browser react.',
  cats: {
    layout: { id: 'layout', label: 'Boxes & positions', icon: '📦', color: '#4cc9f0', blurb: 'The box model, positioning, z-index and which rule wins.' },
    responsive: { id: 'responsive', label: 'Layout & responsive design', icon: '📱', color: '#3ddc84', blurb: 'Flexbox, grid, media queries and mobile-first.' },
    html: { id: 'html', label: 'Modern HTML', icon: '🏷️', color: '#f5c542', blurb: 'Semantic elements, form inputs, browser APIs, images and graphics.' },
    tools: { id: 'tools', label: 'Sass & encapsulation', icon: '🧰', color: '#b57bff', blurb: 'Preprocessors, and styles that cannot leak.' },
  },
  lessons: [
    {
      id: 'box-model', cat: 'layout', icon: '📦', title: 'The Box Model in Depth',
      tagline: 'Every element is a box: content, padding, border, margin.',
      covers: ['Box Model', 'box-sizing', 'Margin Collapse', 'block vs inline'], lab: 'boxModel',
      definition: 'The **box model** describes how the browser calculates the size of an element. From the inside out: **content**, **padding** (space inside the border), **border**, **margin** (space outside the border). `box-sizing` decides whether `width` means only the content or everything up to the border.',
      realWorld: { title: 'two columns of 50% that did not fit', text: 'A page had two columns with `width: 50%`. When a designer asked for 16px of padding, the second column jumped below the first. The padding was **added** to the 50%, so the two were wider than the page. One line, `box-sizing: border-box`, fixed it. This is why nearly every project starts with that line.' },
      problem: 'An element has `width: 200px; padding: 20px; border: 5px solid; margin: 10px`. How wide is it on the screen, and how much room does it take?',
      sim: { sims: [
        { label: 'The calculation',
          code: ".card {\n  width: 200px;\n  padding: 20px;\n  border: 5px solid;\n  margin: 10px;\n  box-sizing: content-box;   /* the default */\n  /* box-sizing: border-box; */\n}",
          panels: [P('calc', 'Width', 'list'), P('sum', 'Result', 'list')],
          steps: [
            { l: 2, say: 'With the default, `width` sets only the **content**.', set: { calc: ['content 200'], sum: ['!200px'] } },
            { l: 3, say: 'The padding is added on the left **and** on the right.', set: { calc: ['content 200', '!padding 20 + 20'], sum: ['!240px'] } },
            { l: 4, say: 'So is the border. The visible box is now 250px wide.', set: { calc: ['content 200', 'padding 20 + 20', '!border 5 + 5'], sum: ['!250px visible'] } },
            { l: 5, say: 'The margin is not part of the visible box, but it takes up room: 270px.', set: { calc: ['content 200', 'padding 20 + 20', 'border 5 + 5', '!margin 10 + 10'], sum: ['250px visible', '!270px occupied'] } },
            { l: 7, say: 'With `border-box`, `width` means the visible box: **200px**. The content shrinks to 150px instead.', set: { calc: ['!content 150', 'padding 20 + 20', 'border 5 + 5', 'margin 10 + 10'], sum: ['!200px visible', '220px occupied'] } },
          ] },
        { label: 'Margin collapse',
          code: "h2 { margin-bottom: 30px; }\np  { margin-top: 20px; }\n\n.box { display: flex; flex-direction: column; }",
          panels: [P('m', 'Margins', 'list'), P('gap', 'Real distance', 'list')],
          steps: [
            { l: [1, 2], say: 'A heading with 30px below it, then a paragraph with 20px above it. 50px together?', set: { m: ['h2 bottom 30', 'p top 20'], gap: ['50px?'] } },
            { l: [1, 2], say: 'No: **30px**. Vertical margins of neighbouring blocks **collapse**, and the larger one wins.', set: { gap: ['!30px'] } },
            { l: 2, say: 'It also happens between a parent and its first child, if no padding or border is between them. The child\'s margin then appears *outside* the parent.', set: { m: ['parent top 0', 'first child top 20'], gap: ['!parent moves down 20px'] } },
            { l: 4, say: 'In flex and grid containers, margins never collapse. That is one more reason to use `gap` there.', set: { m: ['h2 bottom 30', 'p top 20'], gap: ['!50px'] } },
          ] },
      ] },
      idea: [
        '`content-box` (default): visible width = width + padding + border. `border-box`: visible width = width. Set `*, *::before, *::after { box-sizing: border-box; }` once and forget about it.',
        '**Padding or margin?** Padding is inside: it shows the background and can be clicked. Margin is outside: it is transparent and separates neighbours. For a bigger touch target you need padding.',
        '**block vs inline vs inline-block.** A block starts on a new line and takes the full width. An inline element (`span`, `a`) flows with the text and **ignores** `width`, `height` and the effect of vertical margins on the lines around it. `inline-block` flows with the text and respects all of them.',
        '`outline` and `box-shadow` are drawn over the page and take **no** space. So use them for focus and hover effects. A border that appears on hover makes everything jump.',
        'In JavaScript: `offsetWidth` includes padding and border, `clientWidth` includes padding but not the border, and `getBoundingClientRect()` returns the size after transforms.',
      ],
      remember: ['Content, padding, border, margin.', 'border-box: what you write is what you see.', 'Vertical margins collapse, the larger wins.', 'outline and shadow take no space.'],
      pitfalls: ['`width: 100%` plus padding without `border-box`: a horizontal scrollbar.', 'Setting width or height on a `span` and wondering why nothing happens.', '`height: 100px` for text: longer text runs out of the box. Use `min-height`.', 'Percent padding: it refers to the **width** of the parent, also for top and bottom.'],
      code: { title: 'A sensible start for every project', lang: 'css', src: `*, *::before, *::after { box-sizing: border-box; }
* { margin: 0; }
img, video, svg { display: block; max-width: 100%; }      /* no gap below, no overflow */

.card {
  inline-size: min(100%, 320px);                          /* never wider than its parent */
  padding: 16px 20px;                                     /* top/bottom  left/right */
  border: 1px solid #d0d7e2;
  border-radius: 12px;
}
.stack > * + * { margin-block-start: 16px; }              /* one direction only: nothing to collapse */

.button { padding: 12px 20px; }                           /* padding = larger click area */
.button:hover { box-shadow: 0 0 0 2px currentColor; }     /* no jump, unlike a border */
.button:focus-visible { outline: 3px solid #2563eb; outline-offset: 2px; }` },
      interview: [
        { q: 'Explain the CSS box model.', a: 'Every element is a box of content, padding, border and margin, from the inside out. By default `width` covers only the content, so padding and border are added. With `box-sizing: border-box` they are included in the width.' },
        { q: 'What is margin collapse?', a: 'Vertical margins of neighbouring block elements do not add up. The larger one is used. It also happens between a parent and its first or last child. It does not happen in flex or grid containers, or when padding or a border lies between them.' },
        { q: 'inline vs block vs inline-block?', a: 'Block: new line, full width, accepts width and height. Inline: stays in the text, ignores width and height. Inline-block: stays in the text but accepts width, height, padding and margin like a block.' },
      ],
      quiz: { q: '`box-sizing: border-box; width: 300px; padding: 20px; border: 10px solid`. How wide is the content?', options: ['300px', '240px', '360px', '260px'], answer: 1, why: '300 minus 2 × 20 padding minus 2 × 10 border = 240px.', notes: ['That is the visible box, including padding and border.', '', 'That is the visible width with `content-box`.', 'Here the border was forgotten.'] },
    },

    {
      id: 'position-zindex', cat: 'layout', icon: '📌', title: 'Position & z-index',
      tagline: 'Static, relative, absolute, fixed, sticky, and why z-index: 9999 does not help.',
      covers: ['position', 'z-index', 'Stacking Context', 'Sticky & Fixed'], lab: 'position',
      definition: '`position` decides **what an element is placed relative to**, and whether it keeps its space in the layout. `z-index` decides the order in depth, but only within the same **stacking context**: a group of layers that is painted as one unit.',
      realWorld: { title: 'the menu behind the banner', text: 'A dropdown with `z-index: 9999` disappeared behind a banner with `z-index: 2`. Somebody tried 99999. The reason: the header around the menu had a small fade-in with `opacity: 0.99`, which creates a stacking context with level 0. The menu was the highest layer *inside the header*, and the header as a whole was below the banner. One line on the header solved it.' },
      problem: 'A chat button should stay in the bottom right corner of the window, a badge should sit on the corner of an icon, and a table header should stick while scrolling. Which `position` for which, and what do they refer to?',
      sim: { sims: [
        { label: 'What does it refer to?',
          code: ".static   { position: static; }\n.relative { position: relative; top: 10px; }\n.absolute { position: absolute; top: 0; right: 0; }\n.fixed    { position: fixed; bottom: 16px; right: 16px; }\n.sticky   { position: sticky; top: 0; }",
          panels: [P('ref', 'Placed relative to', 'list'), P('space', 'Keeps its space?', 'list'), P('use', 'Typical use', 'list')],
          steps: [
            { l: 1, say: '**static** is the default: normal flow. `top`, `left` and `z-index` have no effect.', set: { ref: ['normal flow'], space: ['yes'], use: ['almost everything'] } },
            { l: 2, say: '**relative** moves the element away from its own normal place. The gap stays. Mostly it is used as an anchor for absolute children.', set: { ref: ['!its own normal place'], space: ['yes'], use: ['!anchor for a badge'] } },
            { l: 3, say: '**absolute** leaves the flow, and neighbours move up. It refers to the nearest ancestor that is **not static**. If there is none, to the page.', set: { ref: ['!nearest positioned ancestor'], space: ['!no'], use: ['!badge, tooltip, dropdown'] } },
            { l: 4, say: '**fixed** refers to the window and stays put while scrolling.', set: { ref: ['!viewport'], space: ['no'], use: ['!chat button, cookie banner'] } },
            { l: 5, say: '**sticky** is a mixture: normal at first, then it sticks when it reaches `top: 0`, until its **parent** scrolls out of view.', set: { ref: ['!scroll container'], space: ['!yes'], use: ['!table header, section title'] } },
          ] },
        { label: 'Stacking contexts',
          code: "<header style=\"opacity: .99\">          <!-- z-index: auto -->\n  <nav style=\"position:absolute; z-index:9999\">Menu</nav>\n</header>\n<div class=\"banner\" style=\"position:relative; z-index:2\">Sale</div>",
          panels: [P('root', 'Layers of the page', 'stack'), P('head', 'Layers in the header', 'stack')],
          steps: [
            { l: 2, say: 'The menu has 9999. It should be on top of everything, should it not?', set: { root: ['banner (2)', 'menu (9999)?'], head: [] } },
            { l: 1, say: '`opacity` below 1 creates a **stacking context**. The header is now one closed package with level 0.', set: { root: ['!header (0)', 'banner (2)'], head: ['menu (9999)'] } },
            { l: 2, say: 'The 9999 counts only **inside** the package.', set: { head: ['!menu (9999): top, in here'] } },
            { l: 4, say: 'On the page, 0 and 2 are compared. The banner wins, with the whole menu below it.', set: { root: ['header (0)', '!banner (2) wins'] } },
            { l: 1, say: 'The fix goes on the **header**: `position: relative; z-index: 3`. Or place the menu elsewhere in the document (a React portal, or the browser\'s top layer with `popover`).', set: { root: ['banner (2)', '!header (3)'] } },
          ] },
      ] },
      idea: [
        'The classic pair: parent `position: relative`, child `position: absolute`. The child is then placed in the corners of the parent.',
        '`z-index` works on positioned elements and on flex and grid items. A new stacking context is created, among others, by: position with a z-index, `fixed`, `sticky`, `opacity` below 1, `transform`, `filter`, and `isolation: isolate`. The last one exists only for this purpose.',
        '`fixed` has an exception: if an ancestor has a `transform` or `filter`, the element refers to **that ancestor** and no longer to the window.',
        '**Sticky does not work?** Three causes: no `top` (or another edge) was set, an ancestor has `overflow: hidden` or `auto`, or the parent is only as tall as the element itself, so there is no room to stick.',
        'Modals should use `<dialog>` with `showModal()`, small menus the `popover` attribute. The browser puts both in the **top layer**, above every z-index.',
      ],
      remember: ['absolute: nearest positioned ancestor.', 'fixed: window. sticky: until the parent ends.', 'z-index counts only within its stacking context.', '`isolation: isolate` keeps a component\'s layers private.'],
      pitfalls: ['Forgetting `position: relative` on the parent: the badge lands in the corner of the page.', 'Fighting with ever larger z-index numbers.', 'Building whole page layouts with `absolute`: nothing adapts to longer text.', 'A fixed bar that covers content. Add padding at the bottom of the page.'],
      code: { title: 'Badge, chat button, sticky header, private layers', lang: 'css', src: `/* Badge on the corner of an icon */
.icon  { position: relative; }
.badge { position: absolute; inset-block-start: -6px; inset-inline-end: -6px; }

/* Always visible at the bottom right of the window */
.chat {
  position: fixed;
  right: max(16px, env(safe-area-inset-right));
  bottom: max(16px, env(safe-area-inset-bottom));      /* phones with a home bar */
  z-index: 10;
}

/* Table header that stays while scrolling */
.table-wrap { max-height: 60vh; overflow: auto; }      /* this is the scroll container */
th { position: sticky; top: 0; background: white; }    /* needs a background */

/* Everything inside stays inside, whatever z-index it uses */
.card { isolation: isolate; }

/* Name your levels instead of guessing numbers */
:root { --z-sticky: 10; --z-dropdown: 20; --z-toast: 30; }

/* Centre something over its parent */
.overlay { position: absolute; inset: 0; display: grid; place-items: center; }` },
      interview: [
        { q: 'Explain the CSS positions: static, relative, absolute, fixed and sticky.', a: 'Static: normal flow. Relative: moved from its own place, space kept. Absolute: out of the flow, placed relative to the nearest positioned ancestor. Fixed: relative to the window. Sticky: normal until it reaches an edge, then it sticks within its parent.' },
        { q: 'Why does z-index not work?', a: 'Usually because the element is static, or because it is inside another stacking context. Its z-index is only compared with siblings in the same context. Check the ancestors for `opacity`, `transform`, `filter` or a z-index of their own.' },
        { q: 'How do you keep an element visible at the bottom right of the page?', a: '`position: fixed; right: 16px; bottom: 16px` keeps it there while scrolling. If it should only be in the corner of a card, use `absolute` in a `relative` parent. If it is far down the page and has to be brought into view, call `scrollIntoView()`.' },
      ],
      quiz: { q: 'A child has `position: absolute; top: 0`, and none of its ancestors is positioned. Where does it go?', options: ['To the top of its parent', 'To the top of the page', 'It stays in the normal flow', 'To the top of the window, and it stays there while scrolling'], answer: 1, why: 'Without a positioned ancestor it refers to the initial containing block, which is the start of the page. Add `position: relative` to the parent.', notes: ['Only if the parent is positioned.', '', 'Absolute always leaves the flow.', 'That is `fixed`. An absolute element scrolls with the page.'] },
    },

    {
      id: 'selectors-specificity', cat: 'layout', icon: '🎯', title: 'Selectors, Specificity & the Cascade',
      tagline: 'Three numbers decide which rule wins.',
      covers: ['CSS Selectors', 'Specificity', 'Cascade & Inheritance', 'Pseudo-classes & Pseudo-elements'], lab: 'specificity',
      definition: 'A **selector** picks the elements that a rule applies to. If several rules set the same property, the **cascade** decides: first importance and layer, then **specificity** (ids, classes, elements), and finally the order in the file.',
      realWorld: { title: '47 times !important', text: 'A stylesheet began with `#sidebar .menu a`. To override it for one page, somebody needed a second id, then `!important`, then a more specific `!important`. Two years later the file contained 47 of them, and nobody dared to delete a rule. The team moved the old styles into a cascade layer. From then on, a single class was enough to override them.' },
      problem: 'A link is matched by `#nav a`, `.menu .link` and `a:hover`. All three set a colour. Which one do you see, and can you work it out without trying?',
      sim: {
        code: "a            { color: gray;  }   /* 0-0-1 */\n.link        { color: blue;  }   /* 0-1-0 */\n.menu .link  { color: green; }   /* 0-2-0 */\n#nav a       { color: red;   }   /* 1-0-1 */\n\n<nav id=\"nav\" class=\"menu\"><a class=\"link\">Home</a></nav>",
        panels: [P('score', 'ids - classes - elements', 'list'), P('win', 'Colour', 'list')],
        steps: [
          { l: 1, say: 'Count three groups: **ids**, **classes** (with attributes and pseudo-classes) and **elements** (with pseudo-elements). `a` is 0-0-1.', set: { score: ['a → 0-0-1'], win: ['gray'] } },
          { l: 2, say: 'One class beats any number of elements. It is not a decimal number: 0-1-0 is more than 0-0-15.', set: { score: ['a → 0-0-1', '!.link → 0-1-0'], win: ['!blue'] } },
          { l: 3, say: 'Two classes beat one.', set: { score: ['a → 0-0-1', '.link → 0-1-0', '!.menu .link → 0-2-0'], win: ['!green'] } },
          { l: 4, say: 'One id beats all classes. Red wins, even if the rule comes first in the file.', set: { score: ['a → 0-0-1', '.link → 0-1-0', '.menu .link → 0-2-0', '!#nav a → 1-0-1'], win: ['!red'] } },
          { say: 'Only if all three numbers are **equal** does the order count: the later rule wins.', set: { win: ['red', '~equal? the later one'] } },
          { say: 'Above all this: an inline `style` beats every selector, and `!important` beats the inline style.', set: { score: ['selectors', '!style="…"', '!!important'], win: ['strongest at the bottom'] } },
        ],
      },
      idea: [
        '**Combinators**: `A B` any descendant, `A > B` direct child, `A + B` the next sibling, `A ~ B` all later siblings.',
        '**Attributes**: `[type="email"]`, `[href^="https"]` begins with, `[href$=".pdf"]` ends with, `[class*="col-"]` contains.',
        '**Pseudo-classes** (one colon) describe a *state* or *position*: `:hover`, `:focus-visible`, `:checked`, `:nth-child(2n)`, `:not(.x)`. **Pseudo-elements** (two colons) create or address a *part*: `::before`, `::after`, `::placeholder`, `::selection`.',
        '**The newer ones**: `:is(h1, h2)` shortens lists and takes the specificity of its strongest entry. `:where()` does the same with specificity **zero**, ideal for resets. `:has()` looks downwards: `.field:has(:invalid)` styles the parent.',
        '**Inheritance** is separate: text properties such as `color` and `font` pass to the children, box properties such as `margin` and `border` do not. An inherited value loses against **every** rule that matches the element directly.',
        '**Cascade layers** (`@layer reset, base, components;`) define the order in advance. A later layer wins, whatever the specificity in the earlier one. Tailwind 4 uses it too.',
      ],
      remember: ['ids - classes - elements, from left to right.', 'Equal? The later rule wins.', 'One class per rule keeps things easy.', '`:where()` counts as zero.'],
      pitfalls: ['`!important` as a first aid: the next person needs a stronger one.', 'Styling by id. Use ids for labels and links, classes for styles.', 'Long chains such as `.page .main .list li a`: tied to the structure of the HTML.', '`:nth-child(2)` counts **all** siblings, not only those with the class. For that, there is `:nth-child(2 of .item)`.'],
      code: { title: 'The selectors that come up in interviews', lang: 'css', src: `/* Position */
li:first-child, li:last-child {}
tr:nth-child(even) { background: #f6f8fb; }      /* striped table */
.grid > .item:nth-child(3n + 1) {}               /* 1st, 4th, 7th … */
p:not(:last-child) { margin-bottom: 1em; }

/* State */
button:hover:not(:disabled) {}
a:focus-visible { outline: 3px solid; }          /* keyboard focus only */
input:user-invalid { border-color: crimson; }    /* only after the user has typed */

/* Generated content */
.required::after { content: ' *'; color: crimson; }

/* The parent, depending on its content */
.card:has(img) { grid-template-columns: 120px 1fr; }
form:has(:invalid) button[type='submit'] { opacity: .5; }

/* Order by plan instead of by accident */
/* main.css, a file of its own: these two lines must come before all other rules */
@layer reset, vendor, components;
@import url('old-library.css') layer(vendor);
@layer components { .btn { color: white; } }     /* beats #old .btn in the vendor layer */` },
      interview: [
        { q: 'What is CSS specificity?', a: 'The weight of a selector, written as three numbers: ids, then classes, attributes and pseudo-classes, then elements and pseudo-elements. They are compared from left to right. If they are equal, the later rule wins. Inline styles are stronger, `!important` is stronger still.' },
        { q: 'Which types of selectors do you know?', a: 'Element, class, id, universal, attribute, combinators (descendant, child, next sibling, later siblings), pseudo-classes such as `:hover` and `:nth-child()`, pseudo-elements such as `::before`, and the functions `:is()`, `:where()`, `:not()` and `:has()`.' },
        { q: 'Pseudo-class vs pseudo-element?', a: 'A pseudo-class selects an existing element in a certain state or position, for example `:hover` or `:first-child`. A pseudo-element addresses a part of an element or creates one, for example `::first-line` or `::before`. It is written with two colons.' },
      ],
      quiz: { q: 'Which selector is the strongest?', options: ['.a .b .c .d', '#main', 'body div ul li a', ':where(#main) .a'], answer: 1, why: '`#main` is 1-0-0. One id beats any number of classes and elements.', notes: ['0-4-0: many classes, but no id.', '', '0-0-5: only elements.', '`:where()` counts as zero, so this is 0-1-0.'] },
    },

    {
      id: 'flex-grid', cat: 'responsive', icon: '🧱', title: 'Flexbox vs Grid',
      tagline: 'One dimension or two? Does the content decide, or the layout?',
      covers: ['Flexbox', 'CSS Grid', 'Centering'], lab: 'flexGrid',
      definition: '**Flexbox** arranges items along **one** axis, a row or a column, and distributes the free space between them. **Grid** arranges items in **two** dimensions, in rows and columns that you define on the container.',
      realWorld: { title: 'the product list with a ragged last row', text: 'A shop built its product list with flex and `flex-wrap`. The last row had only two products, and `flex-grow` stretched them to half the page each. With grid and `repeat(auto-fill, minmax(220px, 1fr))` all cards kept the same width, and four media queries could be deleted. Inside each card, flex stayed: it pushes the button to the bottom.' },
      problem: 'You are to build a page with a header, a sidebar and a card gallery, plus a toolbar in which the logo is on the left and the buttons are on the right. Which parts do you build with flex, and which with grid?',
      sim: { sims: [
        { label: 'Flex: sharing space',
          code: ".row { display: flex; width: 600px; }\n.a { flex: 1 1 100px; }\n.b { flex: 2 1 100px; }\n.c { flex: 0 0 200px; }",
          panels: [P('calc', 'Calculation', 'list'), P('w', 'Width', 'list')],
          steps: [
            { l: 1, say: 'The container is 600px wide. `flex` has three parts: **grow, shrink, basis**.', set: { calc: ['600 available'], w: [] } },
            { l: [2, 3, 4], say: 'First everybody gets their **basis**: 100, 100 and 200.', set: { calc: ['600 available', 'basis 100 + 100 + 200 = 400'], w: ['a 100', 'b 100', 'c 200'] } },
            { l: 1, say: '200px remain. They are shared by the **grow** factors 1, 2 and 0.', set: { calc: ['600 available', 'basis 100 + 100 + 200 = 400', '!200 free, 3 parts'] } },
            { l: [2, 3], say: 'One part is 66.7px: `a` gets one, `b` gets two, `c` gets nothing.', set: { w: ['!a 166.7', '!b 233.3', 'c 200'] } },
            { l: [2, 3], say: 'So `b` is not twice as wide as `a`. Only the **free** space was split 1 to 2. With `flex: 1` and `flex: 2` the basis is 0, and then it is.', set: { calc: ['basis 0: all 400 are free'], w: ['a 133.3', 'b 266.7', 'c 200'] } },
          ] },
        { label: 'Grid: auto-fit',
          code: ".gallery {\n  display: grid;\n  gap: 16px;\n  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));\n}",
          panels: [P('vp', 'Container', 'list'), P('cols', 'Columns', 'list')],
          steps: [
            { l: 4, say: '`minmax(220px, 1fr)`: a column is never narrower than 220px, and shares what is left over.', set: { vp: ['1000px'], cols: [] } },
            { l: 4, say: '`auto-fit`: as many columns as possible. Four of them need 4 × 220 + 3 × 16 = 928px. That fits.', set: { cols: ['238', '238', '238', '238'] } },
            { l: 4, say: 'On a tablet with 700px, three columns fit: 3 × 220 + 2 × 16 = 692px.', set: { vp: ['!700px'], cols: ['222.7', '222.7', '222.7'] } },
            { l: 4, say: 'On a phone with 360px, one column remains. There is **no media query** in this code.', set: { vp: ['!360px'], cols: ['360'] } },
            { l: 4, say: 'With only two cards, `auto-fit` stretches them over the full width, while `auto-fill` keeps the empty columns. That is the whole difference.', set: { vp: ['1000px, 2 cards'], cols: ['auto-fit: 492 · 492', 'auto-fill: 238 · 238 · empty · empty'] } },
          ] },
      ] },
      idea: [
        'Rule of thumb: **flex for the content of a component**, such as a toolbar, a row of buttons or an icon beside text. **Grid for the frame**, such as the page, a gallery or a form with aligned labels. Both can be nested freely.',
        '**Who decides?** In flex, the items: each row is calculated on its own, so columns do not line up from row to row. In grid, the container: the columns apply to all rows.',
        '**The axes in flex**: `justify-content` works along the main axis, `align-items` across it. With `flex-direction: column` both turn by 90 degrees. This is the most frequent source of confusion.',
        '`margin-left: auto` on one item takes all the free space and pushes it to the right. Ideal for "logo on the left, login on the right".',
        '**subgrid** lets a card use the rows of the outer grid, so that titles and prices in neighbouring cards line up.',
      ],
      remember: ['One axis: flex. Rows and columns: grid.', 'justify = main axis, align = cross axis.', 'Centre: `display: grid; place-items: center`.', '`gap` works in both.'],
      pitfalls: ['A long word or an image breaks the flex row, because items have `min-width: auto`. Set `min-width: 0`.', 'The same in grid: `1fr` means `minmax(auto, 1fr)`. Use `minmax(0, 1fr)`.', 'Changing the visible order with `order`: keyboard and screen reader still follow the HTML.', '`height: 100%` for equal cards. They are equal already, because `align-items: stretch` is the default.'],
      code: { title: 'Page frame, toolbar, gallery and card', lang: 'css', src: `/* Page: grid with named areas */
.page {
  display: grid;
  min-height: 100dvh;
  grid-template: 'header header' auto
                 'side   main'   1fr
                 'footer footer' auto / 240px minmax(0, 1fr);
}
.page > header { grid-area: header; }
.page > aside  { grid-area: side; }
.page > main   { grid-area: main; }
.page > footer { grid-area: footer; }

@media (width < 768px) {
  .page { grid-template: 'header' auto 'main' 1fr 'side' auto 'footer' auto / minmax(0, 1fr); }
}

/* Toolbar: flex */
.toolbar { display: flex; align-items: center; gap: 12px; }
.toolbar .login { margin-inline-start: auto; }            /* pushed to the end */

/* Gallery: grid, without media queries */
.gallery { display: grid; gap: 16px; grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr)); }

/* Card: flex, button always at the bottom */
.card { display: flex; flex-direction: column; }
.card .buy { margin-block-start: auto; }

/* Centre anything */
.center { display: grid; place-items: center; }` },
      interview: [
        { q: 'What is the difference between Flexbox and Grid?', a: 'Flexbox works in one dimension and lets the items share the space: good for toolbars and the inside of components. Grid works in two dimensions with rows and columns defined on the container: good for page layouts and galleries. They are often combined.' },
        { q: 'What does `flex: 1` mean?', a: 'It is short for `flex-grow: 1; flex-shrink: 1; flex-basis: 0%`. The item starts at zero and takes an equal share of the whole space. With `flex: auto` the basis is the size of the content, so only the rest is shared.' },
        { q: 'How do you centre a div?', a: 'On the parent: `display: grid; place-items: center`, or with flex: `justify-content: center; align-items: center`. The parent needs a height. Only horizontally: `margin-inline: auto` with a width. As an overlay: `position: absolute; inset: 0; margin: auto` with a fixed size.' },
      ],
      quiz: { q: 'A container has `display: flex; flex-direction: column`. Which property centres the items horizontally?', options: ['justify-content: center', 'align-items: center', 'text-align: center', 'vertical-align: middle'], answer: 1, why: 'The main axis is now vertical, so `align-items` (the cross axis) works horizontally.', notes: ['It works along the main axis, which is vertical here.', '', 'It centres text inside the items, not the items.', 'It has no effect on flex items.'] },
    },

    {
      id: 'responsive', cat: 'responsive', icon: '📱', title: 'Responsive Design & Mobile-First',
      tagline: 'Start small, add when there is room.',
      covers: ['Media Queries', 'Mobile-First', 'Container Queries', 'CSS Units'],
      definition: '**Responsive design** means that one page adapts to every screen size. **Mobile-first** means that the base styles are for the small screen, and `min-width` media queries add to them for larger ones. A **container query** reacts to the size of the parent instead of the window.',
      realWorld: { title: 'the card that was right on the home page and wrong in the sidebar', text: 'A product card changed to two columns from a 768px window. On the home page this was fine. In the narrow sidebar the window was just as wide, so the card used two columns there as well and was squeezed. With a container query, the card asks "how much room do I have?" and is right in both places.' },
      problem: 'The design shows 1440px. The interviewer resizes the window from wide to narrow and expects the page to look good at every width, not only at three. How do you proceed?',
      sim: { sims: [
        { label: 'Mobile-first',
          code: ".list { display: grid; gap: 16px; }\n\n@media (min-width: 600px) {\n  .list { grid-template-columns: 1fr 1fr; }\n}\n@media (min-width: 1024px) {\n  .list { grid-template-columns: repeat(4, 1fr); }\n}",
          panels: [P('vp', 'Window', 'list'), P('rules', 'Rules that apply', 'list'), P('ui', 'Columns', 'list')],
          steps: [
            { l: 1, say: 'The base has no condition. A phone reads only this: one column.', set: { vp: ['360px'], rules: ['base'], ui: ['▭'] } },
            { l: [3, 4], say: 'From 600px, one rule is **added**. The base still applies, for example the gap.', set: { vp: ['!700px'], rules: ['base', '!min-width: 600px'], ui: ['▭ ▭'] } },
            { l: [6, 7], say: 'From 1024px, the third one is added. It comes later in the file, so it overrides the second.', set: { vp: ['!1280px'], rules: ['base', 'min-width: 600px', '!min-width: 1024px'], ui: ['▭ ▭ ▭ ▭'] } },
            { say: 'Desktop-first does the opposite with `max-width` and takes things away again. It works, but the weakest device then has to process the most rules.', set: { rules: ['~max-width: 1023px', '~max-width: 599px'] } },
          ] },
        { label: 'Container query',
          code: ".slot { container-type: inline-size; }\n\n.card { display: block; }\n\n@container (min-width: 400px) {\n  .card { display: grid; grid-template-columns: 140px 1fr; }\n}",
          panels: [P('win', 'Window', 'list'), P('slot', 'Parent', 'list'), P('ui', 'Card', 'list')],
          steps: [
            { l: 1, say: 'The **parent** is declared a container. Its width can now be asked for.', set: { win: ['1280px'], slot: ['main: 800px'], ui: [] } },
            { l: [5, 6], say: 'In the main area the parent is 800px wide: image and text side by side.', set: { ui: ['!image | text'] } },
            { l: 3, say: 'The same card in the sidebar. The window is unchanged, but the parent is only 280px wide.', set: { slot: ['!sidebar: 280px'], ui: ['!image', '!text'] } },
            { l: 5, say: 'A media query could not tell the two apart. Use **media queries for the page** and **container queries for components**.', set: { win: ['1280px (the same!)'] } },
          ] },
      ] },
      idea: [
        'First of all, the line without which nothing works on a phone: `<meta name="viewport" content="width=device-width, initial-scale=1">`. Without it, the phone pretends to be about 980px wide and shrinks everything.',
        'Work in this order: **1.** fluid layout (`max-width`, `1fr`, `auto-fit`), **2.** fluid type with `clamp()`, **3.** media queries only where the design actually breaks. Choose breakpoints by the content, not by device names.',
        '**Units**: `rem` refers to the root font size and respects the user\'s setting, good for text and spacing. `em` refers to the font size of the element itself. `%` refers to the parent. `vw` and `vh` refer to the window. On phones, `dvh` takes the moving address bar into account, `vh` does not.',
        'Media queries ask for more than width: `(prefers-color-scheme: dark)`, `(prefers-reduced-motion: reduce)`, `(hover: hover)` for devices with a real pointer, `(orientation: landscape)`, `print`.',
        'Also responsive: images (`srcset`), touch targets of at least 24px, better 44px, and tables, which get a wrapper with `overflow-x: auto`.',
      ],
      remember: ['Do not forget the viewport meta tag.', 'Base = phone, `min-width` adds.', 'Page: media query. Component: container query.', '`clamp(min, ideal, max)`.'],
      pitfalls: ['Fixed widths such as `width: 1200px`. Use `max-width`.', '`user-scalable=no`: people with poor eyesight cannot zoom.', 'Font sizes only in `vw`: they do not grow when the user zooms.', 'Hiding important content on phones instead of rearranging it.'],
      code: { title: 'Fluid first, a few breakpoints after', lang: 'css', src: `:root {
  --space: clamp(1rem, 0.5rem + 2vw, 2.5rem);
}
body { font-size: 1rem; line-height: 1.6; }
h1   { font-size: clamp(1.75rem, 1.2rem + 2.5vw, 3rem); }     /* grows with the window, with limits */

.wrap { width: min(100% - 2rem, 70rem); margin-inline: auto; }

/* Phone: navigation below each other. From 48rem: beside each other */
.nav { display: grid; gap: .5rem; }
@media (width >= 48rem) {                                     /* = min-width: 48rem */
  .nav { display: flex; gap: 1.5rem; }
}

/* The component decides by its own space */
.slot { container-type: inline-size; }
@container (width >= 25rem) {
  .card { display: grid; grid-template-columns: 9rem 1fr; }
}

/* Preferences of the user */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
}
@media (hover: hover) { .card:hover { translate: 0 -2px; } }  /* no sticky hover on touch screens */` },
      interview: [
        { q: 'How do you make a website responsive?', a: 'Viewport meta tag, fluid layouts with grid, flex and `max-width`, relative units and `clamp()`, responsive images, and media queries where the design breaks. I start with the small screen, and test by dragging the window and on real devices.' },
        { q: 'What is mobile-first, and why use it?', a: 'The base styles are for small screens and `min-width` queries add more for larger ones. The simple layout is the default, phones have to process less, and it forces you to decide early what is most important.' },
        { q: 'px vs em vs rem vs vh?', a: '`px` is fixed. `em` is relative to the font size of the element, `rem` to that of the root element, so it respects the user\'s browser setting. `vh` is 1% of the window height. On phones, `dvh` is more reliable.' },
      ],
      quiz: { q: 'A card should be laid out differently in a narrow sidebar than in the wide main area, in the same window. What do you use?', options: ['@media (min-width)', '@container', 'JavaScript with a resize event', 'vw units'], answer: 1, why: 'Only a container query looks at the space that the component really has.', notes: ['It asks for the window, which is the same in both places.', '', 'It works, but it is slower and needs more code than two lines of CSS.', 'They also refer to the window.'] },
    },

    {
      id: 'html5', cat: 'html', icon: '🏷️', title: 'HTML5: Semantic Elements, Inputs & APIs',
      tagline: 'The browser can already do more than most projects ask of it.',
      covers: ['Semantic Elements', 'HTML5 Form Inputs', 'HTML5 APIs', 'dialog & popover'],
      definition: '**Semantic HTML** uses elements that say what the content *is*: `nav`, `main`, `article`, `button`. **HTML5** (2014) added these elements, new input types, audio and video, and a group of JavaScript APIs. HTML is no longer released in versions: it is a **living standard** that grows continuously.',
      realWorld: { title: 'the checkout that a keyboard could not finish', text: 'The pay button was a `<div onclick>`. It looked right, but you could not reach it with the Tab key, Enter did nothing, and a screen reader read out "Pay" without saying that it was a button. Rebuilding this by hand takes `role`, `tabindex` and two key handlers. Replacing `div` with `button` took one word.' },
      problem: 'You can build any page from `div` and `span`, and it looks the same. So what do you gain from `header`, `main`, `label` and `button`, and who notices?',
      sim: { sims: [
        { label: 'div vs semantic',
          code: "<!-- before -->\n<div class=\"nav\"><div onclick=\"go()\">Shop</div></div>\n<div class=\"title\">Shoes</div>\n\n<!-- after -->\n<nav><a href=\"/shop\">Shop</a></nav>\n<main><h1>Shoes</h1></main>",
          panels: [P('sr', 'Screen reader', 'list'), P('kb', 'Keyboard', 'list'), P('seo', 'Search engine', 'list')],
          steps: [
            { l: [2, 3], say: 'For the eye this is a menu and a title. For software it is just three boxes with text.', set: { sr: ['"Shop. Shoes."'], kb: ['~nothing to reach'], seo: ['~no link, no title'] } },
            { l: 6, say: '`nav` becomes a landmark that users can jump to. `a href` is a real link: focus, Enter, open in a new tab.', set: { sr: ['!"Navigation. Link, Shop"'], kb: ['!Tab → Shop → Enter'], seo: ['!follows /shop'] } },
            { l: 7, say: '`main` lets people skip the menu. `h1` is the title for everyone.', set: { sr: ['"Navigation. Link, Shop"', '!"Main. Heading level 1, Shoes"'], seo: ['follows /shop', '!topic: Shoes'] } },
            { say: 'Not one line of JavaScript or ARIA. This is why the first rule of ARIA is: use the native element if there is one.', set: { kb: ['Tab → Shop → Enter ✓'] } },
          ] },
        { label: 'What an input type does',
          code: "<input type=\"text\">\n<input type=\"email\" required autocomplete=\"email\">\n<input type=\"date\" min=\"2026-01-01\">\n<input type=\"text\" inputmode=\"numeric\" autocomplete=\"one-time-code\">",
          panels: [P('kb', 'Phone keyboard', 'list'), P('chk', 'Check by the browser', 'list')],
          steps: [
            { l: 1, say: 'A plain text field: normal keyboard, no check.', set: { kb: ['abc'], chk: ['none'] } },
            { l: 2, say: '`email` shows the @ on the keyboard, checks the format and lets the browser fill in the address.', set: { kb: ['!abc with @ and .'], chk: ['!required', '!looks like an address'] } },
            { l: 3, say: '`date` opens a calendar. The value is always `YYYY-MM-DD`, whatever the display looks like.', set: { kb: ['!calendar'], chk: ['!not before 1 Jan 2026'] } },
            { l: 4, say: 'For a code sent by SMS use **text with inputmode**, not `type="number"`: a number loses leading zeros and changes when you scroll.', set: { kb: ['!123, offers the code from the SMS'], chk: ['add a pattern'] } },
          ] },
      ] },
      idea: [
        '**Structure**: `header`, `nav`, `main` (once per page), `section`, `article` (makes sense on its own, such as a post), `aside`, `footer`, `figure` with `figcaption`, `time`, `mark`. **Interaction**: `details` with `summary`, `dialog`, `progress`, `meter`. **Media**: `audio`, `video`, `picture`, `canvas`.',
        '**Input types**: `email`, `url`, `tel`, `search`, `number`, `range`, `color`, `date`, `time`, `datetime-local`, `month`, `week`. **Attributes**: `required`, `pattern`, `min`, `max`, `step`, `placeholder`, `autocomplete`, `autofocus`, `multiple`, `list` with `<datalist>`.',
        '**APIs** that belong to the HTML5 era: Web Storage, Geolocation, History, Drag and Drop, Web Workers, WebSocket, Canvas, IndexedDB, Notifications, Fullscreen, Intersection Observer.',
        '**Newer additions**: `<dialog>` for modals, with focus handling and the Escape key built in. The `popover` attribute for menus and tooltips without JavaScript. `<details name="faq">` for an accordion in which only one item is open. `<search>` for the search area.',
        '`section` or `div`? A `section` has a topic and normally a heading. If you need a box only for styling, `div` is exactly right.',
      ],
      remember: ['Button for actions, link for addresses.', 'One `main`, one `h1`, no skipped heading levels.', 'Every input has a `label`.', 'Browser checks help users. The server still checks everything.'],
      pitfalls: ['`<div onclick>` as a button.', 'Choosing headings by size. Choose by level and set the size in CSS.', '`type="number"` for phone numbers, card numbers or postcodes.', '`placeholder` in place of a `label`.'],
      code: { title: 'A page that uses what the browser offers', lang: 'html', src: `<body>
  <a class="skip" href="#content">Skip to content</a>
  <header>
    <nav aria-label="Main"><a href="/" aria-current="page">Home</a> <a href="/shop">Shop</a></nav>
    <search><form action="/search"><input type="search" name="q" aria-label="Search the shop"></form></search>
  </header>

  <main id="content">
    <article>
      <h1>Order 1043</h1>
      <p>Placed on <time datetime="2026-12-24">24 December</time></p>
      <button popovertarget="help">What does "packed" mean?</button>
      <div id="help" popover>Your parcel is ready for collection.</div>
    </article>

    <form method="post">
      <label for="mail">Email</label>
      <input id="mail" name="mail" type="email" autocomplete="email" required>
      <label for="day">Delivery day</label>
      <input id="day" name="day" type="date" min="2026-12-27">
      <label for="city">City</label>
      <input id="city" name="city" list="cities">
      <datalist id="cities"><option value="Chennai"><option value="Hyderabad"></datalist>
      <button>Save</button>
    </form>

    <details name="faq"><summary>Can I return it?</summary><p>Within 30 days.</p></details>
    <details name="faq"><summary>Who delivers?</summary><p>Our own drivers.</p></details>
  </main>

  <dialog id="cancel-order">
    <form method="dialog"><p>Cancel this order?</p><button value="no">No</button> <button value="yes">Yes</button></form>
  </dialog>
  <script>
    // showModal() traps the focus, closes with Escape and sits above every z-index
    const dialog = document.getElementById('cancel-order');
    dialog.addEventListener('close', () => console.log(dialog.returnValue));     // "yes" or "no"
    // dialog.showModal();
  </script>
</body>` },
      interview: [
        { q: 'What are semantic elements, and why use them?', a: 'Elements whose name describes their content, such as `nav`, `main`, `article` and `button`. They give screen readers landmarks and roles, make the keyboard work without extra code, help search engines, and make the source easier to read.' },
        { q: 'What is new in HTML5?', a: 'Semantic elements, `audio` and `video` without plugins, `canvas`, new input types with checks by the browser, and APIs such as Web Storage, Geolocation, History, Web Workers and WebSocket. More recent: `dialog`, `popover` and `search`.' },
        { q: 'Which HTML5 input types do you know?', a: '`email`, `url`, `tel`, `search`, `number`, `range`, `color`, `date`, `time`, `datetime-local`, `month` and `week`. They bring the right keyboard on phones, a suitable picker and basic checks. `month` and `week` are not supported by every browser.' },
      ],
      quiz: { q: 'Which element is right for "Delete" in a table row?', options: ['<a href="#">', '<button type="button">', '<div role="button">', '<span onclick>'], answer: 1, why: 'It starts an action and does not lead to an address. A button brings focus, Enter, Space and the right role with it.', notes: ['A link leads somewhere. `#` jumps to the top of the page.', '', 'The role alone adds neither focus nor keyboard support.', 'Neither keyboard nor screen reader will recognise it.'] },
    },

    {
      id: 'images', cat: 'html', icon: '🖼️', title: 'img vs picture: Responsive Images',
      tagline: 'Same picture in other sizes: srcset. Another picture or format: picture.',
      covers: ['img vs picture', 'srcset & sizes', 'Lazy Loading Images', 'Art Direction'],
      definition: '`<img>` shows one image. With `srcset` and `sizes` it offers several **widths**, and the browser picks the best one. `<picture>` wraps an `<img>` and adds `<source>` elements with **conditions**: a different crop for phones (art direction) or a modern format with a fallback.',
      realWorld: { title: 'a 2.4 MB photo in a 360-pixel frame', text: 'A travel site sent the same 4000-pixel photo to every device. On a phone it took eight seconds and was then shrunk to 360 pixels. With `srcset` the phone loaded a 38 KB file. The team then used `picture` for one more thing: on narrow screens the wide beach panorama became a crop with the people in it, since they had been too small to recognise.' },
      problem: 'A hero image has to be sharp on a 4K monitor, quick on a phone, cropped differently in portrait, and in AVIF if the browser can read it. Which tag, and who makes the decision?',
      sim: { sims: [
        { label: 'srcset: the browser picks',
          code: "<img src=\"shoe-800.jpg\"\n     srcset=\"shoe-400.jpg 400w, shoe-800.jpg 800w, shoe-1600.jpg 1600w\"\n     sizes=\"(min-width: 900px) 33vw, 100vw\"\n     width=\"800\" height=\"600\" alt=\"Blue running shoe\">",
          panels: [P('dev', 'Device', 'list'), P('need', 'Needs', 'list'), P('file', 'Loads', 'list')],
          steps: [
            { l: 2, say: '`400w` tells the browser how **wide each file is**. You describe, the browser chooses.', set: { dev: [], need: [], file: ['400', '800', '1600'] } },
            { l: 3, say: '`sizes` says how wide the image will be **on the page**. The browser needs this before the CSS has loaded.', set: { dev: ['phone 390px, 2x screen'], need: ['!100vw = 390px'] } },
            { l: 2, say: 'With a 2x screen it needs 390 × 2 = 780 pixels. The next file up is 800.', set: { need: ['100vw = 390px', '!× 2 = 780px'], file: ['~400', '!800', '~1600'] } },
            { l: 3, say: 'On a laptop with 1440px and a normal screen the image takes a third: 475px. So 800 again, and not 1600.', set: { dev: ['!laptop 1440px, 1x'], need: ['33vw = 475px'], file: ['~400', '!800', '~1600'] } },
            { l: 4, say: '`width` and `height` give the ratio, so the space is reserved and nothing jumps while loading.', set: { need: ['33vw = 475px', '!space reserved 4:3'] } },
          ] },
        { label: 'picture: you decide',
          code: "<picture>\n  <source media=\"(max-width: 600px)\" srcset=\"beach-crop.avif\" type=\"image/avif\">\n  <source media=\"(max-width: 600px)\" srcset=\"beach-crop.jpg\">\n  <source srcset=\"beach-wide.avif\" type=\"image/avif\">\n  <img src=\"beach-wide.jpg\" alt=\"Family on the beach\" width=\"1600\" height=\"600\">\n</picture>",
          panels: [P('dev', 'Device', 'list'), P('test', 'Checked from top to bottom', 'log'), P('file', 'Loads', 'list')],
          steps: [
            { l: 2, say: 'A phone that can read AVIF: both conditions of the first `source` are met. The rest is ignored.', set: { dev: ['phone, AVIF ✓'], test: ['!line 2 ✓'], file: ['!beach-crop.avif'] } },
            { l: [2, 3], say: 'An older phone cannot read AVIF. The first line is skipped, the second fits.', set: { dev: ['phone, AVIF ✗'], test: ['~line 2 ✗', '!line 3 ✓'], file: ['!beach-crop.jpg'] } },
            { l: 4, say: 'A desktop fails both `media` conditions and lands on the wide AVIF.', set: { dev: ['desktop, AVIF ✓'], test: ['~line 2 ✗', '~line 3 ✗', '!line 4 ✓'], file: ['!beach-wide.avif'] } },
            { l: 5, say: 'The `<img>` is **required**. It is what is really displayed, holds the `alt` text and is the last resort.', set: { dev: ['very old browser'], test: ['~line 2 ✗', '~line 3 ✗', '~line 4 ✗', '!img'], file: ['!beach-wide.jpg'] } },
          ] },
      ] },
      idea: [
        'The key difference is **who decides**. `srcset` is a *suggestion*: the browser considers screen density, cache and data saving. `<source media>` is an *order*: the first match must be used.',
        'So: same motif, other sizes → `<img srcset>`. Other crop or other format → `<picture>`. Both can be combined, since `source` accepts `srcset` and `sizes` too.',
        '**Loading**: `loading="lazy"` for images further down. For the largest image at the top, do the opposite: `fetchpriority="high"` and **no** lazy loading, or you delay the most important thing on the page (LCP).',
        '**Formats**: JPEG for photos as a fallback, WebP and AVIF are clearly smaller, PNG for exact pixels with transparency, SVG for logos and icons.',
        '**alt text** describes the content or purpose. Decorative images get an empty `alt=""`, so that screen readers skip them. If `alt` is missing altogether, many read out the file name.',
      ],
      remember: ['Sizes: srcset. Crop or format: picture.', '`img` in `picture` is required.', 'Always set width and height.', 'Never lazy-load the hero image.'],
      pitfalls: ['`srcset` with `w` but without `sizes`: the browser assumes 100vw and loads files that are too large.', 'Putting `alt` or `class` on `<picture>` or `<source>`. They belong on the `<img>`.', 'Wrong order of sources: the first match wins, so a general one at the top hides the others.', 'Important pictures as CSS backgrounds: no alt text and found late by the browser.'],
      code: { title: 'Hero, product image and icon', lang: 'html', src: `<!-- Hero: other crop on phones, modern format, loaded first -->
<picture>
  <source media="(max-width: 600px)" type="image/avif" srcset="hero-crop-600.avif 600w, hero-crop-1200.avif 1200w" sizes="100vw">
  <source media="(max-width: 600px)" srcset="hero-crop-600.jpg 600w, hero-crop-1200.jpg 1200w" sizes="100vw">
  <source type="image/avif" srcset="hero-1600.avif 1600w, hero-3200.avif 3200w" sizes="100vw">
  <img src="hero-1600.jpg" width="1600" height="600" fetchpriority="high" alt="Family on the beach at sunset">
</picture>

<!-- Product: same motif, several sizes, further down the page -->
<img src="shoe-800.jpg"
     srcset="shoe-400.jpg 400w, shoe-800.jpg 800w, shoe-1600.jpg 1600w"
     sizes="(min-width: 900px) 33vw, 100vw"
     width="800" height="600" loading="lazy" decoding="async" alt="Blue running shoe, side view">

<!-- Decoration: empty alt -->
<img src="wave.svg" alt="" width="1200" height="80">

<style>
  img { max-width: 100%; height: auto; }              /* keeps the ratio */
  .thumb { aspect-ratio: 1; object-fit: cover; }      /* crop with CSS, without another file */
</style>` },
      interview: [
        { q: 'Difference between img and picture?', a: '`img` shows an image and can offer several sizes with `srcset`, from which the browser chooses. `picture` contains `source` elements with conditions for a different crop or format, checked from top to bottom, and an `img` that is required as display and fallback.' },
        { q: 'How do you optimise images on a website?', a: 'Right size with `srcset`, modern format with a fallback, sensible compression, `loading="lazy"` below the fold, high priority for the hero, fixed dimensions against jumping, and a CDN that resizes on demand. Then measure LCP.' },
        { q: 'What does the sizes attribute do?', a: 'It tells the browser how wide the image will be displayed, depending on the window. Together with the widths in `srcset` and the pixel density, the browser can choose the file before the CSS has been read.' },
      ],
      quiz: { q: 'You want AVIF with a JPEG fallback, same crop, same size. What do you need?', options: ['<img srcset="a.avif 1x, a.jpg 2x">', '<picture> with <source type="image/avif"> and an <img>', 'Two images and display: none', 'JavaScript that checks the browser'], answer: 1, why: 'The browser skips a `source` whose `type` it does not know, without downloading it, and uses the `img`.', notes: ['1x and 2x are pixel densities. A browser without AVIF could choose a file that it cannot show.', '', 'The hidden one is usually downloaded too.', 'The browser can do this without a script, and earlier.'] },
    },

    {
      id: 'svg-canvas', cat: 'html', icon: '✏️', title: 'SVG vs Canvas',
      tagline: 'SVG remembers shapes. Canvas remembers pixels.',
      covers: ['SVG', 'Canvas', 'Ways to Embed SVG', 'Vector vs Raster'], lab: 'svgCanvas',
      definition: '**SVG** (Scalable Vector Graphics) describes an image as **shapes** in XML. Each shape is an element in the DOM, sharp at every size, and can be styled with CSS. **Canvas** is an empty area of **pixels** that JavaScript paints on. After painting, it no longer knows what a circle was.',
      realWorld: { title: 'the chart that froze at 20,000 points', text: 'A monitoring tool drew its charts with SVG. With 300 points, everything was perfect: tooltips, CSS, sharp printouts. Then a customer loaded 20,000 points. That meant 20,000 DOM elements, and the page stuttered. The team painted the points on a canvas and kept the axes, labels and tooltips as SVG and HTML on top. It ran smoothly again, and the text remained readable for screen readers.' },
      problem: 'You need an icon, a chart with tooltips, a signature field and a small game. All four are "graphics". Which technique suits which?',
      sim: {
        code: "<svg viewBox=\"0 0 100 100\">\n  <circle cx=\"50\" cy=\"50\" r=\"40\" class=\"dot\" />\n</svg>\n\nconst ctx = canvas.getContext('2d');\nctx.arc(50, 50, 40, 0, Math.PI * 2);\nctx.fill();",
        panels: [P('svg', 'SVG knows', 'list'), P('cv', 'Canvas knows', 'list')],
        steps: [
          { l: 2, say: 'SVG: the circle is an **element** in the page, like a `div`.', set: { svg: ['<circle> with r = 40'], cv: [] } },
          { l: [5, 6, 7], say: 'Canvas: a **command** colours pixels. Then it is forgotten.', set: { cv: ['!about 5,000 blue pixels'] } },
          { say: 'Change the colour on hover? In SVG: `.dot:hover { fill: red }`.', set: { svg: ['<circle> with r = 40', '!hover, click, focus'] } },
          { say: 'In canvas you calculate from the mouse position whether it is inside the circle, clear the area and paint everything again.', set: { cv: ['about 5,000 blue pixels', '~no circle to hover'] } },
          { say: 'Enlarge ten times? The browser calculates the SVG again and it stays **sharp**. The canvas pixels get larger, and it looks **blurred**.', set: { svg: ['<circle> with r = 40', 'hover, click, focus', '!sharp at any size'], cv: ['!blurred when enlarged'] } },
          { say: 'And now 50,000 circles. SVG needs 50,000 DOM elements and becomes slow. For canvas it is only more painting on one element.', set: { svg: ['!50,000 elements: slow'], cv: ['!50,000 circles: smooth'] } },
        ],
      },
      idea: [
        '**SVG** for logos, icons, illustrations and charts with up to a few thousand elements. **Canvas** for games, photo editing, signatures, heat maps and very many points. For 3D and even more points, canvas offers WebGL and WebGPU.',
        '**The basic shapes in SVG**: `rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon`, `path` (can do everything) and `text`. `g` groups, `defs` with `use` repeats, `viewBox` defines the coordinate system and makes it scalable.',
        '**Ways to embed an SVG**: **1.** inline in the HTML: can be styled and animated. **2.** `<img src="logo.svg">`: cached, isolated, no CSS from outside. **3.** CSS background: only for decoration. **4.** Sprite with `<use href="icons.svg#cart">`: one file for all icons. **5.** `<object>`: rarely needed today.',
        '**Accessibility**: an informative inline SVG gets `role="img"` and a `<title>` or `aria-label`. A decorative one gets `aria-hidden="true"`. A canvas is a black box for screen readers, so provide the data as text or a table as well.',
        '**Security**: an SVG file is XML and can contain `<script>`. Inside `<img>` scripts do not run. But never insert SVGs uploaded by users directly into your HTML.',
      ],
      remember: ['SVG = shapes in the DOM. Canvas = pixels.', 'Few objects with interaction: SVG.', 'Many objects or every frame new: canvas.', '`fill="currentColor"` gives an icon the text colour.'],
      pitfalls: ['Setting the size of a canvas only with CSS: the drawing is stretched. Set the `width` and `height` attributes, multiplied by `devicePixelRatio`.', 'SVG without `viewBox`: it is cut off instead of scaled.', 'Forgetting `beginPath()`: old lines are drawn again each time.', 'Exporting a photo as SVG: huge file, no advantage.'],
      code: { title: 'An icon component and a sharp canvas', lang: 'jsx', src: `// SVG icon: takes the colour and size of the surrounding text
export function CartIcon({ title }) {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2"
         role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" />
      <path d="M2 3h3l2.7 11.5h10.8L21 7H6" strokeLinejoin="round" />
    </svg>
  );
}

// Canvas: thousands of points, sharp on every screen
export function Scatter({ points, w = 600, h = 300 }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr;                    // real pixels
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);                       // from now on we count in CSS pixels
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#2563eb';
    for (const { x, y } of points) {
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [points, w, h]);
  return <canvas ref={ref} style={{ width: w, height: h }} role="img" aria-label={points.length + ' measurements'} />;
}` },
      interview: [
        { q: 'SVG vs Canvas: what is the difference?', a: 'SVG is vector-based: every shape is a DOM element, sharp at any size, with CSS and events. Canvas is pixel-based: JavaScript paints, and there are no elements afterwards. SVG suits icons and small charts, canvas suits games and very large amounts of data.' },
        { q: 'Which ways are there to use an SVG?', a: 'Inline in the HTML, as `<img>`, as a CSS background, as a sprite with `<use>`, or through `<object>`. Only inline SVG can be fully styled with the CSS of the page. As an image it is cached and isolated.' },
        { q: 'Why does my canvas look blurred?', a: 'The screen has more real pixels than CSS pixels. Set `canvas.width` and `height` to the CSS size times `devicePixelRatio`, set the display size with CSS, and call `ctx.scale(dpr, dpr)`.' },
      ],
      quiz: { q: 'You are to display 100,000 moving dots at 60 frames per second. What do you choose?', options: ['SVG with CSS animations', 'Canvas or WebGL', '100,000 div elements', 'An animated GIF'], answer: 1, why: 'So many DOM elements cannot be updated 60 times a second. A canvas is one element, and only pixels change.', notes: ['100,000 DOM elements are too many for the layout of each frame.', '', 'The same problem as SVG, and no better shapes.', 'It cannot react to data.'] },
    },

    {
      id: 'sass', cat: 'tools', icon: '💅', title: 'Sass & SCSS',
      tagline: 'CSS with variables, mixins and modules, translated before the browser sees it.',
      covers: ['Sass / SCSS', 'Mixins & Extend', 'Sass vs CSS Variables', 'Native Nesting'],
      definition: '**Sass** is a CSS **preprocessor**: you write files with variables, nesting, mixins, functions and loops, and a build step turns them into plain CSS. **SCSS** is its most common syntax: every valid CSS file is also a valid SCSS file. The older `.sass` syntax uses indentation instead of braces.',
      realWorld: { title: 'three brands, one code base', text: 'A company sold the same shop under three brands. Each had its own copy of the CSS, and each fix had to be made three times. With Sass, colours and spacing moved into a map per brand, and a loop created the classes. Later, dark mode arrived. It must change while the page is open, which Sass cannot do, so the maps now produce CSS custom properties. Both have their place.' },
      problem: 'CSS now has variables and nesting of its own. What is Sass still for, and what is the difference between `$brand` and `--brand`?',
      sim: { sims: [
        { label: 'Compile',
          code: "@use 'sass:color';\n$brand: #2563eb;\n@mixin focus-ring { &:focus-visible { outline: 2px solid $brand; } }\n\n.btn {\n  background: $brand;\n  &:hover { background: color.adjust($brand, $lightness: -10%); }\n  &--ghost { background: transparent; }\n  @include focus-ring;\n}",
          panels: [P('css', 'CSS for the browser', 'log')],
          steps: [
            { l: 2, say: 'A Sass variable. It exists **only during the build**. Nothing appears in the CSS yet.', set: { css: [] } },
            { l: 6, say: 'It is replaced by its value.', set: { css: ['!.btn { background: #2563eb }'] } },
            { l: 7, say: '`&` stands for the parent selector. The function calculates a darker blue **now**, not in the browser.', set: { css: ['.btn { background: #2563eb }', '!.btn:hover { background: (10% darker) }'] } },
            { l: 8, say: '`&--ghost` attaches text to the name: handy for BEM. Native CSS nesting **cannot** do this.', set: { css: ['.btn { background: #2563eb }', '.btn:hover { background: (10% darker) }', '!.btn--ghost { background: transparent }'] } },
            { l: [3, 9], say: '`@include` copies the content of the mixin to this place.', set: { css: ['.btn { background: #2563eb }', '.btn:hover { background: (10% darker) }', '.btn--ghost { background: transparent }', '!.btn:focus-visible { outline: 2px solid #2563eb }'] } },
          ] },
        { label: '$variable vs --variable',
          code: "$brand: #2563eb;              // Sass: build time\n:root { --brand: #2563eb; }   /* CSS: in the browser */\n\n.a { color: $brand; }\n.b { color: var(--brand); }\n\n[data-theme='dark'] { --brand: #93c5fd; }",
          panels: [P('br', 'In the browser', 'list'), P('dark', 'After switching to dark', 'list')],
          steps: [
            { l: 4, say: 'The Sass variable is gone. Only the colour is left.', set: { br: ['.a { color: #2563eb }'], dark: [] } },
            { l: 5, say: 'The custom property is **alive**. The browser looks up its value.', set: { br: ['.a { color: #2563eb }', '!.b { color: var(--brand) }'] } },
            { l: 7, say: 'The user switches to dark mode, and `--brand` gets a new value.', set: { dark: ['.a: still #2563eb', '!.b: #93c5fd'] } },
            { say: 'Rule of thumb: whatever changes **while the page is open** (theme, component state) is a custom property. Whatever is fixed at build time (breakpoints, loops) can be Sass.', set: { dark: ['.a: still #2563eb', '.b: #93c5fd'] } },
          ] },
      ] },
      idea: [
        '**Mixin, extend or function?** A *mixin* copies declarations and accepts parameters: the normal choice. `@extend` merges selectors instead of copying. That is shorter, but it creates connections that are hard to follow. A *function* returns one value.',
        '**Modules**: `@use "tokens"` loads a file once, and you write `tokens.$brand`. The old `@import` is deprecated and will be removed in Dart Sass 3, because it made everything global. An underscore in the file name (`_tokens.scss`) means: include it, but do not create a CSS file for it.',
        '**What CSS can do itself by now**: variables, nesting, `calc()`, `color-mix()`, layers. **What only Sass can do**: loops, maps, mixins with parameters, functions, `&--modifier`, and variables in media queries.',
        '**Alternatives**: CSS Modules (names are made unique per file, and work together with Sass), Tailwind (ready-made utility classes), CSS-in-JS. New projects often manage without Sass. Many existing ones use it, for example everything based on Bootstrap.',
      ],
      remember: ['Sass is gone after the build.', '`$` = build time, `--` = in the browser.', '`@use`, not `@import`.', 'At most three levels of nesting.'],
      pitfalls: ['Deep nesting creates long selectors with high specificity.', 'Trying to change `$variables` with JavaScript.', 'Large mixins included a hundred times: the CSS file swells.', '`darken()` and `lighten()` are deprecated. Use `color.adjust` or `color.scale`.'],
      code: { title: 'Tokens, a breakpoint mixin and a loop', lang: 'scss', src: `// _tokens.scss
$breakpoints: (md: 768px, lg: 1024px);
$themes: (
  shop:   (brand: #2563eb, surface: #ffffff),
  outlet: (brand: #b45309, surface: #fffbeb),
);

// _tools.scss
@use 'sass:map';
@use 'tokens';

@mixin from($name) {
  @if not map.has-key(tokens.$breakpoints, $name) { @error 'Unknown breakpoint: #{$name}'; }
  @media (min-width: map.get(tokens.$breakpoints, $name)) { @content; }
}

// main.scss
@use 'tokens';
@use 'tools';

// Sass creates the custom properties, the browser can switch them
@each $name, $values in tokens.$themes {
  [data-brand='#{$name}'] {
    @each $key, $value in $values { --#{$key}: #{$value}; }
  }
}

.card {
  padding: 16px;
  background: var(--surface);

  &__title { color: var(--brand); }                 // .card__title
  &:hover  { box-shadow: 0 4px 12px rgb(0 0 0 / .1); }

  @include tools.from(md) { padding: 24px; }
}

// npx sass --watch src/main.scss dist/main.css      (Vite: npm i -D sass, then import './main.scss')` },
      interview: [
        { q: 'What is Sass, and why use it?', a: 'A preprocessor that extends CSS with variables, nesting, mixins, functions, loops and modules, and compiles it to plain CSS. It avoids repetition and helps to organise large stylesheets. The browser never sees Sass, only the result.' },
        { q: 'Difference between Sass and SCSS?', a: 'Two syntaxes of the same language. SCSS uses braces and semicolons like CSS, so every CSS file is valid SCSS. The older Sass syntax uses indentation and leaves both out. SCSS is far more common.' },
        { q: 'Sass variables vs CSS custom properties?', a: 'Sass variables are replaced during the build and cannot change afterwards. Custom properties exist in the browser, are inherited, can be overridden per element and changed with JavaScript. So theming uses custom properties.' },
      ],
      quiz: { q: 'You want to change the brand colour when the user clicks a button. What do you use?', options: ['$brand and a mixin', 'A CSS custom property', '@extend', 'A Sass map'], answer: 1, why: 'Only custom properties exist at run time: `el.style.setProperty("--brand", "#b45309")`.', notes: ['Both are gone after the build.', '', 'It merges selectors during the build.', 'A map also exists only during the build.'] },
    },

    {
      id: 'shadow-dom', cat: 'tools', icon: '👤', title: 'Shadow DOM vs Virtual DOM',
      tagline: 'Two similar names for two completely different things.',
      covers: ['Shadow DOM', 'Shadow DOM vs Virtual DOM', 'Web Components', 'Slots & ::part'], lab: 'shadowDom',
      definition: 'The **shadow DOM** is a **browser feature**: a separate DOM tree attached to an element, whose styles and structure are isolated from the page. The **virtual DOM** is an idea used by **libraries** such as React: a description of the UI in JavaScript objects, compared with the previous one to find the few real DOM changes needed.',
      realWorld: { title: 'the chat widget that looked different on every website', text: 'A company sold a chat widget. On one customer\'s page all buttons were pink, since the page had a rule `button { background: pink }`. On another, the widget changed the page, because it brought its own `.header` class. With a shadow root, both directions were closed. The inside of the widget was still written in React. The virtual DOM worked *inside* the shadow DOM.' },
      problem: 'The interviewer asks: "What is the difference between shadow DOM and virtual DOM?" Many answer that both are faster copies of the DOM. For one of them, that is simply wrong. Which one?',
      sim: { sims: [
        { label: 'Shadow DOM: isolation',
          code: "<style> p { color: red; } </style>\n<p>Page</p>\n<my-card></my-card>\n\nclass MyCard extends HTMLElement {\n  connectedCallback() {\n    const root = this.attachShadow({ mode: 'open' });\n    root.innerHTML = '<style>p { color: blue; }</style><p>Card</p>';\n  }\n}\ncustomElements.define('my-card', MyCard);",
          panels: [P('page', 'Page', 'list'), P('sh', 'Shadow root', 'list')],
          steps: [
            { l: [1, 2], say: 'The page colours all paragraphs red.', set: { page: ['p "Page": red'], sh: [] } },
            { l: 7, say: '`attachShadow` gives the element a tree of its own. This is **real** DOM, just behind a boundary.', set: { sh: ['!(empty tree)'] } },
            { l: 8, say: 'Inside there is a paragraph too. The rule of the page does **not** reach it.', set: { sh: ['!p "Card": blue'] } },
            { l: 8, say: 'And the inner rule does not leak out. The first paragraph stays red.', set: { page: ['!p "Page": still red'] } },
            { say: 'Even `document.querySelectorAll("p")` finds only one. Built-in elements such as `<video>` have hidden their buttons in this way for years.', set: { page: ['p "Page": still red', '!querySelectorAll("p") → 1'] } },
          ] },
        { label: 'Virtual DOM: comparison',
          code: "// render 1\n{ type: 'ul', children: ['Milk', 'Tea'] }\n\n// render 2\n{ type: 'ul', children: ['Milk', 'Tea', 'Bread'] }\n\n// result of the comparison\nul.appendChild(li('Bread'));",
          panels: [P('v', 'Virtual (JavaScript objects)', 'list'), P('d', 'Real DOM', 'list')],
          steps: [
            { l: 2, say: 'React calls your component and gets a **description**: plain objects, no DOM.', set: { v: ['ul: Milk, Tea'], d: ['Milk', 'Tea'] } },
            { l: 5, say: 'The state changes. The component returns a **new** description.', set: { v: ['ul: Milk, Tea', '!ul: Milk, Tea, Bread'] } },
            { l: 8, say: 'React compares the two (reconciliation) and finds one difference.', set: { v: ['ul: Milk, Tea', '!+ Bread'] } },
            { l: 8, say: 'Only this one goes into the real DOM. There is no isolation here, and CSS works as usual.', set: { d: ['Milk', 'Tea', '!Bread'] } },
          ] },
      ] },
      idea: [
        'In one sentence: **shadow DOM is about isolation, virtual DOM is about updates.** One is a standard in the browser, the other a technique in a library. They do not compete and can be used together.',
        'What **does** pass the shadow boundary: inherited properties (`color`, `font-family`) and CSS custom properties. With these you make a component themeable from outside.',
        'What the author opens on purpose: `<slot>` for content from the page, `::part(name)` for styling single pieces from outside, `:host` for the element itself.',
        '**open or closed?** With `open`, `element.shadowRoot` can be reached from outside. `closed` hides it, but it is **no security boundary**: scripts on the page still run in the same world. For untrusted code you need an `iframe`.',
        '**Web Components** are three standards: custom elements, shadow DOM and `<template>`. They pay off for widgets on other people\'s pages, and for design systems used by several frameworks. Inside a single React app, CSS Modules are usually simpler.',
      ],
      remember: ['Shadow = browser, isolates styles.', 'Virtual = library, reduces DOM work.', 'Custom properties pass the boundary.', 'Isolation is not security.'],
      pitfalls: ['Calling the shadow DOM "a lightweight copy of the DOM". That describes the virtual DOM.', 'Expecting global CSS (Tailwind, Bootstrap) to work inside a shadow root.', 'Events: from outside, `event.target` is the host element, not the inner button. Custom events need `composed: true` to get out.', 'A `label for` outside does not find an `id` inside.'],
      code: { title: 'A rating element that can be themed from outside', lang: 'html', src: `<rating-stars value="4" style="--star: orange"><b>Blue shoe</b></rating-stars>

<script type="module">
  const template = document.createElement('template');
  template.innerHTML = \`
    <style>
      :host { display: inline-flex; gap: 8px; align-items: center; }
      :host([hidden]) { display: none; }
      button { font-size: 1.25rem; border: 0; background: none; color: var(--star, gold); cursor: pointer; }
    </style>
    <slot></slot>
    <span part="stars"></span>\`;

  customElements.define('rating-stars', class extends HTMLElement {
    static observedAttributes = ['value'];
    constructor() {
      super();
      this.attachShadow({ mode: 'open' }).append(template.content.cloneNode(true));
      this.shadowRoot.addEventListener('click', (e) => {
        const n = e.target.dataset?.n;
        if (!n) return;
        this.setAttribute('value', n);
        this.dispatchEvent(new CustomEvent('rate', { detail: Number(n), bubbles: true, composed: true }));
      });
    }
    connectedCallback() { this.render(); }
    attributeChangedCallback() { this.render(); }
    render() {
      const value = Number(this.getAttribute('value')) || 0;
      this.shadowRoot.querySelector('[part=stars]').innerHTML = [1, 2, 3, 4, 5]
        .map((n) => \`<button data-n="\${n}" aria-label="\${n} of 5">\${n <= value ? '★' : '☆'}</button>\`).join('');
    }
  });

  document.addEventListener('rate', (e) => console.log(e.target.localName, e.detail));   // rating-stars 5
</script>

<style>
  rating-stars::part(stars) { border: 1px solid #ddd; border-radius: 8px; }   /* allowed: a part */
  rating-stars button { color: red; }                                         /* no effect: isolated */
</style>` },
      interview: [
        { q: 'What is the difference between shadow DOM and virtual DOM?', a: 'The shadow DOM is a browser standard that isolates the markup and styles of a component. The virtual DOM is a technique in libraries such as React: JavaScript objects describe the UI, and comparing them yields the necessary DOM changes. Only the names are similar.' },
        { q: 'Why would you use the shadow DOM?', a: 'For components that must look the same on any page: chat widgets, payment fields, design systems for several frameworks. Styles from the page do not get in, and your own do not get out.' },
        { q: 'How can an iframe or a popup communicate securely with the page?', a: 'With `window.postMessage(data, targetOrigin)`. The sender names the exact target origin instead of `*`. The receiver checks `event.origin` against an allowlist and validates the data before using it.' },
      ],
      quiz: { q: 'A page contains `button { background: red }`. A button is inside a shadow root. What does it look like?', options: ['Red, since global CSS applies everywhere', 'Unchanged, because the selector does not reach into the shadow tree', 'Red, but only with mode "open"', 'It is not displayed'], answer: 1, why: 'Selectors of the page end at the shadow boundary. Only inherited properties and custom properties get in.', notes: ['Not across the shadow boundary.', '', 'The mode only affects access with JavaScript, not styles.', 'It is displayed as normal, with the styles of the shadow root.'] },
    },
  ],
};
