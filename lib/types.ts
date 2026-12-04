import type { WfPayload } from '@/engine/types';

export type Mode = 'interactive' | 'static';
export interface BlockInfo {
  id: string; slug: string; tplName: string; key: string; name: string; category: string; desc: string;
  nav: boolean; global: boolean; nodes: number; styles: number; triggers: number; classes: string[];
  ixDocs: [string, string, string][]; unsupported: string[]; includes: string; ix3: number; ix3Skipped: string[];
}
export interface TemplateInfo {
  slug: string; name: string; source: string; fontNames: string; kind: 'Complete page' | 'Section set';
  missing: string[]; globalId: string; blockIds: string[]; pageIds: string[];
}
export interface ImageInfo { key: string; file: string; path: string; ready: boolean; ratio: string; size: string; use: string; alt: string; prompt: string; figma: string }
export interface LibraryIndex { templates: TemplateInfo[]; blocks: BlockInfo[]; categories: string[]; images: ImageInfo[]; tests: { key: string; name: string }[]; built: string }
export interface Ix3Data { definitions: { name: string; triggers: unknown[]; timelines: unknown[]; conditionalPlayback?: unknown[] }[]; skipped: string[] }
export interface BlockData { json: WfPayload; jsonStatic: WfPayload | null; html: string | null; htmlStatic: string | null; ix3?: Ix3Data }
export interface PageItem { uid: string; src: string | null; name: string; tpl: string; mode: Mode; data: WfPayload; report: PasteReport }
export interface PasteReport { nodes: number; styles: number; kept: number; skipped: string[]; unverified: number }
