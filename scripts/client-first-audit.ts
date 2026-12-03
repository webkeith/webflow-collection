// Client-First audit for a template: npm run audit:client-first -- <slug>
// Checks section structure, class naming, custom + utility stacking and that utilities exist in the CSS.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';
import type { Element } from 'domhandler';

const slug = process.argv[2];
if (!slug) { console.error('Usage: npm run audit:client-first -- <template slug>'); process.exit(2); }
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'templates', slug);
const $ = cheerio.load(readFileSync(path.join(dir, 'index.html'), 'utf8'));
const css = readFileSync(path.join(dir, 'style.css'), 'utf8');
const main = $('.page-wrapper').first();
const issues: [string, string][] = [];
const cls = (el: Element) => (el.attribs.class ?? '').split(/\s+/).filter(Boolean);
const NAME = /^(is-[a-z0-9-]+|[a-z0-9]+(-[a-z0-9]+)*(_[a-z0-9]+(-[a-z0-9]+)*)?)$/;
const CF = /^(page-wrapper|main-wrapper|global-styles|padding-(global|section-(small|medium|large)|[a-z0-9-]+)|margin-[a-z0-9-]+|container-(small|medium|large)|heading-style-h[1-6]|text-(size|weight|style|align|color)-[a-z0-9-]+|button|button-group|max-width-[a-z0-9-]+|align-(center|left|right)|background-color-[a-z0-9-]+|hide(-[a-z-]+)?|icon-(embed|1x1)-[a-z]+|spacer-[a-z0-9-]+|layer|overflow-[a-z]+|pointer-events-[a-z]+|z-index-[0-9]+|form_[a-z-]+)$/;

const used = new Set<string>();
main.find('[class]').each((_, el) => {
  for (const c of cls(el)) if (!c.includes('_')) used.add(c);
  if (el.name === 'svg' || $(el).parents('svg').length) return;
  const list = cls(el);
  for (const c of list) if (!NAME.test(c)) issues.push(['naming', c]);
  const custom = list.filter((c) => c.includes('_')), util = list.filter((c) => !c.includes('_') && !c.startsWith('is-'));
  if (custom.length && util.length) issues.push(['custom+utility stacked', list.join(' ')]);
  if (list.length > 1 && list[0].startsWith('is-')) issues.push(['combo before base', list.join(' ')]);
});
main.find('section').each((_, sec) => {
  const name = cls(sec).find((c) => c.startsWith('section_'));
  if (!name) { issues.push(['section without section_ class', cls(sec).join(' ')]); return; }
  let el: Element = sec, ok = true;
  const kids = (e: Element) => e.children.filter((k): k is Element => k.type === 'tag' && !!(k as Element).attribs.class);
  for (const want of ['padding-global', 'container-', 'padding-section-']) {
    const next = kids(el).find((k) => cls(k).some((c) => c.startsWith(want)));
    if (!next) { issues.push(['structure', `${name}: missing ${want}* (found ${kids(el).slice(0, 3).map((k) => cls(k).join(' ')).join(' | ')})`]); ok = false; break; }
    el = next;
  }
  if (ok && !kids(el).some((k) => cls(k).some((c) => c.includes('_')))) issues.push(['structure', `${name}: no component inside padding-section`]);
});
for (const tag of ['header', 'footer']) main.find(tag).each((_, el) => { if (!cls(el).some((c) => c.endsWith('_component'))) issues.push([tag, `${cls(el).join(' ')} is not a *_component`]); });
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
for (const c of [...used].sort()) {
  if (!CF.test(c) && !c.startsWith('is-')) issues.push(['not a Client-First utility (needs folder_ prefix)', c]);
  if (!new RegExp(`\\.${escape(c)}(?![\\w-])`).test(css) && !['main-wrapper', 'page-wrapper'].includes(c)) issues.push(['utility without CSS', c]);
}
const counts = new Map<string, number>();
for (const [k] of issues) counts.set(k, (counts.get(k) ?? 0) + 1);
for (const [k, n] of counts) console.log(`${k}: ${n}`);
for (const line of new Set(issues.map(([k, v]) => ` - ${k} | ${v}`))) console.log(line);
console.log('TOTAL', issues.length);
