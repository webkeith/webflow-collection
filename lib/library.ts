import raw from './generated/index.json';
import type { BlockInfo, LibraryIndex, TemplateInfo } from './types';

export const library = raw as unknown as LibraryIndex;
export const blockById = new Map<string, BlockInfo>(library.blocks.map((b) => [b.id, b]));
export const templateBySlug = new Map<string, TemplateInfo>(library.templates.map((t) => [t.slug, t]));
export const sections = library.blocks.filter((b) => !b.global);
