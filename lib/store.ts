'use client';
import { useSyncExternalStore } from 'react';
import type { Calibration } from './payload';
import type { BlockData, Mode, PageItem } from './types';

export interface Clip { text: string; src: string | null; name: string; tpl: string; mode: Mode; sent: string }
export interface State {
  hydrated: boolean;
  urls: Record<string, string>;
  modes: Record<string, 'static'>;
  fullModes: Record<string, 'static'>;
  calib: Calibration | null;
  page: PageItem[];
  pageSel: string | null;
  pageNotes: { kind: 'ok' | 'diff' | 'info'; text: string }[];
  clip: Clip | null;
  selected: string | null;
}

const KEYS = { urls: 'blocklib:image-urls', modes: 'blocklib:modes', fullModes: 'blocklib:full-modes', calib: 'blocklib:ix-calibration', page: 'blocklib:page' } as const;
const initial: State = { hydrated: false, urls: {}, modes: {}, fullModes: {}, calib: null, page: [], pageSel: null, pageNotes: [], clip: null, selected: null };
let state = initial;
const listeners = new Set<() => void>();

export const getState = () => state;
export function setState(patch: Partial<State>): boolean {
  state = { ...state, ...patch };
  let saved = true;
  for (const k of Object.keys(KEYS) as (keyof typeof KEYS)[]) {
    if (!(k in patch)) continue;
    try {
      if (state[k] === null) localStorage.removeItem(KEYS[k]); else localStorage.setItem(KEYS[k], JSON.stringify(state[k]));
    } catch { saved = false; }
  }
  listeners.forEach((l) => l());
  return saved;
}

function read<T>(k: string, fallback: T): T {
  try { const v = JSON.parse(localStorage.getItem(k) ?? 'null'); return v ?? fallback; } catch { return fallback; }
}
export function hydrate() {
  if (state.hydrated) return;
  const page = read<PageItem[]>(KEYS.page, []);
  state = { ...state, hydrated: true, urls: read(KEYS.urls, {}), modes: read(KEYS.modes, {}), fullModes: read(KEYS.fullModes, {}), calib: read(KEYS.calib, null),
    page: (Array.isArray(page) ? page : []).filter((it) => it && it.uid && it.data && it.data.payload && it.report).map((it) => ({ ...it, mode: it.mode === 'static' ? 'static' : 'interactive' })) };
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state), () => selector(initial));
}

const cache = new Map<string, BlockData>();
const pending = new Map<string, Promise<BlockData>>();
export const peekBlock = (id: string) => cache.get(id);
export function loadBlock(id: string): Promise<BlockData> {
  const have = cache.get(id);
  if (have) return Promise.resolve(have);
  let p = pending.get(id);
  if (!p) {
    p = fetch(`/data/blocks/${id}.json`).then((r) => { if (!r.ok) throw new Error(`block ${id} not found`); return r.json(); }).then((d: BlockData) => { cache.set(id, d); pending.delete(id); return d; });
    pending.set(id, p);
  }
  return p;
}
export const modeOf = (s: State, id: string): Mode => (s.modes[id] === 'static' ? 'static' : 'interactive');
export const fullModeOf = (s: State, slug: string): Mode => (s.fullModes[slug] === 'static' ? 'static' : 'interactive');
