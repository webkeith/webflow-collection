'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { MonitorIcon, SmartphoneIcon, TabletIcon } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { Mode } from '@/lib/types';
import { cn } from '@/lib/utils';

export type Viewport = 'desktop' | 'tablet' | 'mobile';
export const previewSrc = (id: string, mode: Mode) => `/preview/${id}${mode === 'static' ? '.static' : ''}.html`;
const WIDTHS: Record<Viewport, number> = { desktop: 1440, tablet: 820, mobile: 390 };
const HEIGHTS: Record<Viewport, number> = { desktop: 900, tablet: 1024, mobile: 760 };

export function ViewportToggle({ value, onChange }: { value: Viewport; onChange: (v: Viewport) => void }) {
  return (
    <ToggleGroup type="single" value={value} onValueChange={(v) => v && onChange(v as Viewport)} aria-label="Preview width">
      <ToggleGroupItem value="desktop" aria-label="Desktop"><MonitorIcon /><span className="hidden xl:inline">Desktop</span></ToggleGroupItem>
      <ToggleGroupItem value="tablet" aria-label="Tablet"><TabletIcon /><span className="hidden xl:inline">Tablet</span></ToggleGroupItem>
      <ToggleGroupItem value="mobile" aria-label="Mobile"><SmartphoneIcon /><span className="hidden xl:inline">Mobile</span></ToggleGroupItem>
    </ToggleGroup>
  );
}

export function ModeToggle({ value, onChange, disabled, label = 'Interactions' }: { value: Mode; onChange: (m: Mode) => void; disabled?: boolean; label?: string }) {
  return (
    <ToggleGroup type="single" value={value} onValueChange={(v) => v && onChange(v as Mode)} aria-label={label} disabled={disabled}>
      <ToggleGroupItem value="interactive">Interactive</ToggleGroupItem>
      <ToggleGroupItem value="static">Static</ToggleGroupItem>
    </ToggleGroup>
  );
}

/** A scaled iframe of a generated preview page. Block previews grow to their content; full pages scroll inside a fixed viewport. */
export function Preview({ src, title, viewport = 'desktop', full = false, focusable = false, className }: { src: string; title: string; viewport?: Viewport; full?: boolean; focusable?: boolean; className?: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [box, setBox] = useState({ scale: 1, height: 288, left: 0, docH: full ? HEIGHTS[viewport] : 900 });
  const w = WIDTHS[viewport];

  const layout = useCallback(() => {
    const el = stage.current, f = frame.current;
    if (!el) return;
    const avail = el.clientWidth, scale = Math.min(1, avail / w);
    let docH = full ? HEIGHTS[viewport] : 900, measured = full;
    if (!full) {
      try { const b = f?.contentDocument?.body; if (b && f?.contentDocument?.readyState === 'complete' && b.childElementCount) { docH = Math.min(Math.max(Math.ceil(b.getBoundingClientRect().height), 120), 4000); measured = true; } } catch {}
    }
    setBox({ scale, docH, height: measured ? Math.ceil(docH * scale) : 288, left: Math.max(0, (avail - w * scale) / 2) });
  }, [w, full, viewport]);

  useEffect(() => {
    layout();
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(layout);
    ro.observe(el);
    const t = setTimeout(layout, 400);
    return () => { ro.disconnect(); clearTimeout(t); };
  }, [layout, src]);

  return (
    <div ref={stage} className={cn('relative overflow-hidden rounded-lg bg-white transition-[height] duration-300', className)} style={{ height: box.height }}>
      <iframe ref={frame} src={src} title={title} loading="lazy" tabIndex={focusable ? 0 : -1}
        onLoad={() => { layout(); setTimeout(layout, 900); }}
        className="absolute top-0 origin-top-left border-0 bg-white"
        style={{ width: w, height: box.docH, left: box.left, transform: `scale(${box.scale})` }} />
    </div>
  );
}
