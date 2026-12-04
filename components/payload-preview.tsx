'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { WfPayload } from '@/engine/types';
import { withImages } from '@/lib/actions';
import { payloadDoc } from '@/lib/render';
import { cn } from '@/lib/utils';

const WIDTH = 1440;

/**
 * A preview drawn from the clipboard payload itself, for components pasted from outside the library.
 * Text is editable in place. The frame is sandboxed without scripts, so code inside pasted embeds never runs.
 */
export function PayloadPreview({ data, title, onText, className }: { data: WfPayload; title: string; onText: (nodeId: string, value: string) => void; className?: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  // Built once per mount: rebuilding on every keystroke would reload the frame and drop the caret.
  const [doc] = useState(() => payloadDoc(data, true, withImages));
  const [box, setBox] = useState({ scale: 1, height: 288, left: 0, docH: 900 });
  const save = useRef(onText);
  save.current = onText;

  const layout = useCallback(() => {
    const el = stage.current, body = frame.current?.contentDocument?.body;
    if (!el) return;
    const avail = el.clientWidth, scale = Math.min(1, avail / WIDTH);
    const docH = body?.childElementCount ? Math.min(Math.max(Math.ceil(body.getBoundingClientRect().height), 80), 6000) : 900;
    setBox({ scale, docH, height: Math.ceil(docH * scale), left: Math.max(0, (avail - WIDTH * scale) / 2) });
  }, []);

  const wire = useCallback(() => {
    const d = frame.current?.contentDocument;
    if (!d) return;
    d.addEventListener('input', (e) => {
      const el = (e.target as Element | null)?.closest?.('[data-wf-text]');
      if (el) { save.current(el.getAttribute('data-wf-text')!, el.textContent ?? ''); layout(); }
    });
    d.addEventListener('keydown', (e) => {
      const el = (e.target as Element | null)?.closest?.('[data-wf-text]') as HTMLElement | null;
      if (el && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); el.blur(); }
    });
    // Links and buttons in a preview must not navigate away; clicking their text edits it instead.
    d.addEventListener('click', (e) => { if ((e.target as Element | null)?.closest?.('a, button, [type="submit"]')) e.preventDefault(); }, true);
    d.addEventListener('submit', (e) => e.preventDefault(), true);
    for (const img of Array.from(d.images)) if (!img.complete) img.addEventListener('load', layout, { once: true });
    layout();
  }, [layout]);

  useEffect(() => {
    layout();
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(layout);
    ro.observe(el);
    return () => ro.disconnect();
  }, [layout]);

  return (
    <div ref={stage} className={cn('relative overflow-hidden rounded-lg bg-white transition-[height] duration-300', className)} style={{ height: box.height }}>
      <iframe ref={frame} srcDoc={doc} title={title} sandbox="allow-same-origin" onLoad={() => { wire(); setTimeout(layout, 600); }}
        className="absolute top-0 origin-top-left border-0 bg-white"
        style={{ width: WIDTH, height: box.docH, left: box.left, transform: `scale(${box.scale})` }} />
    </div>
  );
}
