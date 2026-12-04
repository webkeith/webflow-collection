import type { WfPayload, WfStyle } from '@/engine/types';

/** Renders a Webflow clipboard payload (from this library or any other source) as a standalone preview document. */

const MAX: Record<string, number> = { medium: 991, small: 767, tiny: 479 };
const MIN: Record<string, number> = { xl: 1280, xxl: 1440, xxxl: 1920 };
const STATES: Record<string, string> = { hover: ':hover', pressed: ':active', focused: ':focus', 'focus-visible': ':focus-visible', visited: ':visited', placeholder: '::placeholder', 'first-child': ':first-child', 'last-child': ':last-child', 'nth-child(odd)': ':nth-child(odd)', 'nth-child(even)': ':nth-child(even)', current: '.w--current' };
const VOID = new Set(['img', 'br', 'hr', 'input', 'source', 'embed', 'track', 'wbr']);
const SAFE_TAG = /^[a-z][a-z0-9-]*$/;
const SAFE_ATTR = /^[a-zA-Z_:][\w:.-]*$/;
/** Webflow elements that need Webflow's own runtime to behave: they are drawn here, but do not open, slide or submit. */
const WIDGETS = /^(Navbar|Dropdown|Slider|Tabs|Lightbox|Form|BackgroundVideo|Video|Map|Dyn|Commerce|Search|Rive|Spline|Lottie)/;

/** Webflow's default element styles, so a pasted component looks the way it does in a new Webflow project. */
const BASE = `*,*::before,*::after{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;min-height:100%;background-color:#fff;font-family:Arial,sans-serif;font-size:14px;line-height:20px;color:#333}
img{max-width:100%;vertical-align:middle;display:inline-block;border:0}svg{max-width:100%}h1,h2,h3,h4,h5,h6{font-weight:700;margin-bottom:10px}h1{font-size:38px;line-height:44px;margin-top:20px}h2{font-size:32px;line-height:36px;margin-top:20px}h3{font-size:24px;line-height:30px;margin-top:20px}h4{font-size:18px;line-height:24px;margin-top:10px}h5{font-size:14px;line-height:20px;margin-top:10px}h6{font-size:12px;line-height:18px;margin-top:10px}
p{margin-top:0;margin-bottom:10px}blockquote{margin:0 0 10px;padding:10px 20px;border-left:5px solid #e2e2e2;font-size:18px;line-height:22px}figure{margin:0 0 10px}ul,ol{margin-top:0;margin-bottom:10px;padding-left:40px}a{background-color:transparent}button,input,select,textarea{font:inherit;color:inherit;margin:0}
.w-inline-block{max-width:100%;display:inline-block}.w-button{display:inline-block;padding:9px 15px;background-color:#3898ec;color:#fff;border:0;line-height:inherit;text-decoration:none;cursor:pointer;border-radius:0}.w-container{margin-left:auto;margin-right:auto;max-width:940px}
.w-layout-grid{display:grid;grid-auto-columns:1fr;grid-template-columns:1fr 1fr;grid-template-rows:auto auto;grid-row-gap:16px;grid-column-gap:16px}.w-list-unstyled{padding-left:0;list-style:none}.w-embed::before,.w-embed::after{content:" ";display:table}.w-embed::after{clear:both}
[data-wf-text]{outline:none;cursor:text}[data-wf-text]:hover{box-shadow:0 0 0 1px rgba(44,90,68,.45)}[data-wf-text]:focus{box-shadow:0 0 0 2px #2c5a44;border-radius:2px}`;

const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** A style string as plain CSS declarations: Webflow's raw-value wrapper removed, and nothing that could close the style element. */
const decls = (s: unknown) => String(s ?? '').replace(/@raw<\|([\s\S]*?)\|>/g, '$1').replace(/<\/?style/gi, '').replace(/[{}]/g, '');

export function payloadCss(d: WfPayload): string {
  const styles = d.payload.styles ?? [];
  const byId = new Map(styles.map((s) => [s._id, s]));
  const parent = new Map<string, string>();
  for (const s of styles) for (const c of s.children ?? []) parent.set(c, s._id);
  const selector = (id: string): string => {
    const chain: string[] = [];
    let cur: string | undefined = id, depth = 0;
    while (cur && byId.has(cur) && depth++ < 8) {
      const st: WfStyle = byId.get(cur)!;
      chain.unshift(CSS_ESCAPE(st.name));
      cur = st.comb === '&' ? parent.get(cur) : undefined;
    }
    return chain.map((n) => '.' + n).join('');
  };
  const base: string[] = [], up: string[] = [], down: Record<string, string[]> = { medium: [], small: [], tiny: [] };
  for (const s of styles) {
    if (s.type && s.type !== 'class') continue;
    const sel = selector(s._id);
    if (!sel) continue;
    if (s.styleLess) base.push(`${sel}{${decls(s.styleLess)}}`);
    for (const [key, v] of Object.entries(s.variants ?? {})) {
      if (!v?.styleLess) continue;
      const [bp, ...rest] = key.split('_');
      const state = rest.join('_');
      const rule = `${sel}${state ? STATES[state] ?? '' : ''}{${decls(v.styleLess)}}`;
      if (state && !STATES[state]) continue;
      if (bp === 'main') base.push(rule);
      else if (MAX[bp]) down[bp].push(`@media (max-width:${MAX[bp]}px){${rule}}`);
      else if (MIN[bp]) up.push(`@media (min-width:${MIN[bp]}px){${rule}}`);
    }
  }
  return [...base, ...up, ...down.medium, ...down.small, ...down.tiny].join('\n');
}

const CSS_ESCAPE = (name: string) => String(name).trim().replace(/\s+/g, '-').replace(/[^\w-]/g, (c) => '\\' + c);

export interface Rendered { html: string; texts: number; widgets: string[] }

/** The payload's elements as HTML. With `editable`, every text node is wrapped so it can be edited in place and written back by id. */
export function payloadHtml(d: WfPayload, editable = false): Rendered {
  const nodes = new Map(d.payload.nodes.map((n) => [n._id, n]));
  const names = new Map((d.payload.styles ?? []).map((s) => [s._id, s.name]));
  const kids = new Set(d.payload.nodes.flatMap((n) => n.children ?? []));
  const widgets = new Set<string>();
  let texts = 0;
  const attrs = (n: (typeof d.payload.nodes)[number], tag: string) => {
    const data = n.data ?? {}, a: Record<string, string> = {};
    const cls = (n.classes ?? []).map((c) => names.get(c)).filter(Boolean) as string[];
    if (n.type === 'Link' && data.button) cls.unshift('w-button');
    if (n.type === 'Link' && data.block === 'inline') cls.unshift('w-inline-block');
    if (n.type === 'Grid' || n.type === 'Layout') cls.unshift('w-layout-grid');
    if (n.type === 'HtmlEmbed') cls.unshift('w-embed');
    if (cls.length) a.class = cls.join(' ');
    for (const [k, v] of Object.entries(data.attr ?? {})) if (v !== '' && v != null && typeof v !== 'object') a[k] = String(v);
    for (const x of data.xattr ?? []) if (x?.name) a[x.name] = String(x.value ?? '');
    if (tag === 'a') a.href = String(data.link?.url ?? data.link?.href ?? a.href ?? '#');
    if (tag === 'img') { for (const k of ['width', 'height']) if (a[k] === 'auto') delete a[k]; if (!a.alt) a.alt = ''; }
    return Object.entries(a).filter(([k]) => SAFE_ATTR.test(k) && !/^on/i.test(k) && k !== 'srcdoc').map(([k, v]) => ` ${k}="${esc(/^(href|src)$/.test(k) && /^\s*javascript:/i.test(v) ? '#' : v)}"`).join('');
  };
  const render = (id: string, depth: number): string => {
    const n = nodes.get(id);
    if (!n || depth > 60) return '';
    if (n.text) { texts++; return editable ? `<span data-wf-text="${esc(n._id)}" contenteditable="plaintext-only" spellcheck="false">${esc(n.v)}</span>` : esc(n.v); }
    if (n.type && WIDGETS.test(n.type)) widgets.add(n.type.replace(/([a-z])([A-Z])/g, '$1 $2').split(' ')[0]);
    const raw = String(n.tag ?? n.data?.tag ?? 'div').toLowerCase();
    const tag = SAFE_TAG.test(raw) && !['script', 'style', 'iframe', 'object', 'link', 'meta', 'base'].includes(raw) ? raw : 'div';
    if (n.type === 'HtmlEmbed') return `<div${attrs(n, 'div')}>${String(n.data?.embed?.meta?.html ?? '')}</div>`;
    if (VOID.has(tag)) return `<${tag}${attrs(n, tag)}>`;
    return `<${tag}${attrs(n, tag)}>${(n.children ?? []).map((c) => render(c, depth + 1)).join('')}</${tag}>`;
  };
  const html = d.payload.nodes.filter((n) => !kids.has(n._id)).map((n) => render(n._id, 0)).join('');
  return { html, texts, widgets: [...widgets] };
}

/** A full preview document. It is shown in a sandboxed frame, so scripts inside pasted embeds never run. */
export function payloadDoc(d: WfPayload, editable = false, resolve: (text: string) => string = (t) => t): string {
  const { html } = payloadHtml(d, editable);
  return resolve(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base target="_blank"><style>${BASE}\n${payloadCss(d)}</style></head><body>${html}</body></html>`);
}

/** A readable name for a pasted component: its outermost class, or its element type. */
export function payloadName(d: WfPayload): string {
  const kids = new Set(d.payload.nodes.flatMap((n) => n.children ?? []));
  const root = d.payload.nodes.find((n) => !kids.has(n._id) && !n.text);
  const cls = root?.classes?.map((c) => d.payload.styles?.find((s) => s._id === c)?.name).find(Boolean);
  return cls ? String(cls) : root?.type ? `${root.type} element` : 'Pasted component';
}

export type ClipRead = { ok: true; text: string } | { ok: false; message: string };

/** Finds a Webflow component in what a paste event exposes: the application/json type first, then JSON carried as plain text. */
export function readWebflowClip(dt: DataTransfer | null): ClipRead {
  if (!dt) return { ok: false, message: 'This browser did not share the clipboard with the page. Try Chrome or Edge.' };
  const types = Array.from(dt.types ?? []);
  let sawJson = false;
  for (const type of ['application/json', 'text/plain']) {
    const text = dt.getData(type);
    if (!text) continue;
    const t = text.trim();
    if (!t.startsWith('{')) continue;
    try {
      const d = JSON.parse(t);
      if (d && d.type === '@webflow/XscpData' && Array.isArray(d.payload?.nodes)) {
        return d.payload.nodes.length ? { ok: true, text: t } : { ok: false, message: 'The copied Webflow component is empty.' };
      }
      sawJson = true;
    } catch { sawJson = sawJson || type === 'application/json'; }
  }
  if (sawJson) return { ok: false, message: 'The clipboard holds JSON, but it is not a Webflow component. Copy the component with its Copy button, then paste again.' };
  if (types.includes('Files')) return { ok: false, message: 'The clipboard holds a file or an image, not a Webflow component.' };
  if (types.includes('text/html') || types.includes('text/plain')) return { ok: false, message: 'The clipboard holds text, not a Webflow component. Copy the component with its Copy button and paste again. If you just did, this browser did not pass the component data: use Chrome or Edge.' };
  return { ok: false, message: 'Nothing to paste: the clipboard is empty, or this browser did not pass the component data. Use Chrome or Edge.' };
}
