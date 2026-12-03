import type { WfPayload } from '@/engine/types';
import type { Mode, PageItem, PasteReport } from './types';

const KNOWN_ACTIONS = new Set(['STYLE_OPACITY', 'TRANSFORM_MOVE', 'TRANSFORM_SCALE', 'TRANSFORM_ROTATE', 'STYLE_SIZE']);
const ALL_MEDIA = ['main', 'medium', 'small', 'tiny'];
type Used = Record<string, boolean>;
type Ix = WfPayload['payload']['ix2'];

export function uuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); });
}
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : /s$/.test(word) ? 'es' : 's'}`;
export const modeLabel = (mode: Mode) => (mode === 'static' ? 'static version' : 'interactive version');
export const detectMode = (text: string): Mode => (text.includes('"data-interactions"') ? 'static' : 'interactive');

/** Gives every event, action list and action item a fresh id that is not in `used`, keeping their cross-references. */
function renumber(ix: Ix, used: Used) {
  const n = ix.events.length * 2 + ix.actionLists.length + 2;
  let base = 0, clash = true;
  while (clash) {
    base = 100000 + Math.floor(Math.random() * 800000);
    clash = false;
    for (let i = 0; i <= n; i++) if (used['e-' + (base + i)] || used['a-' + (base + i)]) { clash = true; break; }
  }
  const ev: Record<string, string> = {}, li: Record<string, string> = {};
  let k = 0;
  for (const e of ix.events) ev[e.id] = 'e-' + (base + ++k);
  const evId = (old: string | null) => { if (!old) return old; if (!ev[old]) ev[old] = 'e-' + (base + ++k); return ev[old]; };
  let j = 0;
  for (const a of ix.actionLists) li[a.id] = 'a-' + (base + ++j);
  for (const a of ix.actionLists) {
    const old = a.id;
    a.id = li[old];
    for (const g of a.actionItemGroups) for (const it of g.actionItems) it.id = String(it.id).startsWith(old) ? a.id + String(it.id).slice(old.length) : a.id + '-n-' + uuid().slice(0, 4);
    used[a.id] = true;
  }
  for (const e of ix.events) {
    e.id = ev[e.id];
    const c = e.action.config;
    c.actionListId = li[c.actionListId];
    if (c.autoStopEventId) c.autoStopEventId = evId(c.autoStopEventId);
    used[e.id] = true;
  }
  for (const o of Object.keys(ev)) used[ev[o]] = true;
}

export function usedIds(items: PageItem[]): Used {
  const used: Used = {};
  for (const it of items) {
    const ix = it.data.payload.ix2;
    for (const e of ix.events) { used[e.id] = true; if (e.action.config.autoStopEventId) used[e.action.config.autoStopEventId] = true; }
    for (const a of ix.actionLists) used[a.id] = true;
  }
  return used;
}

/** A fresh copy of a block: new element ids, renumbered interactions, and interaction parts that point outside the block dropped. */
export function instantiate(text: string, used: Used = {}): { data: WfPayload; report: PasteReport } {
  const d = JSON.parse(text) as WfPayload;
  if (!d || d.type !== '@webflow/XscpData' || !d.payload || !Array.isArray(d.payload.nodes)) throw new Error('not block data');
  const p = d.payload, skipped: string[] = [];
  let unverified = 0;
  p.styles = p.styles || [];
  const src = (p.ix2 && typeof p.ix2 === 'object' ? p.ix2 : {}) as Partial<Ix>;
  const ix: Ix = (p.ix2 = { interactions: src.interactions || [], events: src.events || [], actionLists: src.actionLists || [] });
  const ids: Record<string, string> = {}, styleIds: Record<string, boolean> = {};
  for (const n of p.nodes) ids[n._id] = uuid();
  for (const s of p.styles) styleIds[s._id] = true;
  for (const n of p.nodes) {
    n._id = ids[n._id];
    if (n.children) n.children = n.children.filter((c) => ids[c]).map((c) => ids[c]);
    if (n.classes) n.classes = n.classes.filter((c) => styleIds[c]);
  }
  const nodeId = (id: unknown) => { const s = String(id || ''); return ids[s] || ids[s.split('|').pop()!] || null; };
  const hasClasses = (list?: string[]) => (list || []).every((g) => styleIds[g]);
  const firstWith = (chain: string[]) => {
    for (const n of p.nodes) { const c = n.classes || []; if (chain.length && chain.every((g, i) => c[i] === g)) return n._id; }
    return null;
  };
  ix.actionLists = ix.actionLists.filter((a) => {
    a.actionItemGroups = (a.actionItemGroups || []).map((g: any) => {
      g.actionItems = (g.actionItems || []).filter((it: any) => {
        const t = it.config && it.config.target;
        if (!t) { skipped.push('animation step without a target'); return false; }
        if (t.selectorGuids && !hasClasses(t.selectorGuids)) { skipped.push('animation step whose target class is not in the block'); return false; }
        if (t.id) { const id = nodeId(t.id); if (!id) { skipped.push('animation step whose target element is not in the block'); return false; } t.id = id; }
        if (!KNOWN_ACTIONS.has(it.actionTypeId)) unverified++;
        return true;
      });
      return g;
    }).filter((g: any) => g.actionItems.length);
    return a.actionItemGroups.length;
  });
  const lists = new Set(ix.actionLists.map((a) => a.id));
  ix.events = ix.events.filter((e) => {
    const c = e.action && e.action.config;
    if (!c || !lists.has(c.actionListId)) { skipped.push('trigger with no usable animation'); return false; }
    const t = e.target || (e.targets || [])[0];
    if (!t) { skipped.push('trigger without a target'); return false; }
    let id = nodeId(t.id);
    if (t.appliesTo === 'CLASS') {
      if (!(t.styleBlockIds || []).length || !hasClasses(t.styleBlockIds)) { skipped.push('trigger whose class is not in the block'); return false; }
      id = id || firstWith(t.styleBlockIds);
    }
    if (!id) { skipped.push('trigger outside the block (page or missing element)'); return false; }
    t.id = id;
    e.target = t;
    e.targets = [JSON.parse(JSON.stringify(t))];
    if (!Array.isArray(e.mediaQueries) || !e.mediaQueries.length) e.mediaQueries = ALL_MEDIA.slice();
    return true;
  });
  const live = new Set(ix.events.map((e) => e.action.config.actionListId));
  ix.actionLists = ix.actionLists.filter((a) => live.has(a.id));
  renumber(ix, { ...used });
  return { data: d, report: { nodes: p.nodes.length, styles: p.styles.length, kept: ix.events.length, skipped, unverified } };
}

function styleKeys(styles: WfPayload['payload']['styles']): Record<string, string> {
  const parent: Record<string, string> = {}, byId: Record<string, (typeof styles)[number]> = {}, keys: Record<string, string> = {};
  for (const s of styles) { byId[s._id] = s; for (const c of s.children || []) parent[c] = s._id; }
  const key = (id: string, depth: number): string => (parent[id] && depth < 8 ? key(parent[id], depth + 1) + '&' : '') + byId[id].name;
  for (const s of styles) keys[s._id] = key(s._id, 0);
  return keys;
}

/** One payload from several block instances: classes de-duplicated by name, repeated class interactions kept once. */
export function mergeItems(items: { data: WfPayload }[]): { data: WfPayload; clashes: string[]; dupes: number } {
  const first = items[0].data;
  const out: WfPayload = { type: first.type, payload: { nodes: [], styles: [], assets: [], ix1: [], ix2: { interactions: [], events: [], actionLists: [] } }, meta: first.meta || {} };
  const kept: Record<string, WfPayload['payload']['styles'][number]> = {}, clashes: Record<string, boolean> = {}, sigs: Record<string, boolean> = {}, assets: Record<string, boolean> = {};
  let dupes = 0;
  for (const it of items) {
    const p = JSON.parse(JSON.stringify(it.data.payload)) as WfPayload['payload'];
    const keys = styleKeys(p.styles), map: Record<string, string> = {};
    for (const s of p.styles) {
      const k = keys[s._id], have = kept[k];
      if (!have) { kept[k] = s; map[s._id] = s._id; out.payload.styles.push(s); continue; }
      map[s._id] = have._id;
      if (have.styleLess !== s.styleLess || JSON.stringify(have.variants || {}) !== JSON.stringify(s.variants || {})) clashes[s.name] = true;
    }
    for (const s of p.styles) {
      const target = kept[keys[s._id]];
      for (const c of s.children || []) { const m = map[c]; if (m && !target.children.includes(m)) target.children.push(m); }
    }
    for (const s of p.styles) if (kept[keys[s._id]] === s) s.children = [...new Set((s.children || []).map((c) => map[c] || c))];
    const mapAll = (list?: string[]) => (list || []).map((g) => map[g] || g);
    for (const n of p.nodes) { if (n.classes) n.classes = mapAll(n.classes); out.payload.nodes.push(n); }
    for (const a of p.assets || []) { const k = a._id || JSON.stringify(a); if (!assets[k]) { assets[k] = true; out.payload.assets.push(a); } }
    const listById: Record<string, any> = {}, drop: Record<string, boolean> = {};
    for (const a of p.ix2.actionLists) {
      listById[a.id] = a;
      for (const g of a.actionItemGroups) for (const x of g.actionItems) { const t = x.config.target; if (t.selectorGuids) t.selectorGuids = mapAll(t.selectorGuids); }
    }
    for (const e of p.ix2.events) {
      for (const t of [e.target, ...(e.targets || [])]) if (t && t.styleBlockIds) t.styleBlockIds = mapAll(t.styleBlockIds);
      if (e.target.appliesTo !== 'CLASS') continue;
      const a = listById[e.action.config.actionListId];
      const sig = e.eventTypeId + '|' + e.target.styleBlockIds.join(',') + '|' + (e.mediaQueries || []).join(',') + '|' + JSON.stringify(a.actionItemGroups.map((g: any) => g.actionItems.map((x: any) => [x.actionTypeId, x.config])));
      if (sigs[sig]) { drop[e.id] = true; dupes++; } else sigs[sig] = true;
    }
    const live = new Set<string>();
    for (const e of p.ix2.events) if (!drop[e.id]) { live.add(e.action.config.actionListId); out.payload.ix2.events.push(e); }
    for (const a of p.ix2.actionLists) if (live.has(a.id)) out.payload.ix2.actionLists.push(a);
  }
  return { data: out, clashes: Object.keys(clashes), dupes };
}

export function reportText(r: PasteReport): string {
  let t = `${plural(r.nodes, 'element')}, ${plural(r.styles, 'class')}, ${plural(r.kept, 'interaction trigger')} kept`;
  if (r.skipped.length) t += `; ${r.skipped.length} skipped (${[...new Set(r.skipped)].join('; ')})`;
  if (r.unverified) t += `; ${plural(r.unverified, 'animation step')} of a type this library does not generate, kept as is`;
  return t + '.';
}

export interface Calibration { targetIdFormat: 'prefixed' | 'bare'; prefix?: string }

/** Rewrites interaction targets to "pageId|elementId" when a real Designer copy showed that Webflow uses that form. */
export function adaptForWebflow(text: string, calib: Calibration | null): string {
  if (!calib || calib.targetIdFormat !== 'prefixed' || !text.includes('"ix2"')) return text;
  let d: WfPayload;
  try { d = JSON.parse(text); } catch { return text; }
  const ids = new Set(d.payload.nodes.map((n) => n._id));
  const fix = (t: any) => { if (t && t.id && ids.has(t.id)) t.id = calib.prefix + '|' + t.id; };
  for (const ev of d.payload.ix2.events || []) { fix(ev.target); (ev.targets || []).forEach(fix); }
  for (const a of d.payload.ix2.actionLists || []) for (const g of a.actionItemGroups || []) for (const it of g.actionItems) fix(it.config.target);
  return JSON.stringify(d);
}

export interface CalibLine { kind: 'ok' | 'diff' | 'info'; text: string }

/** Compares a block copied from the Webflow Designer with what the library generates. */
export function analyseCopy(d: any): { lines: CalibLine[]; result: Calibration | null } {
  const lines: CalibLine[] = [];
  const li = (kind: CalibLine['kind'], text: string) => lines.push({ kind, text });
  const p = d.payload || {};
  const nodes: any[] = p.nodes || [], styles: any[] = p.styles || [], ix = p.ix2 || {};
  const nodeIds = new Set(nodes.map((n) => n._id));
  const byId: Record<string, any> = {};
  for (const s of styles) byId[s._id] = s;
  li('info', `${nodes.length} elements, ${styles.length} classes, ${(ix.events || []).length} interaction events, ${(ix.actionLists || []).length} action lists.`);
  const multi = nodes.filter((n) => (n.classes || []).length > 1);
  if (multi.length) {
    let allCombo = true, linked = true;
    for (const n of multi) n.classes.forEach((id: string, i: number) => {
      const s = byId[id]; if (!s) return;
      if (i > 0 && s.comb !== '&') allCombo = false;
      if (i > 0 && byId[n.classes[i - 1]] && !(byId[n.classes[i - 1]].children || []).includes(id)) linked = false;
    });
    li(allCombo ? 'ok' : 'diff', allCombo ? 'Every class after the first is a combo (comb "&"). Matches the library.' : 'Webflow stored a non-combo class after the first one, the library will need an update. Please send the sample.');
    li(linked ? 'ok' : 'diff', linked ? 'Each combo is listed in the previous class’s children. Matches the library.' : 'Combos are not listed in the previous class’s children, the library adds that link. Please send the sample.');
  } else li('info', 'No element with a combo class in this copy, so combo encoding could not be checked.');
  const events: any[] = ix.events || [];
  if (!events.length) {
    li('diff', 'This copy has no classic interaction data. Select an element whose class has a Mouse hover interaction (Classic Interactions panel) and copy again.');
    return { lines, result: null };
  }
  const idPat = events.every((e) => /^e(-\d+)?$/.test(e.id)) && (ix.actionLists || []).every((a: any) => /^a(-\d+)?$/.test(a.id));
  li(idPat ? 'ok' : 'diff', idPat ? 'Event and action-list ids use e-N / a-N. Matches the library.' : `Interaction ids use a different pattern: ${events[0].id} / ${((ix.actionLists || [])[0] || {}).id}. Please send the sample.`);
  let bare = false, prefixed = false, prefix: string | undefined;
  const other: string[] = [];
  for (const e of events) {
    const t = e.target || {}, id: string = t.id || '';
    if (nodeIds.has(id)) bare = true;
    else if (id.indexOf('|') > 0 && nodeIds.has(id.split('|')[1])) { prefixed = true; prefix = id.split('|')[0]; }
    else other.push(`${t.appliesTo}:${id || t.selector || '?'}`);
  }
  let result: Calibration | null = null;
  if (prefixed && !bare) { result = { targetIdFormat: 'prefixed', prefix }; li('diff', 'Webflow references pasted elements as "pageId|elementId". Saved: future copies will use that format.'); }
  else if (bare && !prefixed) { result = { targetIdFormat: 'bare' }; li('ok', 'Webflow references pasted elements by their element id. Matches the library.'); }
  if (other.length) li('diff', `Some triggers point outside the copied elements (${other.slice(0, 3).join(', ')}). Page triggers are expected here; they are never pasted.`);
  const cls = events.filter((e) => e.target && e.target.appliesTo === 'CLASS');
  if (cls.length) {
    const chainOk = cls.every((e) => (e.target.styleBlockIds || []).every((g: string) => byId[g]));
    li(chainOk ? 'ok' : 'diff', chainOk ? 'Class triggers list the class chain in styleBlockIds. Matches the library.' : 'Class triggers reference classes that are not in the copy. Please send the sample.');
  } else li('info', 'No class-based trigger in this copy (element triggers only).');
  let guidsOk = true;
  for (const a of ix.actionLists || []) for (const g of a.actionItemGroups || []) for (const it of g.actionItems) for (const x of (it.config.target || {}).selectorGuids || []) if (!byId[x]) guidsOk = false;
  li(guidsOk ? 'ok' : 'diff', guidsOk ? 'Action targets use selector + selectorGuids from the copied classes. Matches the library.' : 'Action targets reference classes outside the copy.');
  return { lines, result };
}
