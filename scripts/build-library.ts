// Builds everything the app serves from the template sources: Webflow payloads, previews and the library index.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Template, buildBlock, buildGlobal, type BuiltBlock } from '../engine/webflow';
import type { BlockMeta, Registry, TemplateMeta } from '../engine/types';
import type { BlockInfo, ImageInfo, LibraryIndex, TemplateInfo } from '../lib/types';
import { buildTests } from './paste-tests';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = path.join(ROOT, 'public');
const TEMPLATE_ORDER = ['clearance', 'altitude', 'linehaul', 'keystone', 'tradewind', 'meridian', 'vessel', 'cantina', 'dusk', 'lantern'];
const CATEGORY_ORDER = ['Navbar', 'Hero Header', 'How It Works', 'Feature', 'Stats', 'Layout', 'Signup Form', 'Logo List', 'Testimonial', 'Gallery', 'Menu', 'Pricing', 'FAQ', 'Blog', 'Contact', 'Events', 'CTA', 'Utility', 'Footer'];

const write = (rel: string, data: string) => { const f = path.join(PUBLIC, rel); mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, data); };
for (const dir of ['data', 'preview', 'images']) rmSync(path.join(PUBLIC, dir), { recursive: true, force: true });

const registry: Registry = JSON.parse(readFileSync(path.join(ROOT, 'images.json'), 'utf8'));
const images: ImageInfo[] = Object.entries(registry).map(([key, img]) => {
  const ready = existsSync(path.join(ROOT, 'images', img.file));
  return { key, file: img.file, ready, path: '/images/' + (ready ? img.file : registry.placeholder.file), ratio: img.ratio ?? '', size: img.size ?? '', use: img.use ?? '', alt: img.alt ?? '', prompt: img.prompt ?? '', figma: img.figma ?? '' };
});
mkdirSync(path.join(PUBLIC, 'images'), { recursive: true });
for (const img of images) if (img.ready) cpSync(path.join(ROOT, 'images', img.file), path.join(PUBLIC, 'images', img.file));
for (const extra of ['placeholder.svg', 'placeholder.webp']) if (existsSync(path.join(ROOT, 'images', extra))) cpSync(path.join(ROOT, 'images', extra), path.join(PUBLIC, 'images', extra));
const localPath = new Map(images.map((i) => [i.key, i.path]));
const resolveLocal = (html: string) => html.replace(/lib-image:([\w-]+)/g, (_, k: string) => localPath.get(k) ?? localPath.get('placeholder')!);

// Previews are written as .htm, not .html: Vercel serves every .html file of a static export without its extension, so .html addresses 404 there.
function previewDoc(tpl: Template, body: string, navScript: boolean, spacer: boolean): string {
  const sprite = tpl.$('svg').first();
  const fonts = tpl.meta.fonts ? `<link rel="stylesheet" href="${tpl.meta.fonts}">` : '';
  return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    + `<meta name="robots" content="noindex">${fonts}<link rel="stylesheet" href="/preview/${tpl.meta.slug}.css"><base target="_blank"></head><body>`
    + (sprite.length ? tpl.$.html(sprite) : '') + '<div class="page-wrapper">' + resolveLocal(body) + '</div>'
    + (spacer ? '<div style="height:22rem"></div>' : '') + (navScript ? tpl.navScript : '') + '</body></html>';
}

const PAGE_ORDER = ['Navbar', 'Hero Header', 'Logo List', 'Feature', 'How It Works', 'Layout', 'Stats', 'Gallery', 'Menu', 'Testimonial', 'Pricing', 'FAQ', 'Blog', 'Events', 'Contact', 'CTA', 'Footer'];
const PAGE_LIMIT: Record<string, number> = { Feature: 2, Layout: 2 };

/** The blocks that make up a template's full page: "page" in meta.json, or one block per category in a typical page order. */
function pageKeys(meta: TemplateMeta): string[] {
  if (meta.page?.length) return meta.page;
  return PAGE_ORDER.flatMap((c) => meta.blocks.filter((b) => b.category === c).slice(0, PAGE_LIMIT[c] ?? 1).map((b) => b.key));
}

function includes(meta: BlockMeta, r: BuiltBlock): string {
  const parts: string[] = [];
  if (r.ixDocs.length) parts.push('Webflow interactions');
  // Only a block's own widget embed can carry a script: accordions, marquees, menus and entrances are native interactions.
  if (r.json.payload.nodes.some((n) => n.type === 'HtmlEmbed' && String(n.data?.embed?.meta?.html ?? '').includes('<script'))) parts.push('a script');
  return parts.length ? 'Includes ' + parts.join(' and ') : 'Includes hover transitions';
}

const templates: TemplateInfo[] = [], blocks: BlockInfo[] = [];
let ix3Total = 0;
for (const slug of TEMPLATE_ORDER) {
  const tpl = new Template({ folder: path.join(ROOT, 'templates', slug), registry });
  write(`preview/${slug}.css`, tpl.cssText);
  const g = buildGlobal(tpl);
  const globalId = `${slug}-global`;
  write(`data/blocks/${globalId}.json`, JSON.stringify({ json: g, jsonStatic: null, html: null, htmlStatic: null }));
  blocks.push({ id: globalId, slug, tplName: tpl.meta.name, key: 'global', name: 'Global styles + page structure', category: 'Global',
    desc: `Paste first, once per project. page-wrapper > global-styles embed (fonts: ${tpl.meta.font_names ?? ''}, custom CSS Webflow can't style natively) + main-wrapper.`,
    nav: false, global: true, nodes: g.payload.nodes.length, styles: g.payload.styles.length, triggers: 0,
    classes: g.payload.styles.filter((s) => !s.comb).map((s) => s.name).sort(), ixDocs: [], unsupported: [], includes: '', ix3: 0, ix3Skipped: [] });
  const ids: string[] = [];
  const built = new Map<string, { meta: BlockMeta; html: string; htmlStatic: string }>();
  for (const meta of tpl.meta.blocks) {
    const r = buildBlock(tpl, meta);
    const id = `${slug}-${meta.key}`;
    write(`data/blocks/${id}.json`, JSON.stringify({ json: r.json, jsonStatic: r.jsonStatic, html: r.html, htmlStatic: r.htmlStatic, ix3: r.ix3 }));
    ix3Total += r.ix3.definitions.length;
    write(`preview/${id}.htm`, previewDoc(tpl, r.html, !!meta.nav, !!meta.nav));
    write(`preview/${id}.static.htm`, previewDoc(tpl, r.htmlStatic, false, false));
    const p = r.json.payload;
    blocks.push({ id, slug, tplName: tpl.meta.name, key: meta.key, name: meta.name, category: meta.category, desc: meta.desc ?? '', nav: !!meta.nav, global: false,
      nodes: p.nodes.length, styles: p.styles.length, triggers: p.ix2.events.length, classes: [...new Set(p.styles.filter((s) => !s.comb).map((s) => s.name))].sort(),
      ixDocs: r.ixDocs, unsupported: r.ixUnsupported, includes: includes(meta, r), ix3: r.ix3.definitions.length, ix3Skipped: r.ix3.skipped });
    ids.push(id);
    built.set(meta.key, { meta, html: r.html, htmlStatic: r.htmlStatic });
  }
  const page = pageKeys(tpl.meta).map((k) => {
    const b = built.get(k);
    if (!b) throw new Error(`${slug}: "page" in meta.json lists "${k}", which is not a block key`);
    return b;
  });
  const hasNav = page.some((b) => b.meta.nav), hasFooter = page.some((b) => b.meta.category === 'Footer');
  write(`preview/full/${slug}.htm`, previewDoc(tpl, page.map((b) => b.html).join(''), hasNav, false));
  write(`preview/full/${slug}.static.htm`, previewDoc(tpl, page.map((b) => b.htmlStatic).join(''), false, false));
  templates.push({ slug, name: tpl.meta.name, source: tpl.meta.source ?? '', fontNames: tpl.meta.font_names ?? '', kind: hasNav && hasFooter ? 'Complete page' : 'Section set',
    missing: [...(hasNav ? [] : ['navbar']), ...(hasFooter ? [] : ['footer'])], globalId, blockIds: ids, pageIds: page.map((b) => `${slug}-${b.meta.key}`) });
}

const tests = buildTests();
for (const t of tests) write(`data/tests/${t.key}.json`, JSON.stringify(t.data));
const present = new Set(blocks.map((b) => b.category));
const index: LibraryIndex = { templates, blocks, categories: ['Global', ...CATEGORY_ORDER].filter((c) => present.has(c)), images, tests: tests.map(({ key, name }) => ({ key, name })), built: new Date().toISOString().slice(0, 10) };
mkdirSync(path.join(ROOT, 'lib', 'generated'), { recursive: true });
writeFileSync(path.join(ROOT, 'lib', 'generated', 'index.json'), JSON.stringify(index));
console.log(`library: ${templates.length} templates, ${blocks.length} blocks, ${images.filter((i) => i.ready).length}/${images.length} images`);
