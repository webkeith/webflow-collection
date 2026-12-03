import raw from './generated/index.json';
import type { BlockInfo, LibraryIndex, Mode, TemplateInfo } from './types';

export const library = raw as unknown as LibraryIndex;
export const blockById = new Map<string, BlockInfo>(library.blocks.map((b) => [b.id, b]));
export const templateBySlug = new Map<string, TemplateInfo>(library.templates.map((t) => [t.slug, t]));

// Previews are .htm files: Vercel serves every .html file of a static export without its extension, so .html addresses 404 there.
export const previewSrc = (id: string, mode: Mode) => `/preview/${id}${mode === 'static' ? '.static' : ''}.htm`;
export const fullSrc = (slug: string, mode: Mode) => `/preview/full/${slug}${mode === 'static' ? '.static' : ''}.htm`;
