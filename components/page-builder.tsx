'use client';
import { useRef } from 'react';
import Link from 'next/link';
import { ClipboardPasteIcon, CopyIcon } from 'lucide-react';
import { PageHeader } from '@/components/app-shell';
import { previewSrc } from '@/lib/library';
import { PayloadPreview } from '@/components/payload-preview';
import { ModeToggle, Preview } from '@/components/preview';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { clearPage, copyPage, downloadPage, editPageText, importPage, pageAction, pasteClip } from '@/lib/actions';
import { modeLabel, plural, reportText } from '@/lib/payload';
import { setState, useStore } from '@/lib/store';
import { cn } from '@/lib/utils';

const NOTE = { ok: 'text-accent-foreground', diff: 'text-destructive', info: 'text-muted-foreground' } as const;

export function PageBuilder() {
  const page = useStore((s) => s.page);
  const sel = useStore((s) => s.pageSel);
  const clip = useStore((s) => s.clip);
  const notes = useStore((s) => s.pageNotes);
  const file = useRef<HTMLInputElement>(null);

  return (
    <>
      <PageHeader title="Page builder" meta={plural(page.length, 'block')}>
        <p>Build a page from blocks, then copy it to Webflow as one paste.</p>
        <details className="mt-2">
          <summary className="w-fit font-medium text-accent-foreground">How it works</summary>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>In Blocks, open a block and press Ctrl/Cmd + C, or use <strong>Add to page</strong>.</li>
            <li>Here, press Ctrl/Cmd + V. The block lands after the selected one, or at the end.</li>
            <li>Ctrl/Cmd + V also takes a component copied in Webflow format from another component library or from the Webflow Designer. Its elements, text, classes and styles are kept, and its text can be edited here.</li>
            <li>Reorder, duplicate or switch each block between interactive and static.</li>
            <li><strong>Copy page to Webflow</strong> and paste in the Designer.</li>
          </ol>
          <p className="mt-2">Every paste gets new element and interaction ids, so a block can be used more than once. Classes, breakpoint styles and interactions are kept.</p>
        </details>
      </PageHeader>
      <div className="px-5 pb-16 sm:px-8 lg:px-10">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p className="text-sm text-muted-foreground" aria-live="polite" data-clip-status>
            {clip ? <>Last copied here: <strong className="font-semibold text-foreground">{clip.name}</strong>{clip.tpl ? `, ${clip.tpl}` : ''}, {modeLabel(clip.mode)}</> : 'Nothing copied yet. Open a block and copy it.'}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button onClick={pasteClip}><ClipboardPasteIcon />Paste block</Button>
            <Button variant="outline" onClick={copyPage}><CopyIcon />Copy page to Webflow</Button>
            <Button variant="link" onClick={downloadPage}>Download page</Button>
            <Button variant="link" onClick={() => file.current?.click()}>Import JSON</Button>
            <Button variant="destructive" onClick={clearPage}>Clear page</Button>
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) importPage(await f.text()); e.target.value = ''; }} />
          </div>
        </div>
        {notes.length > 0 && <ul className="mt-4 space-y-1 text-sm" aria-live="polite" data-page-report>{notes.map((n) => <li key={n.text} className={NOTE[n.kind]}>{n.text}</li>)}</ul>}

        <div className="mt-6 pl-4" data-page-list>
          {page.map((it, i) => {
            const selected = it.uid === sel;
            return (
              <article key={it.uid} data-uid={it.uid} tabIndex={0} aria-label={`Position ${i + 1}: ${it.name}`}
                onClick={(e) => { if (!(e.target as Element).closest('button, a, iframe')) setState({ pageSel: it.uid }); }}
                onFocus={(e) => { if (e.target === e.currentTarget) setState({ pageSel: it.uid }); }}
                className={cn('relative border-t py-7 outline-none first:border-t-0', selected && 'before:absolute before:top-7 before:bottom-7 before:-left-4 before:w-[3px] before:rounded-full before:bg-primary')}>
                <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-[0.8125rem] text-muted-foreground">Position {i + 1}{it.tpl ? `, ${it.tpl}` : ''}{selected && <Badge variant="default">Selected</Badge>}</p>
                    <h2 className={cn('mt-1 text-lg font-semibold', selected && 'text-accent-foreground')}>{it.name}</h2>
                    <p className={cn('mt-1 text-[0.8125rem]', it.report.skipped.length ? 'text-destructive' : 'text-muted-foreground')} data-result>Pasted: {reportText(it.report)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 text-[0.8125rem]">
                    <span title={it.src ? undefined : 'Fixed: this block was pasted from outside the library'}>
                      <ModeToggle value={it.mode} onChange={(m) => pageAction(it.uid, m)} disabled={!it.src} label={`Interactions for ${it.name}`} />
                    </span>
                    <span aria-hidden="true" className="h-4 w-px bg-border" />
                    <Button variant="link" disabled={i === 0} onClick={() => pageAction(it.uid, 'up')}>Move up</Button>
                    <Button variant="link" disabled={i === page.length - 1} onClick={() => pageAction(it.uid, 'down')}>Move down</Button>
                    <Button variant="link" onClick={() => pageAction(it.uid, 'dup')}>Duplicate</Button>
                    <Button variant="link" onClick={() => pageAction(it.uid, 'copy')}>Copy</Button>
                    <span aria-hidden="true" className="h-4 w-px bg-border" />
                    <Button variant="destructive" onClick={() => pageAction(it.uid, 'remove')}>Remove</Button>
                  </div>
                </div>
                <div className="mt-4 rounded-xl bg-stage p-2">
                  {it.src
                    ? <Preview key={it.src + it.mode} src={previewSrc(it.src, it.mode)} title={`${it.name} preview`} />
                    : <>
                        <PayloadPreview key={it.uid} data={it.data} title={`${it.name} preview`} onText={(id, v) => editPageText(it.uid, id, v)} />
                        <p className="px-2 pt-2 text-[0.8125rem] text-muted-foreground" data-edit-hint>Pasted from outside the library. Click any text to edit it; changes are saved and copied with the page.</p>
                      </>}
                </div>
              </article>
            );
          })}
        </div>
        {!page.length && (
          <div className="mt-8 rounded-xl border border-dashed px-6 py-14 text-center" data-page-empty>
            <p className="font-medium">No blocks yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Copy a block in <Link href="/" className="font-medium text-accent-foreground underline underline-offset-4">Blocks</Link>, then press Ctrl/Cmd + V here. Or start from a full <Link href="/templates" className="font-medium text-accent-foreground underline underline-offset-4">template</Link>.</p>
            <p className="mt-1 text-sm text-muted-foreground">A component copied for Webflow from another library can be pasted here too.</p>
          </div>
        )}
      </div>
    </>
  );
}
