'use client';
import { toast } from 'sonner';
import { blockById, library, templateBySlug } from './library';
import { adaptForWebflow, detectMode, instantiate, mergeItems, modeLabel, plural, usedIds, uuid } from './payload';
import { fullModeOf, getState, loadBlock, modeOf, peekBlock, setState, type Clip } from './store';
import { payloadHtml, payloadName, readWebflowClip } from './render';
import type { BlockData, Mode, PageItem } from './types';

let inCopy = false;
export const isCopying = () => inCopy;

/** Writes to the system clipboard through a copy event, the only way to set the application/json type Webflow reads. */
export function writeClipboard(mime: string, text: string): boolean {
  let done = false;
  const h = (e: ClipboardEvent) => { e.clipboardData?.setData(mime, text); e.preventDefault(); done = true; };
  document.addEventListener('copy', h);
  inCopy = true;
  try { document.execCommand('copy'); } finally { inCopy = false; document.removeEventListener('copy', h); }
  return done;
}

const availability = new Map(library.images.map((i) => [i.key, i.path]));
export function imageUrl(key: string): string {
  const { urls } = getState();
  if (urls[key]) return urls[key];
  if (urls.placeholder) return urls.placeholder;
  return new URL(availability.get(key) ?? availability.get('placeholder')!, location.href).href;
}
export const withImages = (text: string) => text.replace(/__LIBIMG:([A-Za-z0-9_-]+)__/g, (_, k) => imageUrl(k)).replace(/lib-image:([A-Za-z0-9_-]+)/g, (_, k) => imageUrl(k));
export const forWebflow = (text: string) => adaptForWebflow(withImages(text), getState().calib);

export const sourceText = (data: BlockData, mode: Mode) => JSON.stringify(mode === 'static' && data.jsonStatic ? data.jsonStatic : data.json);

export function setClip(text: string, src: string | null, name: string, tpl: string, mode: Mode) {
  const clip: Clip = { text, src, name: name || 'Pasted block', tpl: tpl || '', mode, sent: forWebflow(text) };
  setState({ clip });
  return clip;
}

const BLOCKED = 'Copy blocked. Open this page directly in Chrome or Edge.';

/** Copies after loading data. Browsers only allow a clipboard write during a click, so a slow first load asks for a second click. */
async function withData<T>(load: () => Promise<T>, ready: T | undefined, run: (data: T) => boolean): Promise<void> {
  if (ready !== undefined) { if (!run(ready)) toast.error(BLOCKED); return; }
  const data = await load();
  if (!run(data)) toast.message('Ready. Press copy once more.');
}

export function copyBlock(id: string) {
  const info = blockById.get(id)!;
  const mode = info.global ? 'interactive' : modeOf(getState(), id);
  return withData(() => loadBlock(id), peekBlock(id), (data) => {
    const raw = sourceText(data, mode);
    if (!writeClipboard('application/json', forWebflow(raw))) return false;
    setState({ selected: id });
    setClip(raw, id, info.name, info.tplName, mode);
    if (raw.includes('__LIBIMG:') && !Object.keys(getState().urls).length) toast.success('Copied. Image URLs aren’t set yet, so images point at this site’s files.');
    else toast.success(info.global ? 'Copied. Paste in the Webflow Designer.' : `Copied the ${modeLabel(mode)}. Paste in the Webflow Designer or in the Page builder.`);
    return true;
  });
}

/** The request an agent with the Webflow MCP sends to data_interactions_tool to create these interactions on a site. */
function ix3Request(defs: NonNullable<BlockData['ix3']>['definitions'], what: string): string {
  const call = { tool: 'data_interactions_tool', siteId: 'YOUR_SITE_ID', pageId: 'YOUR_PAGE_ID', actions: defs.map((d) => ({ label: d.name, create_interaction: d })) };
  return `Create these Webflow interactions (IX3) for ${what} with the Webflow MCP data_interactions_tool. Replace siteId and pageId with the site and page the block was pasted into. `
    + `Targets are class names, so the block must already be pasted on that site, without classic interactions. Afterwards open Preview and confirm each one plays.\n\n${JSON.stringify(call, null, 2)}\n`;
}
const withoutClassic = (data: BlockData) => JSON.stringify({ ...data.json, payload: { ...data.json.payload, ix2: { interactions: [], events: [], actionLists: [] } } });

/** Copies the interactive block with its classic interactions removed, for use with the IX3 definitions. */
export function copyBlockForIx3(id: string) {
  const info = blockById.get(id)!;
  return withData(() => loadBlock(id), peekBlock(id), (data) => {
    const raw = withoutClassic(data);
    if (!writeClipboard('application/json', forWebflow(raw))) return false;
    setClip(raw, id, info.name, info.tplName, 'interactive');
    toast.success('Copied without classic interactions. Paste in the Webflow Designer, then apply the interaction definitions.');
    return true;
  });
}
export function copyIx3(id: string) {
  const info = blockById.get(id)!;
  return withData(() => loadBlock(id), peekBlock(id), (data) => {
    const defs = data.ix3?.definitions ?? [];
    if (!defs.length) { toast.message('This block has no interactions to create.'); return true; }
    if (!writeClipboard('text/plain', ix3Request(defs, `${info.tplName} / ${info.name}`))) return false;
    toast.success(`Copied ${plural(defs.length, 'interaction definition')} for the Webflow MCP. Paste it to your AI agent.`);
    return true;
  });
}
/** The same two copies for a whole template page. */
export function copyFullIx3(slug: string) {
  const tpl = templateBySlug.get(slug)!;
  return withData(() => preloadFull(slug), fullReady(slug) ? tpl.pageIds.map((id) => peekBlock(id)!) : undefined, (all) => {
    const defs = all.flatMap((d) => d.ix3?.definitions ?? []);
    if (!defs.length) { toast.message('This template has no interactions to create.'); return true; }
    if (!writeClipboard('text/plain', ix3Request(defs, `the ${tpl.name} page`))) return false;
    toast.success(`Copied ${plural(defs.length, 'interaction definition')} for the Webflow MCP.`);
    return true;
  });
}

export function copyHtml(id: string) {
  const mode = modeOf(getState(), id);
  return withData(() => loadBlock(id), peekBlock(id), (data) => {
    const html = (mode === 'static' ? data.htmlStatic : data.html) ?? '';
    if (!writeClipboard('text/plain', withImages(html))) return false;
    toast.success('HTML copied.');
    return true;
  });
}

function download(name: string, text: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export async function downloadJson(id: string) {
  const mode = blockById.get(id)!.global ? 'interactive' : modeOf(getState(), id);
  download(`${id}${mode === 'static' ? '-static' : ''}.json`, sourceText(await loadBlock(id), mode));
}

export function setMode(id: string, mode: Mode) {
  const modes = { ...getState().modes };
  if (mode === 'static') modes[id] = 'static'; else delete modes[id];
  setState({ modes });
}
export function setFullMode(slug: string, mode: Mode) {
  const fullModes = { ...getState().fullModes };
  if (mode === 'static') fullModes[slug] = 'static'; else delete fullModes[slug];
  setState({ fullModes });
}

function savePage(page: PageItem[], extra: Partial<ReturnType<typeof getState>> = {}) {
  if (!setState({ page, pageNotes: [], ...extra })) toast.error('The page is too large to save in this browser. Use Download page to keep it.');
}

/** Inserts a block instance after the selected one, or at the end. */
export function pasteInto(text: string, src: string | null, name: string, tpl: string, mode?: Mode, atEnd = false): boolean {
  const s = getState();
  let made;
  try { made = instantiate(text, usedIds(s.page)); } catch { toast.error('Nothing to paste: the clipboard does not hold a block or a Webflow component.'); return false; }
  const item: PageItem = { uid: uuid(), src: src && blockById.has(src) ? src : null, name: name || 'Pasted block', tpl: tpl || '', mode: mode ?? detectMode(text), data: made.data, report: made.report };
  const at = atEnd ? -1 : s.page.findIndex((it) => it.uid === s.pageSel);
  const page = [...s.page];
  page.splice(at === -1 ? page.length : at + 1, 0, item);
  savePage(page, { pageSel: item.uid });
  const pos = page.indexOf(item) + 1;
  toast.success(`Pasted at position ${pos}` + (made.report.skipped.length ? `. ${plural(made.report.skipped.length, 'interaction part')} skipped.` : '.'));
  return true;
}
/**
 * Pastes a Webflow component that was copied outside this library (another component library, or the Webflow Designer).
 * Returns false with a message when the clipboard holds nothing usable.
 */
export function pasteExternal(dt: DataTransfer | null, atEnd = false): boolean {
  const read = readWebflowClip(dt);
  if (!read.ok) { toast.error(read.message); return false; }
  let name = 'Pasted component', widgets: string[] = [];
  try { const d = JSON.parse(read.text); name = payloadName(d); widgets = payloadHtml(d).widgets; } catch {}
  if (!pasteInto(read.text, null, name, 'Pasted', 'interactive', atEnd)) return false;
  if (widgets.length) toast.message(`This component uses Webflow ${widgets.join(', ').toLowerCase()} elements. They are drawn here without their behaviour, and paste into Webflow unchanged.`);
  return true;
}

/** Saves an in-place text edit made in a pasted component's preview. */
export function editPageText(uid: string, nodeId: string, value: string) {
  const page = getState().page.map((it) => {
    if (it.uid !== uid) return it;
    const nodes = it.data.payload.nodes.map((n) => (n._id === nodeId && n.text ? { ...n, v: value } : n));
    return { ...it, data: { ...it.data, payload: { ...it.data.payload, nodes } } };
  });
  if (!setState({ page, pageNotes: [] })) toast.error('The page is too large to save in this browser. Use Download page to keep it.');
}

export function pasteClip() {
  const { clip } = getState();
  if (!clip) { toast.message('Nothing copied yet. Open a block and copy it first.'); return; }
  pasteInto(clip.text, clip.src, clip.name, clip.tpl, clip.mode);
}

export async function addToPage(id: string) {
  const info = blockById.get(id)!;
  const mode = modeOf(getState(), id);
  const raw = sourceText(await loadBlock(id), mode);
  setState({ selected: id });
  setClip(raw, id, info.name, info.tplName, mode);
  if (pasteInto(raw, id, info.name, info.tplName, mode, true)) toast.success(`Added the ${modeLabel(mode)} to the end of the page.`);
}

async function fullItems(slug: string): Promise<PageItem[]> {
  const tpl = templateBySlug.get(slug)!;
  const mode = fullModeOf(getState(), slug);
  const data = await Promise.all(tpl.pageIds.map(loadBlock));
  const used = usedIds(getState().page);
  return tpl.pageIds.map((id, i) => {
    const made = instantiate(sourceText(data[i], mode), used);
    for (const e of made.data.payload.ix2.events) used[e.id] = true;
    for (const a of made.data.payload.ix2.actionLists) used[a.id] = true;
    return { uid: uuid(), src: id, name: blockById.get(id)!.name, tpl: tpl.name, mode, data: made.data, report: made.report };
  });
}
export const fullReady = (slug: string) => templateBySlug.get(slug)!.pageIds.every((id) => peekBlock(id));
export const preloadFull = (slug: string) => Promise.all(templateBySlug.get(slug)!.pageIds.map(loadBlock));

export async function copyFullPage(slug: string) {
  const ready = fullReady(slug);
  const items = await fullItems(slug);
  const merged = mergeItems(items), p = merged.data.payload;
  if (!writeClipboard('application/json', forWebflow(JSON.stringify(merged.data)))) { if (ready) toast.error(BLOCKED); else toast.message('Ready. Press copy once more.'); return; }
  toast.success(`Copied the ${modeLabel(fullModeOf(getState(), slug))} of the full page: ${plural(items.length, 'section')}, ${plural(p.nodes.length, 'element')}, ${plural(p.ix2.events.length, 'interaction trigger')}. Paste Global styles first.`);
}
export async function openFullInPage(slug: string) {
  const added = await fullItems(slug);
  const before = getState().page;
  savePage([...before, ...added], { pageSel: null });
  toast.success(`Added ${plural(added.length, 'section')} to the Page builder` + (before.length ? ', after the blocks already there.' : '.'));
}

const itemText = (it: PageItem) => JSON.stringify(it.data);
export function pageAction(uid: string, kind: 'up' | 'down' | 'dup' | 'copy' | 'remove' | Mode) {
  const s = getState();
  const i = s.page.findIndex((it) => it.uid === uid), it = s.page[i];
  if (!it) return;
  if (kind === 'copy') {
    const ok = writeClipboard('application/json', forWebflow(itemText(it)));
    setClip(itemText(it), it.src, it.name, it.tpl, it.mode);
    setState({ pageSel: uid });
    if (ok) toast.success('Copied. Paste here or in the Webflow Designer.'); else toast.message('Copied inside the app only: the browser blocked the system clipboard.');
    return;
  }
  if (kind === 'dup') { setState({ pageSel: uid }); pasteInto(itemText(it), it.src, it.name, it.tpl, it.mode); return; }
  const page = [...s.page];
  if (kind === 'remove') {
    page.splice(i, 1);
    savePage(page, { pageSel: (page[i] || page[i - 1] || { uid: null }).uid });
    toast.success('Removed.');
    return;
  }
  if (kind === 'up' || kind === 'down') {
    const j = kind === 'up' ? i - 1 : i + 1;
    if (j < 0 || j >= page.length) return;
    page.splice(j, 0, page.splice(i, 1)[0]);
    savePage(page, { pageSel: uid });
    toast.success(`Moved to position ${j + 1}.`);
    return;
  }
  if (kind === it.mode || !it.src) return;
  const data = peekBlock(it.src);
  const apply = (d: BlockData) => {
    const made = instantiate(sourceText(d, kind), usedIds(getState().page.filter((x) => x.uid !== uid)));
    savePage(getState().page.map((x) => (x.uid === uid ? { ...x, mode: kind, data: made.data, report: made.report } : x)), { pageSel: uid });
    toast.success(`Switched to the ${modeLabel(kind)}. Content and classes are unchanged.`);
  };
  if (data) apply(data); else void loadBlock(it.src).then(apply);
}

export function copyPage() {
  const { page } = getState();
  if (!page.length) { toast.message('The page is empty.'); return; }
  const m = mergeItems(page), p = m.data.payload;
  const ok = writeClipboard('application/json', forWebflow(JSON.stringify(m.data)));
  const notes: ReturnType<typeof getState>['pageNotes'] = [{ kind: ok ? 'ok' : 'diff', text: ok ? `Copied ${plural(page.length, 'block')} as one paste: ${plural(p.nodes.length, 'element')}, ${plural(p.styles.length, 'class')}, ${plural(p.ix2.events.length, 'interaction trigger')}.` : 'The browser blocked the copy. Open this page directly in Chrome or Edge.' }];
  if (m.dupes) notes.push({ kind: 'info', text: `${plural(m.dupes, 'repeated class interaction')} merged, so a class does not animate twice.` });
  if (m.clashes.length) notes.push({ kind: 'diff', text: `Classes with the same name but different styles (first one kept): ${m.clashes.slice(0, 12).join(', ')}${m.clashes.length > 12 ? ` and ${m.clashes.length - 12} more` : ''}. This happens when blocks from different templates share a page.` });
  setState({ pageNotes: notes });
  if (ok) toast.success('Page copied. Paste in the Webflow Designer.'); else toast.error('Copy blocked.');
}
export function downloadPage() {
  const { page } = getState();
  if (!page.length) { toast.message('The page is empty.'); return; }
  download('block-library-page.json', JSON.stringify({ type: 'blocklib/page', version: 1, items: page }));
}
export function clearPage() {
  if (!getState().page.length) return;
  savePage([], { pageSel: null });
  toast.success('Page cleared.');
}
export function importPage(text: string) {
  let n = 0, bad = 0;
  const page = [...getState().page];
  try {
    const d = JSON.parse(text);
    const items: any[] = d.type === 'blocklib/page' && Array.isArray(d.items) ? d.items : [d];
    for (const it of items) {
      try {
        const made = instantiate(JSON.stringify(it.data || it), usedIds(page));
        page.push({ uid: uuid(), src: it.src && blockById.has(it.src) ? it.src : null, name: it.name || 'Imported block', tpl: it.tpl || '', mode: it.mode === 'static' ? 'static' : it.data ? 'interactive' : detectMode(JSON.stringify(it)), data: made.data, report: made.report });
        n++;
      } catch { bad++; }
    }
  } catch { bad = 1; }
  if (n) savePage(page);
  if (n) toast.success(`Imported ${plural(n, 'block')}` + (bad ? `, ${bad} not readable.` : '.')); else toast.error('That file does not contain blocks.');
}
