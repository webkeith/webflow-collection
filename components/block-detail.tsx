'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronLeftIcon, ChevronRightIcon, CopyIcon, XIcon } from 'lucide-react';
import { ModeToggle, Preview, ViewportToggle, type Viewport } from '@/components/preview';
import { previewSrc } from '@/lib/library';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { addToPage, copyBlock, copyBlockForIx3, copyHtml, copyIx3, downloadJson, setMode } from '@/lib/actions';
import { plural } from '@/lib/payload';
import { loadBlock, modeOf, setState, useStore } from '@/lib/store';
import type { BlockInfo } from '@/lib/types';

/** The full preview of one block: what you get when you paste it, with its copy actions. */
export function BlockDetail({ block, list, onShow }: { block: BlockInfo | null; list: BlockInfo[]; onShow: (id: string | null) => void }) {
  const mode = useStore((s) => (block ? modeOf(s, block.id) : 'interactive'));
  const [viewport, setViewport] = useState<Viewport>('desktop');
  const index = block ? list.findIndex((b) => b.id === block.id) : -1;
  useEffect(() => { if (block) { setState({ selected: block.id }); void loadBlock(block.id); } else setState({ selected: null }); }, [block]);

  return (
    <Dialog open={!!block} onOpenChange={(open) => { if (!open) onShow(null); }}>
      {block && (
        <DialogContent aria-describedby="block-desc" onOpenAutoFocus={(e) => e.preventDefault()}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-3 sm:px-5">
            <div className="mr-auto min-w-0">
              <p className="text-[0.8125rem] text-muted-foreground">{block.category}, {block.tplName} style</p>
              <DialogTitle className="truncate text-lg font-semibold">{block.name}</DialogTitle>
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" aria-label="Previous block" disabled={index <= 0} onClick={() => onShow(list[index - 1].id)}><ChevronLeftIcon /></Button>
              <span className="min-w-14 text-center text-xs tabular-nums text-muted-foreground">{index + 1} of {list.length}</span>
              <Button variant="ghost" size="icon" aria-label="Next block" disabled={index < 0 || index >= list.length - 1} onClick={() => onShow(list[index + 1].id)}><ChevronRightIcon /></Button>
            </div>
            <DialogClose asChild><Button variant="ghost" size="icon" aria-label="Close preview"><XIcon /></Button></DialogClose>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2.5 sm:px-5">
            {!block.global && <ModeToggle value={mode} onChange={(m) => setMode(block.id, m)} />}
            {!block.global && <ViewportToggle value={viewport} onChange={setViewport} />}
            <div className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-2">
              {!block.global && <Button variant="link" onClick={() => addToPage(block.id)}>Add to page</Button>}
              {!block.global && <Button variant="link" onClick={() => copyHtml(block.id)}>Copy HTML</Button>}
              <Button variant="link" onClick={() => downloadJson(block.id)}>Download JSON</Button>
              {!block.global && <Button variant="link" asChild><Link href={`/templates/${block.slug}?block=${block.key}`}>Open in template</Link></Button>}
              <Button onClick={() => copyBlock(block.id)}><CopyIcon />Copy to Webflow</Button>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="bg-stage p-3 sm:p-5">
              {block.global
                ? <p className="rounded-lg bg-card px-5 py-8 text-sm text-muted-foreground">No visual output. Adds <code className="font-mono text-xs">page-wrapper</code> &gt; <code className="font-mono text-xs">global-styles</code> (embed) + <code className="font-mono text-xs">main-wrapper</code>. Paste it once per project before any {block.tplName} block.</p>
                : <Preview key={block.id + mode} src={previewSrc(block.id, mode)} title={`${block.name} preview`} viewport={viewport} focusable className="mx-auto shadow-sm" />}
            </div>
            <div className="max-w-3xl px-4 py-6 sm:px-5">
              <DialogDescription id="block-desc" className="text-[0.9375rem] leading-relaxed text-muted-foreground">{block.desc}</DialogDescription>
              {!block.global && <p className="mt-2 text-sm text-muted-foreground">{mode === 'static' ? 'Static: no scripts, interactions or motion.' : `${block.includes}.`}</p>}
              <h3 className="mt-5 text-sm font-semibold">What gets pasted</h3>
              <p className="mt-1 text-sm text-muted-foreground">{plural(block.nodes, 'element')}, {plural(block.styles, 'class')}{block.triggers ? `, ${plural(block.triggers, 'interaction trigger')}` : ''}.</p>
              {block.ixDocs.length > 0 && (
                <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                  {block.ixDocs.map(([title, trigger, note]) => <li key={title}><span className="font-medium text-foreground">{trigger}</span>{note ? `. ${note}` : ''}</li>)}
                </ul>
              )}
              {block.unsupported.map((u) => <p key={u} className="mt-2 text-sm text-destructive">Not generated: {u}</p>)}
              {block.ix3 > 0 && (
                <div className="mt-5 rounded-lg border bg-card p-4" data-ix3>
                  <h3 className="text-sm font-semibold">Webflow Interactions with GSAP</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Webflow&rsquo;s newer interactions live on the site, not in a paste. Paste the block without classic interactions, then give the definitions to an AI agent connected to the Webflow MCP. {plural(block.ix3, 'interaction')} for this block.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={() => copyBlockForIx3(block.id)}>1. Copy block without classic</Button>
                    <Button variant="outline" size="sm" onClick={() => copyIx3(block.id)}>2. Copy interaction definitions</Button>
                  </div>
                  {block.ix3Skipped.map((s) => <p key={s} className="mt-2 text-sm text-muted-foreground">Stays classic: {s}</p>)}
                </div>
              )}
              <p className="mt-3 flex flex-wrap gap-1.5">{block.classes.map((c) => <code key={c} className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{c}</code>)}</p>
            </div>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
