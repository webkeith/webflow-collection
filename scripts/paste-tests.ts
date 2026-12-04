import { Template, buildFragment } from '../engine/webflow';
import type { IxSpec, WfPayload } from '../engine/types';

const TEST_CSS = `
.t-pad { padding: 3rem; }
.t-button.is-dark { background-color: #3b634d; }
.t-button.is-large { font-size: 1.25rem; padding: 1rem 1.5rem; }
.t-panel { overflow: hidden; }
.t-box { padding: 1.5rem; background-color: #f3e4cb; color: #142238; }
.t-box.is-dark { background-color: #142238; color: #ffffff; }
.t-box.is-dark:hover { background-color: #3b634d; }
.t-button { display: inline-block; padding: 0.5rem 1rem; background-color: #142238; color: #ffffff; text-decoration: none; }
.t-image { width: 12rem; height: auto; }
.t-icon { display: flex; width: 2rem; height: 2rem; }
.t-reveal { display: none; padding-top: 1rem; }
.t-marquee { overflow: hidden; padding: 1.5rem; background-color: #f3e4cb; color: #142238; }
.t-track { display: flex; width: max-content; }
@media screen and (max-width: 767px) { .t-box { background-color: #edf0ea; } }
`;
const TEST_IMG = '__LIBIMG:placeholder__';
const TEST_HTML = '<svg><symbol id="i-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 18l6-6M13 6l6 6"/></symbol></svg>';

export interface PasteTest { key: string; name: string; data: WfPayload }

export function buildTests(): PasteTest[] {
  const tpl = new Template({ css: TEST_CSS, html: TEST_HTML + '<div class="t-box is-dark"></div><a class="t-button is-dark is-large"></a>' });
  const t = (key: string, name: string, markup: string, ix?: IxSpec): PasteTest => ({ key, name, data: buildFragment(tpl, markup, ix) });
  return [
    t('t1', 'Div + text', '<div class="t-box">Test 1: div with text</div>'),
    t('t2', 'Heading, paragraph, text link, button', '<div class="t-box"><h2>Test 2</h2><p>Paragraph text.</p><a href="#">Text link</a> <a href="#" class="t-button">Button</a></div>'),
    t('t3', 'Combo class + hover + mobile style', '<div class="t-box is-dark">Test 3: combo is-dark, hover turns green</div>'),
    t('t4', 'Section element', '<section class="t-box">Test 4: section tag</section>'),
    t('t5', 'List', '<ul class="t-box"><li>Test 5: item one</li><li>Item two</li></ul>'),
    t('t6', 'HTML embed (SVG icon)', '<div class="t-box"><span class="t-icon"><svg viewBox="0 0 24 24"><use href="#i-arrow"/></svg></span></div>'),
    t('t7', 'Image by URL', `<div class="t-box"><img class="t-image" src="${TEST_IMG}" alt="Test image"></div>`),
    t('t8', 'Embedded HTML form', '<div class="t-box" data-wf-embed><form><label for="t8">Email</label><input id="t8" type="email"><button type="submit">Send</button></form></div>'),
    t('t9', 'Classic interaction: hover (mouse over/out)', '<div class="t-box"><div class="t-label">Test 9: hover me: text scales up</div></div>', { type: 'hover-zoom', trigger: 't-box', image: 't-label' }),
    t('t10', 'Classic interaction: click (first/second click)', '<div class="t-box"><p class="t-label">Test 10: click this box</p><div class="t-panel"><p>This panel collapses on the first click and opens again on the second.</p></div></div>',
      { type: 'click', trigger: 't-box', first: [{ type: 'size', target: 't-panel', value: 0, duration: 300, easing: 'outQuart' }, { type: 'opacity', target: 't-panel', value: 0, duration: 200 }], second: [{ type: 'size', target: 't-panel', value: 'auto', duration: 300, easing: 'outQuart' }, { type: 'opacity', target: 't-panel', value: 1, duration: 200 }] }),
    t('t11', 'Classic interaction: scroll into view', '<div class="t-box"><p class="t-label">Test 11: fades up when scrolled into view</p></div>',
      { type: 'scroll-into-view', trigger: 't-box', initial: [{ type: 'opacity', target: 't-label', value: 0 }, { type: 'move', target: 't-label', y: 20 }], animate: [{ type: 'opacity', target: 't-label', value: 1, duration: 600, easing: 'outQuart' }, { type: 'move', target: 't-label', y: 0, duration: 600, easing: 'outQuart' }] }),
    t('t12', 'Combo classes: 2 and 3 classes, stacked utility', '<div class="t-box t-pad"><a href="#" class="t-button is-dark">Two classes</a> <a href="#" class="t-button is-dark is-large">Three classes</a></div>'),
    t('t13', 'Classic interaction: click shows and hides a sibling (navbar menus and dropdowns)', '<div class="t-box"><a href="#" class="t-button">Test 13: click to show the panel</a><div class="t-reveal"><p>Shown by a Hide/Show action. Click the button again to hide it.</p></div></div>',
      { type: 'click', trigger: 't-button', first: [{ type: 'display', target: 't-reveal', value: 'block', scope: 'SIBLINGS' }], second: [{ type: 'display', target: 't-reveal', value: 'none', scope: 'SIBLINGS' }] }),
    t('t14', 'Classic interaction: looping move (marquees)', '<div class="t-marquee"><div class="t-track"><span class="t-label">Test 14: this row slides left and repeats.</span></div></div>',
      { type: 'marquee', trigger: 't-marquee', track: 't-track', duration: 6000, distance: -100 }),
  ];
}
