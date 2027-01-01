import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Quiz as CaseQuiz } from '../casekit/Chapters.jsx';
import { StudyContext } from '../casekit/ui.jsx';
import { API_LABS } from '../devstack/ApiLabs.jsx';
import { DRILL } from '../devstack/apiSim.js';
import { shuffled } from '../shuffled.js';

/* The data keeps `answer` in one place; what the reader sees must not. With Math.random() pinned to 0 the
   shuffle turns 0,1,2,3 into 1,2,3,0, so a renderer that shows the options as written fails here. */
afterEach(() => vi.restoreAllMocks());

const words = ['alpha', 'bravo', 'charlie', 'delta'];
const positions = (html, list) => list.map((w) => html.indexOf(w));
const inOrder = (xs) => xs.every((x, i) => x >= 0 && (i === 0 || xs[i - 1] < x));

describe('quiz options are shuffled', () => {
  it('returns every position exactly once', () => {
    for (let n = 1; n <= 6; n++) expect(shuffled(n).sort()).toEqual([...Array(n).keys()]);
  });

  it('on case study pages', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const study = { quiz: [{ q: 'Which one?', options: words, answer: 1, why: 'because' }] };
    const html = renderToStaticMarkup(h(StudyContext.Provider, { value: study }, h(CaseQuiz)));
    expect(inOrder(positions(html, ['bravo', 'charlie', 'delta', 'alpha']))).toBe(true);
  });

  it('in the API design drill', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const html = renderToStaticMarkup(h(API_LABS['api-design-drill'].Lab));
    const why = DRILL[0].options.map((o) => o.t.match(/`([^`]+)`/)[1].replaceAll('"', '&quot;'));
    expect(inOrder(positions(html, [why[1], why[2], why[3], why[0]]))).toBe(true);
  });
});
