import type { BlockMeta, IxSpec, IxStep } from './types';

/**
 * Webflow's current interactions (IX3, GSAP based) for a block, as create_interaction payloads for the
 * Webflow MCP data_interactions_tool. The shapes follow Webflow's own authoring guide (webflow://guides/interactions):
 * object-format triggers, class targets, values as [from, to] tuples, opacity under wf:transform, durations in seconds,
 * ease as a preset index. Targets are class names, so one definition works on any site the block was pasted into.
 */

export interface Ix3Definition { name: string; triggers: any[]; timelines: any[]; conditionalPlayback?: any[] }
export interface Ix3Result { definitions: Ix3Definition[]; skipped: string[] }

// Preset indices from the guide's EASING_NAMES table.
const EASE: Record<string, number> = { '': 0, linear: 0, ease: 3, easeIn: 1, easeOut: 2, easeInOut: 3, outQuart: 11, inOutQuart: 12, outExpo: 26, outBack: 14 };
const seconds = (ms?: number) => Math.round(((ms ?? 0) / 1000) * 1000) / 1000;
const cls = (name: string) => ({ extensionKey: 'wf:class', value: name });
/** A class target limited to the element that fired the trigger: the same scoping the Designer writes for "within trigger". */
const scoped = (name: string, relationship: string) => ({ ...cls(name), filterContext: { relationship, filterBy: ['wf:trigger-only', ''], firstMatchOnly: false } });

function target(step: IxStep, trigger: string) {
  if (step.target === trigger && step.scope !== 'ALL') return { extensionKey: 'wf:trigger-only', value: '' };
  if (step.scope === 'ALL') return cls(step.target);
  return scoped(step.target, step.scope === 'SIBLINGS' ? 'next-to' : 'within');
}

const px = (v: number, unit?: string) => (unit === '%' ? null : `${v}px`);

/** One property of a step as [from, to]. `from` is null for a To tween (animate from wherever the element is). */
function props(step: IxStep, from: IxStep | undefined): [string, Record<string, unknown>] | null {
  const pair = (a: unknown, b: unknown) => [from ? a : null, b];
  switch (step.type) {
    case 'opacity': return ['wf:transform', { opacity: pair(`${Math.round(Number(from?.value ?? 0) * 100)}%`, `${Math.round(Number(step.value) * 100)}%`) }];
    case 'scale': return ['wf:transform', { scale: pair(Number(from?.value ?? 1), Number(step.value)) }];
    case 'rotate': return ['wf:transform', { rotation: pair(Number(from?.value ?? 0), Number(step.value)) }];
    case 'move': {
      const out: Record<string, unknown> = {};
      for (const axis of ['x', 'y'] as const) {
        if (step[axis] === undefined) continue;
        if (step.unit === '%') out[`${axis}Percent`] = pair(Number(from?.[axis] ?? 0), Number(step[axis]));
        else out[axis] = pair(px(Number(from?.[axis] ?? 0)), px(Number(step[axis])));
      }
      return ['wf:transform', out];
    }
    case 'size': {
      const h = (v: unknown) => (String(v).toLowerCase() === 'auto' ? 'auto' : `${Number(v) || 0}px`);
      return ['wf:transform', { height: pair(h(from?.value ?? 0), h(step.value)) }];
    }
    default: return null;
  }
}

let seq = 0;
function action(step: IxStep, from: IxStep | undefined, trigger: string, label: string) {
  const p = props(step, from);
  if (!p) return null;
  const timing: Record<string, unknown> = { duration: Math.max(seconds(step.duration), 0.001), ease: EASE[step.easing ?? ''] ?? 2 };
  // The guide rejects timing.delay on an action; a step's delay becomes its position on the timeline.
  if (step.delay) timing.position = seconds(step.delay);
  return { id: `a-${++seq}`, name: `${label}: ${step.type} .${step.target}`, targets: [target(step, trigger)], timing, properties: { [p[0]]: p[1] }, ...(from ? { tt: 2 } : { tt: 0 }) };
}

const same = (a: IxStep, b: IxStep) => a.type === b.type && a.target === b.target;
const REDUCED = [{ type: 'prefers-reduced-motion', behavior: 'skip-to-end' }];

function playback(spec: IxSpec) {
  const all = ['main', 'medium', 'small', 'tiny'];
  const off = spec.media ? all.filter((b) => !spec.media!.includes(b)) : [];
  return [...REDUCED, ...(off.length ? [{ type: 'breakpoint', breakpoints: off, behavior: 'dont-animate' }] : [])];
}

export function ix3For(templateName: string, block: BlockMeta, specs: IxSpec[]): Ix3Result {
  seq = 0;
  const definitions: Ix3Definition[] = [], skipped: string[] = [];
  specs.forEach((raw, i) => {
    let spec = raw;
    const name = `${templateName} / ${block.name}${specs.length > 1 ? ` ${i + 1}` : ''}`;
    if (spec.type === 'hover-zoom') {
      spec = { ...spec, type: 'hover', in: [{ type: 'scale', target: spec.image!, value: 1.04, duration: 400, easing: 'ease' }], out: [{ type: 'scale', target: spec.image!, value: 1 }], media: spec.media ?? ['main', 'medium'] };
    }
    if (spec.type === 'hover') {
      // The Designer's own pattern: one timeline, played on enter and reversed on leave.
      const actions = (spec.in ?? []).map((s) => action(s, undefined, spec.trigger, 'Hover')).filter(Boolean);
      if (!actions.length) return void skipped.push(`${name}: nothing to animate on hover`);
      const hover = (eventMode: string, control: string) => ({ extensionKey: 'wf:hover', config: { control, pluginConfig: { multiTimeline: false, eventMode } }, target: cls(spec.trigger) });
      definitions.push({ name: `${name} hover`, triggers: [hover('enter', 'play'), hover('leave', 'reverse')], timelines: [{ name: 'Hover', actions }], conditionalPlayback: playback(spec) });
      return;
    }
    if (spec.type === 'click') {
      const steps = spec.first ?? [];
      const displays = steps.filter((s) => s.type === 'display');
      const tweens = steps.filter((s) => s.type !== 'display');
      const actions: any[] = [];
      // Show/hide is a Set in IX3 (display is Set-only and lives under wf:transform).
      for (const d of displays) actions.push({ id: `a-${++seq}`, name: `Show .${d.target}`, tt: 3, targets: [target(d, spec.trigger)], timing: { duration: 0 }, properties: { 'wf:transform': { display: String(d.value) } } });
      // autoAlpha drives visibility with opacity, so the panel is hidden and unclickable at rest and after the timeline reverses.
      for (const d of displays) actions.push({ id: `a-${++seq}`, name: `Fade in .${d.target}`, tt: 2, targets: [target(d, spec.trigger)], timing: { duration: 0.2, ease: 2 }, properties: { 'wf:transform': { autoAlpha: ['0%', '100%'] } } });
      for (const s of tweens) {
        // The closed state comes from the second-click or initial steps, so the tween carries both ends and rests closed.
        const from = (spec.initial ?? []).find((x) => same(x, s)) ?? (spec.second ?? []).find((x) => same(x, s));
        const a = action(s, from ?? ({ ...s, value: s.type === 'opacity' || s.type === 'size' || s.type === 'rotate' ? 0 : 1, x: 0, y: 0 } as IxStep), spec.trigger, 'Open');
        if (a) actions.push(a);
      }
      if (!actions.length) return void skipped.push(`${name}: nothing to animate on click`);
      definitions.push({ name: `${name} click`, triggers: [{ extensionKey: 'wf:click', config: { control: 'togglePlayReverse' }, target: cls(spec.trigger) }], timelines: [{ name: 'Open, reversed to close', actions }], conditionalPlayback: playback(spec) });
      return;
    }
    if (spec.type === 'scroll-into-view') {
      const actions = (spec.animate ?? []).map((s) => {
        const from = (spec.initial ?? []).find((x) => same(x, s));
        // The guide: give a reveal at least 0.5s so it is still running where a reader is looking.
        return action({ ...s, duration: Math.max(s.duration ?? 0, 500) }, from ?? ({ ...s, value: s.type === 'opacity' ? 0 : 1, x: 0, y: 0 } as IxStep), spec.trigger, 'Reveal');
      }).filter(Boolean);
      if (!actions.length) return void skipped.push(`${name}: nothing to reveal`);
      const scrollTriggerConfig = { start: 'top 85%', end: 'bottom top', enter: 'play', leave: 'none', enterBack: 'none', leaveBack: 'none' };
      definitions.push({ name: `${name} reveal`, triggers: [{ extensionKey: 'wf:scroll', config: { scrollTriggerConfig }, target: cls(spec.trigger) }], timelines: [{ name: 'Reveal', actions }], conditionalPlayback: playback(spec) });
      return;
    }
    if (spec.type === 'marquee') return void skipped.push(`${name}: a continuous loop. Webflow's guide documents no repeat setting for a timeline, so this one stays a classic interaction.`);
    skipped.push(`${name}: ${spec.type} has no IX3 mapping`);
  });
  return { definitions, skipped };
}

const TRANSFORM = new Set(['opacity', 'autoAlpha', 'display', 'x', 'y', 'xPercent', 'yPercent', 'scale', 'scaleX', 'scaleY', 'z', 'skewX', 'skewY', 'rotation', 'rotationX', 'rotationY', 'transformPerspective', 'transformOrigin', 'width', 'height']);
const TRIGGERS = new Set(['wf:click', 'wf:hover', 'wf:load', 'wf:scroll', 'wf:custom', 'wf:mouse-move']);
const CONTROLS = new Set(['restart', 'play', 'reverse', 'reverseFlipEase', 'pause', 'resume', 'togglePlayReverse', 'togglePlayReverseFlipEase', 'stop']);

/** Checks a definition against the rules the guide states in words, so a payload that Webflow would refuse fails the build here. */
export function lintIx3(d: Ix3Definition): string[] {
  const e: string[] = [];
  if (!d.name) e.push('name is required');
  if (!d.triggers?.length || d.triggers.length > 20) e.push('1 to 20 triggers');
  if (!d.timelines?.length || d.timelines.length > 5) e.push('1 to 5 timelines');
  if (d.conditionalPlayback && !Array.isArray(d.conditionalPlayback)) e.push('conditionalPlayback must be an array');
  if (new Set((d.conditionalPlayback ?? []).map((c) => c.type)).size !== (d.conditionalPlayback ?? []).length) e.push('one conditionalPlayback row per type');
  for (const t of d.triggers ?? []) {
    if (!TRIGGERS.has(t.extensionKey)) e.push(`trigger ${t.extensionKey} is not authorable through the API`);
    if (t.extensionKey === 'wf:load' && t.target) e.push('wf:load must not have a target');
    if (t.extensionKey !== 'wf:load' && !t.target) e.push(`${t.extensionKey} needs a target`);
    if (t.extensionKey === 'wf:scroll') {
      const c = t.config?.scrollTriggerConfig;
      if (!c?.start || !c?.end) e.push('wf:scroll needs scrollTriggerConfig.start and end');
      if (t.config?.control) e.push('wf:scroll must omit control');
    } else if (t.config?.control && !CONTROLS.has(t.config.control)) e.push(`control ${t.config.control} is not legal`);
    if (t.extensionKey === 'wf:hover' && t.config?.pluginConfig?.eventMode && typeof t.config.pluginConfig.multiTimeline !== 'boolean') e.push('eventMode needs a boolean multiTimeline');
  }
  for (const tl of d.timelines ?? []) {
    if (!tl.actions?.length || tl.actions.length > 200) e.push('1 to 200 actions per timeline');
    const ids = new Set<string>();
    for (const a of tl.actions ?? []) {
      for (const k of ['id', 'name', 'targets', 'timing', 'properties']) if (a[k] === undefined) e.push(`action ${a.id ?? '?'}: ${k} is required`);
      if (ids.has(a.id)) e.push(`action id ${a.id} is repeated`);
      ids.add(a.id);
      if (!a.targets?.length || a.targets.length > 20) e.push(`action ${a.id}: 1 to 20 targets`);
      if (a.timing?.delay !== undefined) e.push(`action ${a.id}: timing.delay is rejected, use timing.position`);
      if (a.timing?.easing !== undefined) e.push(`action ${a.id}: the key is ease, not easing`);
      if (a.timing?.ease !== undefined && !(Number.isInteger(a.timing.ease) && a.timing.ease >= 0 && a.timing.ease <= 30)) e.push(`action ${a.id}: ease must be a preset index`);
      if (typeof a.timing?.duration === 'number' && a.timing.duration > 60) e.push(`action ${a.id}: a bare duration is seconds; ${a.timing.duration} looks like milliseconds`);
      for (const [ext, bag] of Object.entries(a.properties ?? {}) as [string, Record<string, unknown>][]) {
        if (ext === 'wf:style' && 'opacity' in bag) e.push(`action ${a.id}: opacity belongs under wf:transform`);
        if (ext === 'wf:transform') for (const [k, v] of Object.entries(bag)) {
          if (!TRANSFORM.has(k)) e.push(`action ${a.id}: ${k} is not a wf:transform property`);
          if (v && typeof v === 'object' && !Array.isArray(v)) e.push(`action ${a.id}: ${k} must be a tuple, not an object`);
          const full = Array.isArray(v) && v.length === 2 && v[0] !== null && v[1] !== null;
          if (full && a.tt !== undefined && a.tt !== 2) e.push(`action ${a.id}: a [from, to] pair needs tt 2`);
          if (k === 'display' && a.tt !== 3) e.push(`action ${a.id}: display is Set-only (tt 3)`);
        }
      }
    }
  }
  if (JSON.stringify(d).length > 65536) e.push('over the 65536-byte budget');
  return e;
}
