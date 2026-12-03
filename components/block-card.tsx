'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CopyIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ModeToggle, Preview, ViewportToggle, type Viewport } from '@/components/preview';
import { addToPage, copyBlock, copyHtml, downloadJson, setMode } from '@/lib/actions';
import { plural } from '@/lib/payload';
import { loadBlock, modeOf, setState, useStore } from '@/lib/store';
import type { BlockInfo } from '@/lib/types';
import { cn } from '@/lib/utils';

export const previewSrc = (id: string, mode: 'interactive' | 'static') => `/preview/${id}${mode === 'static' ? '.static' : ''}.html`;

export function BlockDetails({ block }: { block: BlockInfo }) {
  return (
    <details className="group text-sm">
      <summary className="w-fit rounded text-muted-foreground hover:text-foreground">{plural(block.nodes, 'element')}, {plural(block.styles, 'class')}{block.triggers ? `, ${plural(block.triggers, 'interaction trigger')}` : ''}</summary>
      <div className="mt-3 space-y-3">
        {block.ixDocs.length > 0 && (
          <ul className="space-y-1.5 text-muted-foreground">
            {block.ixDocs.map(([title, trigger, note]) => <li key={title}><span className="font-medium text-foreground">{trigger}</span>{note ? `. ${note}` : ''}</li>)}
          </ul>
        )}
        {block.unsupported.map((u) => <p key={u} className="text-destructive">Not generated: {u}</p>)}
        <p className="flex flex-wrap gap-1.5">{block.classes.map((c) => <code key={c} className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{c}</code>)}</p>
      </div>
    </details>
  );
}

export function BlockCard({ block }: { block: BlockInfo }) {
  const mode = useStore((s) => modeOf(s, block.id));
  const selected = useStore((s) => s.selected === block.id);
  const [viewport, setViewport] = useState<Viewport>('desktop');
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { void loadBlock(block.id); io.disconnect(); } }, { rootMargin: '600px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [block.id]);
  const select = (e: React.SyntheticEvent) => { if (!(e.target as Element).closest('button, a, summary, input, iframe')) setState({ selected: block.id }); };

  return (
    <article ref={ref} id={block.id} data-block={block.id} tabIndex={0} aria-labelledby={`t-${block.id}`} onClick={select} onFocus={(e) => { if (e.target === e.currentTarget) setState({ selected: block.id }); }}
      className={cn('relative scroll-mt-24 border-t py-8 outline-none first:border-t-0 first:pt-2', selected && 'before:absolute before:top-8 before:bottom-8 before:-left-4 before:w-[3px] before:rounded-full before:bg-primary first:before:top-2')}>
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <div className="max-w-2xl min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-[0.8125rem] text-muted-foreground">
            <span>{block.category}</span><span aria-hidden="true" className="size-1 rounded-full bg-border" /><Link href={`/templates/${block.slug}`} className="hover:text-foreground hover:underline">{block.tplName}</Link>
            {selected && <Badge variant="default">Selected</Badge>}
          </p>
          <h2 id={`t-${block.id}`} className={cn('mt-1 text-lg font-semibold', selected && 'text-accent-foreground')}>{block.name}</h2>
          <p className="mt-1 text-[0.9375rem] leading-relaxed text-muted-foreground">{block.desc}</p>
        </div>
        <div className="flex flex-col items-start gap-2.5 sm:items-end">
          <Button onClick={() => copyBlock(block.id)}><CopyIcon />Copy to Webflow</Button>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem]">
            {!block.global && <Button variant="link" onClick={() => addToPage(block.id)}>Add to page</Button>}
            {!block.global && <Button variant="link" onClick={() => copyHtml(block.id)}>Copy HTML</Button>}
            <Button variant="link" onClick={() => downloadJson(block.id)}>Download JSON</Button>
            {!block.global && <Button variant="link" asChild><Link href={`/templates/${block.slug}?block=${block.key}`}>Open in template</Link></Button>}
          </div>
        </div>
      </div>
      {block.global ? (
        <p className="mt-5 rounded-lg bg-stage px-5 py-6 text-sm text-muted-foreground">No visual output. Adds <code className="font-mono text-xs">page-wrapper</code> &gt; <code className="font-mono text-xs">global-styles</code> (embed) + <code className="font-mono text-xs">main-wrapper</code>.</p>
      ) : (
        <div className="mt-5 rounded-xl bg-stage p-2">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
            <div className="flex flex-wrap items-center gap-3">
              <ModeToggle value={mode} onChange={(m) => setMode(block.id, m)} label={`Interactions for ${block.name}`} />
              <span className="hidden text-xs text-muted-foreground sm:inline">{mode === 'static' ? 'No scripts, interactions or motion' : block.includes}</span>
            </div>
            <ViewportToggle value={viewport} onChange={setViewport} />
          </div>
          <Preview src={previewSrc(block.id, mode)} title={`${block.name} preview`} viewport={viewport} />
        </div>
      )}
      <div className="mt-3"><BlockDetails block={block} /></div>
    </article>
  );
}
