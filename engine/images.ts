/**
 * Assigns the library's shared placeholder images to every image slot in a template.
 *
 * 1. Brand marks and the 3D fallback keep their own image (KEEP).
 * 2. Full-bleed background images use dark-background when an overlay sits on top, light-background otherwise.
 * 3. Blog blocks cycle through blog-1 to blog-6, continuing across a template's blog blocks.
 * 4. Avatars use the image with people in it.
 * 5. Everything else cycles through featured-image-1 to featured-image-3.
 * Alt text that described an old photo is replaced with the new image's alt; empty (decorative) alts stay empty.
 */
import type { CheerioAPI } from 'cheerio';
import type { Element } from 'domhandler';
import type { Registry, TemplateMeta } from './types';

const KEEP = new Set(['logo-dark', 'logo-light', 'tumbler-placeholder']);
const BLOG = [1, 2, 3, 4, 5, 6].map((i) => `blog-${i}`);
const FEATURED = [1, 2, 3].map((i) => `featured-image-${i}`);
const AVATAR = 'featured-image-3';
const BACKGROUND = /(_bg|background)/;
const PORTRAIT = /(avatar|portrait|headshot)/;

export function assignImages($: CheerioAPI, meta: TemplateMeta, registry: Registry) {
  let b = 0;
  (meta.blocks ?? []).forEach((block, n) => {
    const el = $(block.selector).first();
    if (!el.length) return;
    let i = 0;
    el.find('img').each((_, img) => {
      const src = img.attribs.src ?? '';
      if (!src.startsWith('lib-image:')) return;
      const key = src.slice('lib-image:'.length);
      const cls = (img.attribs.class ?? '').split(/\s+/).filter(Boolean).join(' ');
      if (KEEP.has(key) || cls.includes('lightbox')) return;
      let next: string;
      if (BACKGROUND.test(cls)) {
        const siblings = (img.parent as Element).children.filter((c): c is Element => c.type === 'tag');
        next = siblings.some((s) => (s.attribs.class ?? '').includes('overlay')) ? 'dark-background' : 'light-background';
      } else if (block.category === 'Blog') {
        next = BLOG[b++ % BLOG.length];
      } else if (PORTRAIT.test(cls)) {
        next = AVATAR;
      } else {
        next = FEATURED[(n + i++) % FEATURED.length];
      }
      img.attribs.src = 'lib-image:' + next;
      if (img.attribs.alt) img.attribs.alt = registry[next]?.alt ?? img.attribs.alt;
    });
  });
}
