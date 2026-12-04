import { ix3For, lintIx3, type Ix3Result } from './ix3';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';
import type { AnyNode, Element } from 'domhandler';
import postcss, { type AtRule, type Rule } from 'postcss';
import { assignImages } from './images';
import type { BlockMeta, IxSpec, IxStep, Registry, TemplateMeta, WfNode, WfPayload, WfStyle } from './types';

const BREAKPOINTS: Record<string, string> = { '991': 'medium', '767': 'small', '479': 'tiny' };
const EMBED_ONLY_PROPS = new Set(['isolation', 'text-underline-offset', 'text-decoration-thickness', '-webkit-text-size-adjust',
  'scroll-behavior', 'animation', 'animation-delay', 'animation-play-state', 'font-variation-settings',
  '-webkit-font-smoothing', 'resize', 'color-scheme']);
const UNITLESS = new Set(['z-index', 'opacity', 'flex-grow', 'flex-shrink', 'order', 'font-weight', 'line-height', 'flex']);
const SIMPLE = /^\.([\w-]+)(?:\.([\w-]+))?(:hover)?$/;
const IX_TIME = 1764115200000;
const MULTI_VALUED = new Set(['rel', 'rev', 'headers', 'accesskey', 'dropzone', 'accept-charset']);

type Decl = [string, string];
type EmbedDecl = [string, string, boolean];
type Variants = Map<string, Decl[]>;

export const uid = () => randomUUID();
const isEl = (n: AnyNode | null | undefined): n is Element => !!n && (n.type === 'tag' || n.type === 'script' || n.type === 'style');
const isText = (n: AnyNode): boolean => n.type === 'text';
const textOf = (n: AnyNode): string => (n as unknown as { data: string }).data;
const classesOf = (el: Element): string[] => (el.attribs.class ?? '').split(/\s+/).filter(Boolean);
const hasAttr = (el: Element, name: string) => Object.prototype.hasOwnProperty.call(el.attribs, name);
const collapse = (s: string) => s.replace(/\s+/g, ' ');
const pyStrip = (s: string) => s.replace(/^\s+|\s+$/g, '');

export function descendants(el: Element): Element[] {
  const out: Element[] = [];
  const walk = (n: Element) => { for (const c of n.children) if (isEl(c)) { out.push(c); walk(c); } };
  walk(el);
  return out;
}

function textNodes(el: Element): AnyNode[] {
  const out: AnyNode[] = [];
  const walk = (n: Element) => { for (const c of n.children) { if (isText(c)) out.push(c); else if (isEl(c)) walk(c); } };
  walk(el);
  return out;
}

function hasAncestor(n: AnyNode, test: (e: Element) => boolean): boolean {
  for (let p = n.parent; p; p = p.parent) if (isEl(p as AnyNode) && test(p as Element)) return true;
  return false;
}

const getText = (el: Element) => textNodes(el).map((t) => pyStrip(textOf(t))).filter(Boolean).join('');

export function splitTop(value: string): string[] {
  const parts: string[] = [];
  let depth = 0, cur = '';
  for (const ch of value) {
    if (ch === '(') depth++; else if (ch === ')') depth--;
    if (ch === ' ' && depth === 0) { if (cur) parts.push(cur); cur = ''; } else cur += ch;
  }
  if (cur) parts.push(cur);
  return parts;
}

export function splitCommas(value: string): string[] {
  const parts: string[] = [];
  let depth = 0, cur = '';
  for (const ch of value) {
    if (ch === '(') depth++; else if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { parts.push(pyStrip(cur)); cur = ''; } else cur += ch;
  }
  parts.push(pyStrip(cur));
  return parts;
}

function four(vals: string[]): string[] {
  if (vals.length === 1) return [vals[0], vals[0], vals[0], vals[0]];
  if (vals.length === 2) return [vals[0], vals[1], vals[0], vals[1]];
  if (vals.length === 3) return [vals[0], vals[1], vals[2], vals[1]];
  return vals.slice(0, 4);
}

function toMs(t: string): string {
  if (t.endsWith('ms')) return t;
  if (t.endsWith('s')) return String(Math.round(parseFloat(t.slice(0, -1)) * 1000)) + 'ms';
  return t;
}

function expand(prop: string, val: string): Decl[] {
  const p = prop.toLowerCase();
  if (p === 'margin' || p === 'padding') {
    const [t, r, b, l] = four(splitTop(val));
    return [[`${p}-top`, t], [`${p}-right`, r], [`${p}-bottom`, b], [`${p}-left`, l]];
  }
  if (p === 'inset') {
    const [t, r, b, l] = four(splitTop(val));
    return [['top', t], ['right', r], ['bottom', b], ['left', l]];
  }
  if (p === 'gap') {
    const vals = splitTop(val);
    return [['grid-row-gap', vals[0]], ['grid-column-gap', vals.length > 1 ? vals[1] : vals[0]]];
  }
  if (p === 'border-radius') {
    const [a, b, c, d] = four(splitTop(val));
    return [['border-top-left-radius', a], ['border-top-right-radius', b], ['border-bottom-right-radius', c], ['border-bottom-left-radius', d]];
  }
  if (p === 'border-width') {
    const [t, r, b, l] = four(splitTop(val));
    return [['border-top-width', t], ['border-right-width', r], ['border-bottom-width', b], ['border-left-width', l]];
  }
  if (['border', 'border-top', 'border-bottom', 'border-left', 'border-right'].includes(p)) {
    const sides = p === 'border' ? ['top', 'right', 'bottom', 'left'] : [p.split('-')[1]];
    if (['0', 'none'].includes(pyStrip(val))) {
      return [...sides.map((s) => [`border-${s}-style`, 'none'] as Decl), ...sides.map((s) => [`border-${s}-width`, '0px'] as Decl)];
    }
    let width = '1px', style = 'solid', color = 'currentColor';
    for (const part of splitTop(val)) {
      if (/^[\d.]+(px|rem|em)?$/.test(part)) width = part;
      else if (['solid', 'dashed', 'dotted', 'none', 'double'].includes(part)) style = part;
      else color = part;
    }
    const out: Decl[] = [];
    for (const s of sides) out.push([`border-${s}-width`, width], [`border-${s}-style`, style], [`border-${s}-color`, color]);
    return out;
  }
  if (p === 'border-color') return ['top', 'right', 'bottom', 'left'].map((s) => [`border-${s}-color`, val] as Decl);
  if (p === 'flex') {
    const v = pyStrip(val);
    if (v === 'none') return [['flex-grow', '0'], ['flex-shrink', '0'], ['flex-basis', 'auto']];
    if (/^\d+$/.test(v)) return [['flex-grow', v], ['flex-shrink', '1'], ['flex-basis', '0%']];
  }
  if (p === 'background') return [['background-color', pyStrip(val) === 'none' ? 'transparent' : val]];
  if (p === 'transition') {
    const items = splitCommas(val).map((item) => {
      const bits = splitTop(item);
      return `${bits[0]} ${bits.length > 1 ? toMs(bits[1]) : '200ms'} ${bits.length > 2 ? bits[2] : 'ease'} ${bits.length > 3 ? toMs(bits[3]) : '0ms'}`;
    });
    return [['transition', items.join(', ')]];
  }
  return [[p, val]];
}

const norm = (p: string, v: string) => (UNITLESS.has(p) ? v : splitTop(v).map((t) => (t === '0' ? '0px' : t)).join(' '));

function styleLess(decls: Decl[]): string {
  const seen = new Map<string, string>();
  for (const [p, v] of decls) seen.set(p, norm(p, v));
  return [...seen].map(([p, v]) => `${p}: ${v};`).join(' ');
}

/** json.dumps-compatible output (", " and ": " separators, ASCII only) so generated scripts match the reference build. */
export function pyJson(v: unknown): string {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'string') return JSON.stringify(v).replace(/[\u007f-￿]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (Array.isArray(v)) return '[' + v.map(pyJson).join(', ') + ']';
  return '{' + Object.entries(v as Record<string, unknown>).map(([k, x]) => `${pyJson(k)}: ${pyJson(x)}`).join(', ') + '}';
}

const key = (base: string, combo: string | null) => `${base}\u0000${combo ?? ''}`;

interface FlatRule { sel: string; decls: Map<string, string> }

export class Template {
  meta: TemplateMeta;
  navScript = '';
  cssText: string;
  $: cheerio.CheerioAPI;
  rootVars = new Map<string, string>();
  styleRules = new Map<string, Variants>();
  declOrder = new Map<string, number>();
  embed: { main: string[]; medium: string[]; small: string[]; tiny: string[]; other: [string | null, string][]; raw: string[] } =
    { main: [], medium: [], small: [], tiny: [], other: [], raw: [] };
  symbols = new Map<string, string>();
  embedOnlyClasses: Set<string>;
  ixSpecs = new Map<string, IxSpec[]>();
  flatRules: FlatRule[] | null = null;
  private order = 0;

  constructor(opts: { folder?: string; css?: string; html?: string; meta?: TemplateMeta; registry?: Registry }) {
    let css = opts.css ?? '';
    let html = opts.html ?? '';
    if (opts.folder) {
      this.meta = JSON.parse(readFileSync(path.join(opts.folder, 'meta.json'), 'utf8'));
      css = readFileSync(path.join(opts.folder, 'style.css'), 'utf8');
      html = readFileSync(path.join(opts.folder, 'index.html'), 'utf8');
      const nav = path.join(opts.folder, 'nav.js');
      if (existsSync(nav)) this.navScript = '<script>\n' + readFileSync(nav, 'utf8') + '</script>';
    } else {
      this.meta = opts.meta ?? { slug: 'test', name: 'Test', fonts: '', blocks: [] };
    }
    this.cssText = css;
    this.$ = cheerio.load(html);
    if (opts.folder) assignImages(this.$, this.meta, opts.registry ?? {});
    for (const m of css.matchAll(/:root\s*\{([^}]*)\}/g)) {
      for (const d of m[1].split(';')) {
        if (d.includes(':') && pyStrip(d).startsWith('--')) {
          const i = d.indexOf(':');
          this.rootVars.set(pyStrip(d.slice(0, i)), pyStrip(d.slice(i + 1)));
        }
      }
    }
    this.$('symbol').each((_, s) => {
      const attrs = Object.entries(s.attribs).filter(([k]) => k !== 'id').map(([k, v]) => `${k}="${v}"`).join(' ');
      this.symbols.set(s.attribs.id, `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" ${attrs} aria-hidden="true">` + (this.$(s).html() ?? '') + '</svg>');
    });
    this.embedOnlyClasses = this.findEmbedOnlyClasses();
    this.parse();
    this.routeUnusedCombos();
    for (const b of this.meta.blocks ?? []) this.ixSpecs.set(b.key, this.blockIx(b));
    this.applyIxOverrides();
    this.pruneForIx();
  }

  resolve(v: string): string {
    for (let i = 0; i < 8; i++) {
      const nv = v.replace(/var\((--[\w-]+)(?:\s*,\s*([^)]+))?\)/g, (_, name: string, fallback?: string) => this.rootVars.get(name) ?? fallback ?? '');
      if (nv === v) break;
      v = nv;
    }
    return v;
  }

  private findEmbedOnlyClasses(): Set<string> {
    const inside = new Set<string>(), outside = new Set<string>();
    this.$('[class]').each((_, el) => {
      const target = hasAncestor(el, (p) => hasAttr(p, 'data-wf-embed')) ? inside : outside;
      for (const c of classesOf(el)) target.add(c);
    });
    return new Set([...inside].filter((c) => !outside.has(c)));
  }

  addEmbed(bucket: string, selector: string, decls: EmbedDecl[], media: string | null = null) {
    const body = decls.map(([p, v, imp]) => `${p}: ${v}${imp ? ' !important' : ''}`).join('; ');
    const rule = `${selector} { ${body}; }`;
    if (bucket === 'other') this.embed.other.push([media, rule]);
    else (this.embed[bucket as 'main'] as string[]).push(rule);
  }

  private parseDecls(rule: Rule): EmbedDecl[] {
    const out: EmbedDecl[] = [];
    rule.each((d) => { if (d.type === 'decl') out.push([d.prop.toLowerCase(), this.resolve(pyStrip(d.value)), !!d.important]); });
    return out;
  }

  private handleRule(rule: Rule, bucket: string, mediaText: string | null = null) {
    const selectors = splitCommas(rule.selector).map(pyStrip);
    const decls = this.parseDecls(rule);
    for (const sel of selectors) {
      const m = SIMPLE.exec(sel);
      if (bucket === 'other' || !m || this.embedOnlyClasses.has(m[1])) {
        this.addEmbed(bucket, sel, decls, mediaText);
        continue;
      }
      const base = m[1], combo = m[2] ?? null, hover = m[3];
      const variant = bucket + (hover ? '_hover' : '');
      const keep: Decl[] = [], rest: EmbedDecl[] = [];
      for (const [p, v, imp] of decls) {
        if (imp || EMBED_ONLY_PROPS.has(p) || pyStrip(v) === 'clip' || p.startsWith('--')) rest.push([p, v, imp]);
        else keep.push([p, v]);
      }
      if (rest.length) this.addEmbed(bucket, sel, rest);
      const k = key(base, combo);
      if (!this.styleRules.has(k)) this.styleRules.set(k, new Map());
      const variants = this.styleRules.get(k)!;
      if (!variants.has(variant)) variants.set(variant, []);
      const lst = variants.get(variant)!;
      this.order++;
      for (const [p, v] of keep) {
        for (const [ep, ev] of expand(p, v)) {
          lst.push([ep, ev]);
          if (combo === null) this.declOrder.set(`${base}\u0000${variant}\u0000${ep}`, this.order);
        }
      }
    }
  }

  private parse() {
    const root = postcss.parse(this.cssText);
    for (const node of root.nodes) {
      if (node.type === 'rule') {
        if (pyStrip(node.selector) === ':root') continue;
        this.handleRule(node, 'main');
      } else if (node.type === 'atrule' && node.name.toLowerCase() === 'media') {
        const mt = pyStrip(node.params);
        const bp = /max-width:\s*(\d+)px/.exec(mt);
        const bucket = bp && mt.includes('screen') ? BREAKPOINTS[bp[1]] ?? null : null;
        for (const inner of (node as AtRule).nodes ?? []) if (inner.type === 'rule') this.handleRule(inner, bucket ?? 'other', mt);
      } else if (node.type === 'atrule' && node.name.toLowerCase() === 'keyframes') {
        this.embed.raw.push(this.resolve(node.toString()));
      }
    }
  }

  private routeUnusedCombos() {
    const used = new Set<string>();
    this.$('[class]').each((_, el) => {
      const cl = classesOf(el);
      cl.forEach((c, i) => { for (const earlier of cl.slice(0, i)) used.add(key(earlier, c)); });
    });
    for (const k of [...this.styleRules.keys()]) {
      const [base, combo] = k.split('\u0000');
      if (combo && !used.has(k)) {
        const variants = this.styleRules.get(k)!;
        this.styleRules.delete(k);
        for (const [variant, decls] of variants) {
          const sel = `.${base}.${combo}` + (variant.endsWith('_hover') ? ':hover' : '');
          this.addEmbed(variant.replace('_hover', ''), sel, decls.map(([p, v]) => [p, v, false]));
        }
      }
    }
  }

  /** A block's interactions: the "ix" list in meta.json plus one looping interaction per marquee, timed from the template's CSS animation. */
  blockIx(b: BlockMeta): IxSpec[] {
    const out = [...(b.ix ?? [])];
    for (const bh of b.behaviors ?? []) {
      if (bh.type !== 'marquee') continue;
      const host = String(bh.host).replace(/^\./, ''), track = String(bh.track).replace(/^\./, '');
      const anim = new RegExp(`\\.${track}\\s*\\{[^}]*animation:\\s*([\\w-]+)\\s+([\\d.]+)s`).exec(this.cssText);
      const end = anim && new RegExp(`@keyframes\\s+${anim[1]}\\s*\\{[^@]*?to\\s*\\{[^}]*translateX\\((-?[\\d.]+)%\\)`).exec(this.cssText);
      out.push({ type: 'marquee', trigger: host, track, duration: anim ? Math.round(parseFloat(anim[2]) * 1000) : 40000, distance: end ? parseFloat(end[1]) : -100,
        note: 'Continuous loop while the page is open. It has no pause control; add one if the content needs it.' });
    }
    return out;
  }

  /** Motion that an interaction now drives must not also run from CSS: drop CSS animations, open-state rules and their keyframes for interaction targets. */
  private pruneForIx() {
    const targets = new Set<string>();
    for (const specs of this.ixSpecs.values()) {
      for (const spec of specs) {
        if (spec.track) targets.add(spec.track);
        for (const k of ['in', 'out', 'first', 'second', 'initial', 'animate'] as const) for (const step of spec[k] ?? []) targets.add(step.target);
      }
    }
    const prune = (rule: string): string | null => {
      const i = rule.indexOf(' { ');
      const sel = rule.slice(0, i).replace(/^html:not\(\.w-mod-ix\)\s+/, '');
      const classes = [...sel.matchAll(/\.([\w-]+)/g)].map((m) => m[1]).filter((c) => c !== 'is-open');
      const subject = classes[classes.length - 1];
      if (!subject || !targets.has(subject)) return rule;
      if (sel.includes('.is-open') || sel.includes('[aria-expanded')) return null;
      const decls = rule.slice(i + 3, rule.lastIndexOf('}')).split(';').map(pyStrip).filter(Boolean);
      const kept = decls.filter((d) => !d.startsWith('animation'));
      if (kept.length === decls.length) return rule;
      return kept.length ? `${rule.slice(0, i)} { ${kept.join('; ')}; }` : null;
    };
    for (const b of ['main', 'medium', 'small', 'tiny'] as const) this.embed[b] = this.embed[b].map(prune).filter((r): r is string => r !== null);
    this.embed.other = this.embed.other.map(([m, r]) => [m, prune(r)] as [string | null, string | null]).filter((x): x is [string | null, string] => x[1] !== null);
    const rest = [...this.embed.main, ...this.embed.medium, ...this.embed.small, ...this.embed.tiny, ...this.embed.other.map((x) => x[1])].join(' ');
    this.embed.raw = this.embed.raw.filter((kf) => {
      const name = /@keyframes\s+([\w-]+)/.exec(kf)?.[1];
      return !name || new RegExp(`animation(-name)?:\\s*[^;}]*\\b${name}\\b`).test(rest);
    });
  }

  /** Interactions animate inline styles, so CSS transitions and hover rules on the same targets would fight them.
   *  Those rules move behind html:not(.w-mod-ix): they still work as a fallback where Webflow's interaction engine is not running. */
  private applyIxOverrides() {
    const triggers = new Set<string>(), targets = new Set<string>();
    for (const specs of this.ixSpecs.values()) {
      for (const spec of specs) {
        if (spec.trigger) triggers.add(spec.trigger);
        if (spec.type === 'hover-zoom' && spec.image) targets.add(spec.image);
        for (const k of ['in', 'out', 'first', 'second', 'initial', 'animate'] as const) for (const step of spec[k] ?? []) targets.add(step.target);
      }
    }
    for (const cls of [...targets].sort()) {
      for (const [variant, decls] of this.styleRules.get(key(cls, null)) ?? []) {
        const moved = decls.filter(([p]) => p === 'transition');
        if (moved.length && variant === 'main') this.embed.main.push(`html:not(.w-mod-ix) .${cls} { ` + moved.map(([p, v]) => `${p}: ${v}`).join('; ') + '; }');
        const kept = decls.filter(([p]) => p !== 'transition');
        decls.length = 0;
        decls.push(...kept);
      }
    }
    const guard = (rule: string) => {
      for (const t of triggers) {
        if (rule.startsWith(`.${t}:hover `) && [...targets].some((c) => rule.includes(` .${c} `) || rule.includes(` .${c}{`))) return 'html:not(.w-mod-ix) ' + rule;
      }
      return rule;
    };
    this.embed.main = this.embed.main.map(guard);
  }

  globalEmbed(): string {
    const out: string[] = this.meta.fonts ? [`@import url('${this.meta.fonts}');`] : [];
    out.push(...this.embed.raw);
    if ((this.meta.blocks ?? []).some((b) => b.nav)) {
      out.push('[class*="navbar"][class*="link"].w--current, [class*="navbar"][class*="link"][aria-current="page"] { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 0.4em; }');
    }
    out.push(...this.embed.main);
    for (const [b, mw] of [['medium', 991], ['small', 767], ['tiny', 479]] as const) {
      if (this.embed[b].length) out.push(`@media screen and (max-width: ${mw}px) { ` + this.embed[b].join(' ') + ' }');
    }
    const groups = new Map<string | null, string[]>();
    for (const [media, rule] of this.embed.other) {
      if (!groups.has(media)) groups.set(media, []);
      groups.get(media)!.push(rule);
    }
    for (const [media, rules] of groups) out.push(`@media ${media} { ` + rules.join(' ') + ' }');
    return '<style>\n' + out.join('\n') + '\n</style>';
  }

  svgHtml(svg: Element): string {
    const use = descendants(svg).find((e) => e.name === 'use');
    const ref = (use?.attribs.href ?? '').replace(/^#+/, '');
    if (use && this.symbols.has(ref)) return this.symbols.get(ref)!;
    return this.$.html(svg);
  }

  cssRules(): FlatRule[] {
    if (this.flatRules) return this.flatRules;
    const rules: FlatRule[] = [];
    const take = (rule: Rule) => {
      const decls = new Map<string, string>();
      rule.each((d) => { if (d.type === 'decl') decls.set(d.prop.toLowerCase(), pyStrip(d.value)); });
      for (const sel of splitCommas(pyStrip(rule.selector))) rules.push({ sel: pyStrip(sel), decls });
    };
    for (const node of postcss.parse(this.cssText).nodes) {
      if (node.type === 'rule') take(node);
      else if (node.type === 'atrule' && node.name.toLowerCase() === 'media') for (const inner of (node as AtRule).nodes ?? []) if (inner.type === 'rule') take(inner);
    }
    this.flatRules = rules;
    return rules;
  }
}

export class Builder {
  nodes: WfNode[] = [];
  styles = new Map<string, WfStyle>();
  styleOrder: string[][] = [];

  constructor(public t: Template) {}

  /** Styles for the last class in a chain. Compound rules that pair it with an earlier class always apply.
   *  Its standalone rules apply only where they win the original cascade; losing declarations are dropped so the combo inherits the parent's value. */
  private rulesFor(chain: string[]): Variants {
    const name = chain[chain.length - 1];
    const own = this.t.styleRules.get(key(name, null)) ?? new Map<string, Decl[]>();
    if (chain.length === 1) return own;
    const merged: Variants = new Map();
    for (const [variant, decls] of own) {
      for (const [p, v] of decls) {
        const mine = this.t.declOrder.get(`${name}\u0000${variant}\u0000${p}`) ?? 0;
        const beaten = chain.slice(0, -1).some((e) => (this.t.declOrder.get(`${e}\u0000${variant}\u0000${p}`) ?? -1) > mine);
        if (!beaten) {
          if (!merged.has(variant)) merged.set(variant, []);
          merged.get(variant)!.push([p, v]);
        }
      }
    }
    for (const earlier of chain.slice(0, -1)) {
      for (const [variant, decls] of this.t.styleRules.get(key(earlier, name)) ?? []) {
        if (!merged.has(variant)) merged.set(variant, []);
        merged.get(variant)!.push(...decls);
      }
    }
    return merged;
  }

  chainStyle(chain: string[]): string {
    const ck = chain.join('\u0000');
    const have = this.styles.get(ck);
    if (have) return have._id;
    if (chain.length > 1) this.chainStyle(chain.slice(0, -1));
    let main = '';
    const variants: Record<string, { styleLess: string }> = {};
    for (const [v, decls] of this.rulesFor(chain)) {
      const sl = styleLess(decls);
      if (v === 'main') main = sl; else variants[v] = { styleLess: sl };
    }
    const st: WfStyle = { _id: uid(), fake: false, type: 'class', name: chain[chain.length - 1], namespace: '', comb: chain.length > 1 ? '&' : '',
      styleLess: main, variants, children: [], createdBy: '', origin: null, selector: null };
    this.styles.set(ck, st);
    this.styleOrder.push(chain);
    if (chain.length > 1) this.styles.get(chain.slice(0, -1).join('\u0000'))!.children.push(st._id);
    return st._id;
  }

  classIds(classes: string[]): string[] {
    const chain = [...new Set(classes)];
    return chain.map((_, i) => this.chainStyle(chain.slice(0, i + 1)));
  }

  chainIdsFor(cls: string): [string[], string[]] {
    for (const k of this.styleOrder) {
      if (k[k.length - 1] === cls) return [k.map((_, i) => this.styles.get(k.slice(0, i + 1).join('\u0000'))!._id), k];
    }
    throw new Error(`class not in block: ${cls}`);
  }

  add(node: WfNode): string { this.nodes.push(node); return node._id; }
  text(value: string): string { return this.add({ _id: uid(), text: true, v: value }); }
  byId(id: string): WfNode { return this.nodes.find((n) => n._id === id)!; }

  xattrs(el: Element): { name: string; value: string }[] {
    const skip = new Set(['class', 'href', 'src', 'style', 'type', 'id', 'alt', 'width', 'height', 'loading', 'fetchpriority', 'data-wf-embed']);
    return Object.entries(el.attribs).filter(([k]) => !skip.has(k))
      .map(([k, v]) => ({ name: k, value: MULTI_VALUED.has(k) ? v.split(/\s+/).filter(Boolean).join(' ') : v }));
  }

  children(el: Element): string[] {
    const ids: string[] = [];
    for (const c of el.children) {
      if (isText(c)) {
        const t = collapse(textOf(c));
        if (pyStrip(t)) ids.push(this.text(ids.length ? t : t.replace(/^\s+/, '')));
      } else if (isEl(c)) {
        const nid = this.conv(c);
        if (nid) ids.push(nid);
      }
    }
    const by = new Map(this.nodes.map((n) => [n._id, n]));
    const merged: string[] = [];
    for (const i of ids) {
      const last = merged.length ? by.get(merged[merged.length - 1])! : null;
      if (last && by.get(i)!.text && last.text) last.v = collapse(last.v! + by.get(i)!.v!);
      else merged.push(i);
    }
    if (merged.length) {
      const last = by.get(merged[merged.length - 1])!;
      if (last.text) last.v = last.v!.replace(/\s+$/, '');
    }
    return merged;
  }

  baseData(el: Element, tag: string): Record<string, any> {
    const data: Record<string, any> = { tag, attr: { id: el.attribs.id ?? '' } };
    const xa = this.xattrs(el);
    if (xa.length) data.xattr = xa;
    return data;
  }

  embed(html: string, classes: string[], xattr?: { name: string; value: string }[]): string {
    const data: Record<string, any> = { embed: { type: 'html', meta: { html, div: false, script: html.includes('<script'), compilable: false, iframe: false } },
      insideRTE: false, search: { exclude: true } };
    if (xattr && xattr.length) data.xattr = xattr;
    return this.add({ _id: uid(), type: 'HtmlEmbed', tag: 'div', classes: this.classIds(classes), children: [], data });
  }

  isTextOnly(el: Element): boolean { return el.children.every((c) => isText(c) || (isEl(c) && c.name === 'br')); }

  node(ntype: string, tag: string, el: Element, data?: Record<string, any>): string {
    const n: WfNode = { _id: uid(), type: ntype, tag, classes: this.classIds(classesOf(el)), children: [], data: data ?? this.baseData(el, tag) };
    this.add(n);
    n.children = this.children(el);
    return n._id;
  }

  conv(el: Element): string | null {
    const name = el.name, classes = classesOf(el);
    if (['script', 'style', 'symbol', 'defs', 'title', 'meta', 'link'].includes(name)) return null;
    if (hasAttr(el, 'data-wf-embed')) return this.embed(this.t.$(el).html() ?? '', classes, this.xattrs(el));
    if (name === 'br') return this.text(' ');
    if (name === 'svg') return this.embed(this.t.svgHtml(el), classes);
    if (name === 'span') {
      const svg = descendants(el).find((e) => e.name === 'svg');
      if (svg && !pyStrip(textNodes(el).filter((t) => !hasAncestor(t, (p) => p.name === 'svg')).map(textOf).join(''))) return this.embed(this.t.svgHtml(svg), classes);
    }
    if (name === 'img') {
      let src = el.attribs.src ?? '';
      if (src.startsWith('lib-image:')) src = '__LIBIMG:' + src.slice(src.indexOf(':') + 1) + '__';
      const attr = { src, loading: el.attribs.loading ?? 'eager', width: el.attribs.width ?? 'auto', height: el.attribs.height ?? 'auto', alt: el.attribs.alt ?? '', id: '' };
      const data: Record<string, any> = { attr, srcsetDisabled: false, sizes: [] };
      const xa = this.xattrs(el);
      if (el.attribs.fetchpriority) xa.push({ name: 'fetchpriority', value: el.attribs.fetchpriority });
      if (xa.length) data.xattr = xa;
      return this.add({ _id: uid(), type: 'Image', tag: 'img', classes: this.classIds(classes), children: [], data });
    }
    if (name === 'button') {
      const data = this.baseData(el, 'a');
      data.xattr = [...(data.xattr ?? []), { name: 'role', value: 'button' }];
      data.link = { mode: 'external', url: '#' };
      data.block = 'block';
      data.button = false;
      const n: WfNode = { _id: uid(), type: 'Link', tag: 'a', classes: this.classIds(classes), children: [], data };
      this.add(n);
      n.children = this.wrapLooseText(el);
      return n._id;
    }
    if (name === 'a') {
      const textOnly = this.isTextOnly(el);
      const data = this.baseData(el, 'a');
      data.link = { mode: 'external', url: el.attribs.href ?? '#' };
      data.button = textOnly && classes.includes('button');
      data.block = textOnly ? '' : 'block';
      const n: WfNode = { _id: uid(), type: 'Link', tag: 'a', classes: this.classIds(classes), children: [], data };
      this.add(n);
      n.children = textOnly ? this.children(el) : this.wrapLooseText(el);
      return n._id;
    }
    if (/^h[1-6]$/.test(name)) return this.node('Heading', name, el);
    if (name === 'p') return this.node('Paragraph', 'p', el);
    if (name === 'ul' || name === 'ol') return this.node('List', name, el);
    if (name === 'li') return this.node('ListItem', 'li', el);
    const parent = el.parent && isEl(el.parent as AnyNode) ? (el.parent as Element).name : '';
    if (['span', 'strong', 'em'].includes(name) && this.isTextOnly(el) && ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'a'].includes(parent)) {
      const t = ({ strong: 'Strong', em: 'Emphasized', span: 'Span' } as Record<string, string>)[name];
      return this.node(t, name, el, { tag: name });
    }
    const tag = ['div', 'header', 'footer', 'nav', 'main', 'section', 'article', 'aside', 'figure', 'address'].includes(name) ? name : 'div';
    const data = this.baseData(el, tag);
    if (this.isTextOnly(el) && getText(el)) data.text = true;
    let ntype = 'Block';
    if (tag === 'section') { ntype = 'Section'; data.grid = { type: 'section' }; }
    const n: WfNode = { _id: uid(), type: ntype, tag, classes: this.classIds(classes), children: [], data };
    this.add(n);
    n.children = this.children(el);
    return n._id;
  }

  wrapLooseText(el: Element): string[] {
    const kids: string[] = [];
    for (const c of el.children) {
      if (isText(c)) {
        const t = pyStrip(collapse(textOf(c)));
        if (t) kids.push(this.add({ _id: uid(), type: 'Block', tag: 'div', classes: [], children: [this.text(t)], data: { tag: 'div', text: true } }));
      } else if (isEl(c)) {
        const k = this.conv(c);
        if (k) kids.push(k);
      }
    }
    return kids;
  }

  payload(rootIds: string[], ix?: WfPayload['payload']['ix2']): WfPayload {
    const byId = new Map(this.nodes.map((n) => [n._id, n]));
    const ordered: WfNode[] = [];
    const normalise = (n: WfNode): WfNode => {
      if (n.text) return { _id: n._id, text: true, v: n.v };
      const d = (n.data ??= {});
      d.devlink ??= { runtimeProps: {}, slot: '' };
      d.displayName ??= '';
      d.attr ??= {};
      d.attr.id ??= '';
      d.xattr ??= [];
      d.search ??= { exclude: n.type === 'HtmlEmbed' };
      d.visibility ??= { conditions: [] };
      if (n.type === 'Link') { d.button ??= false; d.block ??= ''; }
      return n;
    };
    const walk = (i: string) => {
      const n = byId.get(i)!;
      ordered.push(normalise(n));
      for (const c of n.children ?? []) walk(c);
    };
    rootIds.forEach(walk);
    return { type: '@webflow/XscpData',
      payload: { nodes: ordered, styles: this.styleOrder.map((k) => this.styles.get(k.join('\u0000'))!), assets: [], ix1: [],
        ix2: ix ?? { interactions: [], events: [], actionLists: [] } },
      meta: { unlinkedSymbolCount: 0, droppedLinks: 0, dynBindRemovedCount: 0, dynListBindRemovedCount: 0,
        paginationRemovedCount: 0, universalBindingsRemovedCount: 0, codeComponentsRemovedCount: 0 } };
  }
}

const EASINGS = new Set(['', 'ease', 'easeIn', 'easeOut', 'easeInOut', 'outQuad', 'outCubic', 'outQuart', 'outQuint', 'outExpo', 'inOutQuart', 'outBack', 'linear']);
const ACTION_TYPES: Record<string, string> = { opacity: 'STYLE_OPACITY', move: 'TRANSFORM_MOVE', scale: 'TRANSFORM_SCALE', rotate: 'TRANSFORM_ROTATE', size: 'STYLE_SIZE', display: 'GENERAL_DISPLAY' };
const UNSUPPORTED_TRIGGERS: Record<string, string> = {
  'page-load': 'Page triggers are not added to the site you paste into (Webflow help: Copy and paste between sites).',
  'page-scroll': 'Page triggers are not added to the site you paste into (Webflow help: Copy and paste between sites).',
  'while-scrolling': 'Continuous triggers need calibration against a real Designer copy before they can be generated safely.',
  'mouse-move': 'Continuous triggers need calibration against a real Designer copy before they can be generated safely.',
};

/** Classic interactions (IX2) in the shape Webflow itself publishes: events e-N, action lists a-N, items a-N-n, a-N-n-2.
 *  Triggers and targets reference style ids of the full class chain and an element id that exists in the same payload. */
export class IX {
  nextEvent: number;
  nextList: number;
  events: any[] = [];
  lists: any[] = [];

  constructor(public b: Builder, seed: string) {
    const base = (parseInt(createHash('sha1').update(seed).digest('hex').slice(0, 8), 16) % 800000) + 100000;
    this.nextEvent = base;
    this.nextList = base;
  }

  private eid() { return `e-${++this.nextEvent}`; }
  private lid() { return `a-${++this.nextList}`; }

  target(cls: string, scope = 'CHILDREN') {
    const [ids, chain] = this.b.chainIdsFor(cls);
    const t: Record<string, any> = { selector: '.' + chain.join('.'), selectorGuids: ids };
    return scope === 'CHILDREN' || scope === 'SIBLINGS' ? { useEventTarget: scope, ...t } : t;
  }

  trigger(cls: string) {
    const [ids] = this.b.chainIdsFor(cls);
    const node = this.b.nodes.find((n) => n.classes && n.classes.length && ids.every((id, i) => n.classes![i] === id));
    if (!node) throw new Error(`no element for trigger ${cls}`);
    return { id: node._id, appliesTo: 'CLASS', styleBlockIds: ids };
  }

  item(lid: string, n: number, step: IxStep) {
    const action = ACTION_TYPES[step.type];
    const easing = step.easing ?? 'ease';
    if (!EASINGS.has(easing)) throw new Error(`unsupported easing ${easing}`);
    let c: Record<string, any> = { delay: Math.trunc(step.delay ?? 0), easing: step.duration ? easing : '', duration: Math.trunc(step.duration ?? 0),
      target: this.target(step.target, step.scope ?? 'CHILDREN') };
    const t = step.type;
    if (t === 'opacity') Object.assign(c, { value: step.value, unit: '' });
    else if (t === 'display') Object.assign(c, { value: step.value, easing: '', duration: 0 });
    else if (t === 'scale') Object.assign(c, { xValue: step.value, yValue: step.value, locked: true });
    else if (t === 'rotate') Object.assign(c, { zValue: step.value, xUnit: 'DEG', yUnit: 'DEG', zUnit: 'deg' });
    else if (t === 'move') {
      const has = (v: unknown) => v !== undefined && v !== null;
      Object.assign(c, { xValue: step.x, yValue: step.y, xUnit: has(step.x) ? step.unit ?? 'px' : 'PX', yUnit: has(step.y) ? step.unit ?? 'px' : 'PX', zUnit: 'PX' });
      c = Object.fromEntries(Object.entries(c).filter(([, v]) => has(v)));
    } else if (t === 'size') {
      if (step.value === 'auto') Object.assign(c, { widthUnit: 'PX', heightUnit: 'AUTO', locked: false });
      else Object.assign(c, { heightValue: step.value, widthUnit: 'PX', heightUnit: 'px', locked: false });
    }
    return { id: n === 1 ? `${lid}-n` : `${lid}-n-${n}`, actionTypeId: action, config: c };
  }

  actionList(title: string, groups: IxStep[][], initial = false): string {
    const lid = this.lid();
    let n = 0;
    const out = groups.map((g) => ({ actionItems: g.map((step) => this.item(lid, ++n, step)) }));
    this.lists.push({ id: lid, title, actionItemGroups: out, useFirstGroupAsInitialState: initial, createdOn: IX_TIME });
    return lid;
  }

  event(etype: string, triggerCls: string, listId: string, media: string[], config?: Record<string, any>) {
    const t = this.trigger(triggerCls);
    const ev = { id: this.eid(), name: '', animationType: 'custom', eventTypeId: etype,
      action: { id: '', actionTypeId: 'GENERAL_START_ACTION',
        config: { delay: 0, easing: '', duration: 0, actionListId: listId, affectedElements: {}, playInReverse: false, autoStopEventId: null as string | null } },
      mediaQueries: media, target: t, targets: [{ ...t }],
      config: config ?? { loop: false, playInReverse: false, scrollOffsetValue: null, scrollOffsetUnit: null, delay: null, direction: null, effectIn: null },
      createdOn: IX_TIME };
    this.events.push(ev);
    return ev;
  }

  pair(first: string, second: string, trigger: string, listA: string, listB: string, media: string[]) {
    const a = this.event(first, trigger, listA, media);
    const b = this.event(second, trigger, listB, media);
    a.action.config.autoStopEventId = b.id;
    b.action.config.autoStopEventId = a.id;
  }

  add(spec: IxSpec, title: string): string {
    let kind = spec.type;
    if (UNSUPPORTED_TRIGGERS[kind]) throw new Error(`${kind}: ${UNSUPPORTED_TRIGGERS[kind]}`);
    let media = spec.media ?? ['main', 'medium', 'small', 'tiny'];
    if (kind === 'hover-zoom') {
      spec = { type: 'hover', trigger: spec.trigger,
        in: [{ type: 'scale', target: spec.image!, value: 1.04, duration: 400, easing: 'ease' }],
        out: [{ type: 'scale', target: spec.image!, value: 1, duration: 400, easing: 'ease' }],
        media: spec.media ?? ['main', 'medium'] };
      kind = 'hover';
      media = spec.media!;
    }
    if (kind === 'hover') {
      const a = this.actionList(`${title}: hover in`, [spec.in!]);
      const b = this.actionList(`${title}: hover out`, [spec.out!]);
      this.pair('MOUSE_OVER', 'MOUSE_OUT', spec.trigger, a, b, media);
      return `Mouse hover on .${spec.trigger}`;
    }
    if (kind === 'click') {
      const groups = [...(spec.initial && spec.initial.length ? [spec.initial] : []), spec.first!];
      const a = this.actionList(`${title}: first click`, groups, !!(spec.initial && spec.initial.length));
      const b = this.actionList(`${title}: second click`, [spec.second!]);
      this.pair('MOUSE_CLICK', 'MOUSE_SECOND_CLICK', spec.trigger, a, b, media);
      return `Mouse click (tap) on .${spec.trigger}`;
    }
    if (kind === 'scroll-into-view') {
      const a = this.actionList(`${title}: scroll into view`, [spec.initial!, spec.animate!], true);
      const cfg = { loop: false, playInReverse: false, scrollOffsetValue: spec.offset ?? 10, scrollOffsetUnit: '%', delay: null, direction: null, effectIn: null };
      const ev = this.event('SCROLL_INTO_VIEW', spec.trigger, a, media, cfg);
      ev.action.config.autoStopEventId = `e-${++this.nextEvent}`;
      return `Scroll into view of .${spec.trigger}`;
    }
    if (kind === 'marquee') {
      // A looping scroll-into-view animation: snap the track to 0, then move it one full length at constant speed, and repeat.
      const move = (x: number, duration: number): IxStep => ({ type: 'move', target: spec.track!, x, unit: '%', duration, easing: duration ? 'linear' : '' });
      const a = this.actionList(`${title}: marquee loop`, [[move(0, 0)], [move(spec.distance ?? -100, spec.duration ?? 40000)]]);
      const cfg = { loop: true, playInReverse: false, scrollOffsetValue: 0, scrollOffsetUnit: '%', delay: null, direction: null, effectIn: null };
      const ev = this.event('SCROLL_INTO_VIEW', spec.trigger, a, media, cfg);
      ev.action.config.autoStopEventId = `e-${++this.nextEvent}`;
      return `Scroll into view of .${spec.trigger}, looping`;
    }
    throw new Error(`unknown interaction type ${kind}`);
  }

  data() { return { interactions: [], events: this.events, actionLists: this.lists }; }
}

/** Every trigger and target must resolve inside the payload, and ids must follow Webflow's patterns. */
export function validateIx(payload: WfPayload['payload']): string[] {
  const errors: string[] = [];
  const nodeIds = new Set(payload.nodes.map((n) => n._id));
  const styleIds = new Set(payload.styles.map((s) => s._id));
  const ix = payload.ix2;
  const listIds = new Set(ix.actionLists.map((a: any) => a.id));
  for (const e of ix.events) {
    if (!/^e(-\d+)?$/.test(e.id)) errors.push(`event id ${e.id}`);
    const t = e.target;
    if (!nodeIds.has(t.id)) errors.push(`${e.id} trigger element not in payload`);
    if ((t.styleBlockIds ?? []).some((g: string) => !styleIds.has(g))) errors.push(`${e.id} trigger class not in payload`);
    if (!listIds.has(e.action.config.actionListId)) errors.push(`${e.id} action list missing`);
  }
  for (const a of ix.actionLists) {
    if (!/^a(-\d+)?$/.test(a.id)) errors.push(`list id ${a.id}`);
    for (const g of a.actionItemGroups) {
      for (const it of g.actionItems) {
        if (!(it.id === `${a.id}-n` || new RegExp(`^${a.id}-n-\\d+$`).test(it.id))) errors.push(`item id ${it.id}`);
        const tg = it.config.target;
        if (tg.selectorGuids && tg.selectorGuids.some((x: string) => !styleIds.has(x))) errors.push(`${it.id} target class not in payload`);
      }
    }
  }
  return errors;
}

const BEHAVIORS = path.join(path.dirname(fileURLToPath(import.meta.url)), 'behaviors');
const STATIC_SCOPE = '[data-interactions="off"]';
const STATIC_ATTRS = ['aria-expanded', 'aria-controls', 'aria-selected', 'aria-haspopup', 'aria-modal', 'aria-pressed'];
const STATIC_ROLES = ['tab', 'tablist', 'tabpanel', 'dialog', 'button'];
const MOTION_PROPS = ['transform', 'opacity', 'animation-play-state', 'filter'] as const;
const MOTION_REST: Record<string, string> = { transform: 'none', opacity: '1', 'animation-play-state': 'running', filter: 'none' };

/** A script embed (child of the block root) from engine/behaviors/<name>.js with its config baked in. */
function behaviorEmbed(tpl: Template, name: string, cfg: unknown): string {
  const code = pyStrip(readFileSync(path.join(BEHAVIORS, `${name}.js`), 'utf8')).replace('__CFG__', () => pyJson(cfg));
  return `<div data-wf-embed=""><script>${code}</script></div>`;
}

/** Behaviours the interactive version carries: accordions derived from click interactions, plus meta "behaviors". */
function blockBehaviors(block: BlockMeta): [string, unknown][] {
  const out: [string, unknown][] = [];
  for (const spec of block.ix ?? []) {
    if (spec.type !== 'click') continue;
    const panel = (spec.first ?? []).find((s) => s.type === 'size')?.target;
    if (!panel) continue;
    const step = (s: IxStep) => ({ type: s.type, target: s.target, value: s.value });
    out.push(['accordion', { item: spec.trigger, panel, open: spec.first!.map(step), closed: (spec.initial && spec.initial.length ? spec.initial : spec.second!).map(step) }]);
  }
  for (const b of block.behaviors ?? []) {
    const { type, ...cfg } = b;
    out.push([type, cfg]);
  }
  return out;
}

/** Scoped CSS a static block carries: no animation or transition, hover motion pinned to the resting value. */
function staticCss(tpl: Template, el: Element, extra: string[]): string {
  const S = STATIC_SCOPE;
  const out = [`${S}, ${S} *, ${S} *::before, ${S} *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }`];
  const classes = new Set([el, ...descendants(el)].flatMap(classesOf));
  const rules = tpl.cssRules();
  const base = new Map<string, Map<string, string>>();
  for (const { sel, decls } of rules) {
    if (/^\.[\w-]+(\.[\w-]+)*$/.test(sel)) {
      if (!base.has(sel)) base.set(sel, new Map());
      for (const [p, v] of decls) base.get(sel)!.set(p, v);
    }
  }
  const seen = new Set<string>();
  for (const { sel, decls } of rules) {
    if (!sel.includes(':hover') || !MOTION_PROPS.some((p) => decls.has(p))) continue;
    const used = [...sel.matchAll(/\.([\w-]+)/g)].map((m) => m[1]);
    if (!used.length || !used.every((c) => classes.has(c) || c === 'w-mod-ix')) continue;
    const plain = sel.replace(/^html:not\(\.w-mod-ix\)\s+/, '');
    const parts = plain.split(/\s+/).filter(Boolean);
    const target = parts[parts.length - 1].replace(/:hover/g, '');
    const rest = base.get(target) ?? new Map<string, string>();
    const fix = MOTION_PROPS.filter((p) => decls.has(p)).map((p) => `${p}: ${rest.get(p) ?? MOTION_REST[p]} !important`).join('; ');
    const rule = `${S} ${plain} { ${fix}; }`;
    if (!seen.has(rule)) { seen.add(rule); out.push(rule); }
  }
  out.push(...extra.map((r) => r.replaceAll('&', S)));
  return '<style>' + out.join(' ') + '</style>';
}

/** Static version of a block: same classes and content, no scripts, no interactive-only controls or widget ARIA. */
function makeStatic(tpl: Template, block: BlockMeta, el: Element): Element {
  const $ = tpl.$;
  const cfg = block.static ?? {};
  const extra = [...(cfg.css ?? [])];
  const remove = new Set(cfg.remove ?? []);
  const attached = (e: AnyNode) => { for (let p: AnyNode | null = e; p; p = p.parent as AnyNode | null) if (p === el) return true; return false; };
  for (const spec of block.nav ? [] : block.ix ?? []) {
    if (spec.type !== 'click') continue;
    const panels = new Set((spec.first ?? []).filter((s) => s.type === 'size').map((s) => s.target));
    if (!panels.size) continue;
    for (const s of spec.first ?? []) if (!panels.has(s.target)) remove.add(s.target);
  }
  if (block.nav) {
    for (const t of descendants(el).filter((e) => hasAttr(e, 'aria-controls'))) {
      if (!attached(t)) continue;
      const controlled = descendants(el).find((e) => e.attribs.id === t.attribs['aria-controls']);
      if (!controlled) continue;
      if (((t.attribs['aria-label'] ?? '') + ' ' + classesOf(t).join(' ')).toLowerCase().includes('menu')) {
        const menu = classesOf(controlled)[0];
        $(t).remove();
        if (menu) extra.push(`@media screen and (max-width: 991px) { & .${menu} { position: static !important; display: block !important; flex-basis: 100%; max-height: none !important; padding: 0 0 1rem !important; border: 0 !important; box-shadow: none !important; } & *:has(> .${menu}) { flex-wrap: wrap; } }`);
      } else {
        $(controlled).remove();
        for (const svg of descendants(t).filter((e) => e.name === 'svg')) {
          const parent = svg.parent as Element;
          $(parent.name === 'span' && parent !== t ? parent : svg).remove();
        }
      }
    }
  }
  for (const bh of block.behaviors ?? []) {
    if (bh.type !== 'marquee') continue;
    for (const host of $(el).find(bh.host as string).toArray()) {
      for (const dup of descendants(host).filter((e) => e.attribs['aria-hidden'] === 'true')) {
        if (!attached(dup)) continue;
        const siblings = (dup.parent as Element).children.filter(isEl);
        if (siblings.some((sib) => sib !== dup && sib.attribs.class === dup.attribs.class && sib.attribs['aria-hidden'] !== 'true')) $(dup).remove();
      }
    }
    extra.push(`& ${bh.host} { -webkit-mask-image: none !important; mask-image: none !important; } & ${bh.track} { flex: 1 1 auto !important; flex-wrap: wrap !important; justify-content: center; width: auto !important; padding-right: 0 !important; }`);
  }
  for (const e of descendants(el)) {
    if (!attached(e)) continue;
    if (['dialog', 'tablist'].includes(e.attribs.role) || ['data-scroll', 'data-switch', 'data-lightbox'].some((a) => hasAttr(e, a)) || classesOf(e).some((c) => remove.has(c))) $(e).remove();
  }
  for (const e of [el, ...descendants(el)]) {
    for (const a of STATIC_ATTRS) delete e.attribs[a];
    if (STATIC_ROLES.includes(e.attribs.role)) delete e.attribs.role;
  }
  $(el).find('script').remove();
  for (const e of descendants(el).filter((x) => hasAttr(x, 'data-wf-embed'))) {
    if (attached(e) && !descendants(e).length && !getText(e)) $(e).remove();
  }
  el.attribs['data-interactions'] = 'off';
  $(el).append(`<div data-wf-embed="">${staticCss(tpl, el, extra)}</div>`);
  return el;
}

export interface BuiltBlock { html: string; json: WfPayload; htmlStatic: string; jsonStatic: WfPayload; ixDocs: [string, string, string][]; ixUnsupported: string[]; ix3: Ix3Result }

export function buildBlock(tpl: Template, block: BlockMeta): BuiltBlock {
  const $ = tpl.$;
  const src = $(block.selector).first();
  if (!src.length) throw new Error(`${tpl.meta.slug}: selector not found ${block.selector}`);
  const holder = $('<div></div>');
  const el = src.clone().appendTo(holder).get(0) as Element;
  // The Webflow payload is converted before the preview scripts are added: its motion comes from native interactions only.
  const b = new Builder(tpl);
  const rid = b.conv(el)!;
  const data = b.payload([rid]);
  for (const [name, cfg] of blockBehaviors(block)) $(el).append(behaviorEmbed(tpl, name, cfg));
  const html = $.html(el);
  const ixDocs: [string, string, string][] = [], unsupported: string[] = [];
  const specs = tpl.blockIx(block);
  if (specs.length) {
    const x = new IX(b, `${tpl.meta.slug}-${block.key}`);
    specs.forEach((spec, i) => {
      const title = spec.title || `${tpl.meta.name} / ${block.name}${specs.length > 1 ? ' ' + (i + 1) : ''}`;
      try { ixDocs.push([title, x.add(spec, title), spec.note ?? '']); } catch (err) { unsupported.push(String((err as Error).message)); }
    });
    if (x.events.length) {
      data.payload.ix2 = x.data();
      const errs = validateIx(data.payload);
      if (errs.length) throw new Error(`${tpl.meta.slug}-${block.key} ix2 invalid: ${errs.slice(0, 5).join(', ')}`);
    }
  }
  const still = makeStatic(tpl, block, src.clone().appendTo($('<div></div>')).get(0) as Element);
  const sb = new Builder(tpl);
  const jsonStatic = sb.payload([sb.conv(still)!]);
  const ix3 = ix3For(tpl.meta.name, block, specs);
  for (const d of ix3.definitions) {
    const errs = lintIx3(d);
    if (errs.length) throw new Error(`${tpl.meta.slug}-${block.key} ix3 "${d.name}" invalid: ${errs.slice(0, 5).join('; ')}`);
  }
  return { html, json: data, htmlStatic: $.html(still), jsonStatic, ixDocs, ixUnsupported: unsupported, ix3 };
}

export function buildGlobal(tpl: Template): WfPayload {
  const b = new Builder(tpl);
  const pw = uid();
  b.add({ _id: pw, type: 'Block', tag: 'div', classes: b.classIds(['page-wrapper']), children: [], data: { tag: 'div' } });
  const gs = b.embed(tpl.globalEmbed(), ['global-styles']);
  const mw = uid();
  b.add({ _id: mw, type: 'Block', tag: 'main', classes: b.classIds(['main-wrapper']), children: [], data: { tag: 'main' } });
  b.byId(pw).children = [gs, mw];
  return b.payload([pw]);
}

/** Converts a standalone HTML fragment (used for the paste checks). */
export function buildFragment(tpl: Template, markup: string, ix?: IxSpec): WfPayload {
  const $ = cheerio.load(markup, null, false);
  const el = $.root().children().get(0) as Element;
  const saved = tpl.$;
  tpl.$ = $;
  try {
    const b = new Builder(tpl);
    const data = b.payload([b.conv(el)!]);
    if (ix) {
      const x = new IX(b, 'paste-test-' + ix.type);
      x.add(ix, 'Paste test / ' + ix.type);
      data.payload.ix2 = x.data();
      const errs = validateIx(data.payload);
      if (errs.length) throw new Error(errs.join(', '));
    }
    return data;
  } finally { tpl.$ = saved; }
}
