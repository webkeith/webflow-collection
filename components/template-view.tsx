'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeftIcon, ChevronRightIcon, CopyIcon } from 'lucide-react';
import { ModeToggle, Preview, ViewportToggle, type Viewport } from '@/components/preview';
import { fullSrc, previewSrc } from '@/lib/library';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from '@/components/ui/select';
import { addToPage, copyBlock, copyFullIx3, copyFullPage, copyHtml, downloadJson, openFullInPage, preloadFull, setFullMode, setMode } from '@/lib/actions';
import { blockById, templateBySlug } from '@/lib/library';
import { plural } from '@/lib/payload';
import { fullModeOf, loadBlock, modeOf, setState, useStore } from '@/lib/store';

export function TemplateView({ slug }: { slug: string }) {
  const tpl = templateBySlug.get(slug)!;
  const router = useRouter(), pathname = usePathname(), params = useSearchParams();
  const blocks = useMemo(() => tpl.pageIds.map((id) => blockById.get(id)!), [tpl]);
  const extra = useMemo(() => tpl.blockIds.filter((id) => !tpl.pageIds.includes(id)).map((id) => blockById.get(id)!), [tpl]);
  const current = [...blocks, ...extra].find((b) => b.key === params.get('block')) ?? null;
  const [viewport, setViewport] = useState<Viewport>('desktop');
  const [ready, setReady] = useState(false);
  const fullMode = useStore((s) => fullModeOf(s, slug));
  const blockMode = useStore((s) => (current ? modeOf(s, current.id) : 'interactive'));
  const mode = current ? blockMode : fullMode;
  const index = current ? blocks.indexOf(current) : -1;

  const show = (key: string) => router.replace(key === 'full' ? pathname : `${pathname}?block=${key}`, { scroll: false });
  useEffect(() => { setReady(false); void preloadFull(slug).then(() => setReady(true)); }, [slug]);
  useEffect(() => { if (current) { setState({ selected: current.id }); void loadBlock(current.id); } else setState({ selected: null }); }, [current]);

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="px-5 pt-8 sm:px-8 lg:px-10 lg:pt-10">
        <Link href="/templates" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ChevronLeftIcon className="size-4" />Templates</Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">{tpl.name}</h1>
          <Badge variant={tpl.kind === 'Complete page' ? 'accent' : 'outline'}>{tpl.kind}</Badge>
        </div>
        <p className="mt-2 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          A {tpl.pageIds.length}-section page{extra.length ? `, plus ${extra.length} more blocks` : ''}. Fonts: {tpl.fontNames}.
          {tpl.missing.length > 0 && ` No ${tpl.missing.join(' or ')} of its own: add one from another template.`}
        </p>
      </div>

      <div className="sticky top-[53px] z-20 mt-6 border-y bg-background/95 px-5 py-2.5 backdrop-blur sm:px-8 lg:top-0 lg:px-10">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-1">
            <Select value={current?.key ?? 'full'} onValueChange={show}>
              <SelectTrigger className="w-[min(19rem,70vw)]" aria-label="Show the full page or one section"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="full">Full page ({tpl.pageIds.length} sections)</SelectItem>
                <SelectGroup>
                  <SelectSeparator />
                  <SelectLabel>Sections in this page</SelectLabel>
                  {blocks.map((b) => <SelectItem key={b.key} value={b.key}>{b.name}</SelectItem>)}
                </SelectGroup>
                {extra.length > 0 && (
                  <SelectGroup>
                    <SelectSeparator />
                    <SelectLabel>More blocks in this template</SelectLabel>
                    {extra.map((b) => <SelectItem key={b.key} value={b.key}>{b.name}</SelectItem>)}
                  </SelectGroup>
                )}
              </SelectContent>
            </Select>
            <Button variant="ghost" size="icon" aria-label="Previous section" disabled={index < 0} onClick={() => show(index === 0 ? 'full' : blocks[index - 1].key)}><ChevronLeftIcon /></Button>
            <Button variant="ghost" size="icon" aria-label="Next section" disabled={index >= blocks.length - 1} onClick={() => show(blocks[index + 1].key)}><ChevronRightIcon /></Button>
          </div>
          <ModeToggle value={mode} onChange={(m) => (current ? setMode(current.id, m) : setFullMode(slug, m))} />
          <ViewportToggle value={viewport} onChange={setViewport} />
          <div className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-2">
            {current ? (
              <>
                <Button variant="link" onClick={() => addToPage(current.id)}>Add to page</Button>
                <Button variant="link" onClick={() => copyHtml(current.id)}>Copy HTML</Button>
                <Button variant="link" onClick={() => downloadJson(current.id)}>Download JSON</Button>
                <Button onClick={() => copyBlock(current.id)}><CopyIcon />Copy to Webflow</Button>
              </>
            ) : (
              <>
                <Button variant="link" onClick={() => copyBlock(tpl.globalId)}>Copy Global styles</Button>
                <Button variant="link" onClick={() => openFullInPage(slug).then(() => router.push('/page-builder'))}>Edit in Page builder</Button>
                <Button variant="link" onClick={() => copyFullIx3(slug)}>Copy GSAP interactions</Button>
                <Button onClick={() => copyFullPage(slug)} disabled={!ready}><CopyIcon />{ready ? 'Copy full page' : 'Loading sections…'}</Button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 bg-stage px-3 py-3 sm:px-5 sm:py-5 lg:px-8">
        {current
          ? <Preview key={current.id + mode} src={previewSrc(current.id, mode)} title={`${current.name} preview`} viewport={viewport} focusable className="mx-auto shadow-sm" />
          : <Preview key={slug + mode} src={fullSrc(slug, mode)} title={`${tpl.name} full page preview`} viewport={viewport} full focusable className="mx-auto shadow-sm" />}
      </div>

      <div className="px-5 py-8 sm:px-8 lg:px-10">
        {current ? (
          <div className="max-w-3xl">
            <p className="text-[0.8125rem] text-muted-foreground">{current.category}, {index >= 0 ? `section ${index + 1} of ${blocks.length} in the page` : 'extra block, not part of the full page'}</p>
            <h2 className="mt-1 text-xl font-semibold">{current.name}</h2>
            <p className="mt-1 text-[0.9375rem] leading-relaxed text-muted-foreground">{current.desc}</p>
            <p className="mt-2 text-sm text-muted-foreground">{mode === 'static' ? 'Static: no scripts, interactions or motion.' : `${current.includes}.`}</p>
            <p className="mt-4 text-sm text-muted-foreground">{plural(current.nodes, 'element')}, {plural(current.styles, 'class')}{current.triggers ? `, ${plural(current.triggers, 'interaction trigger')}` : ''}.</p>
            {current.ixDocs.length > 0 && (
              <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                {current.ixDocs.map(([title, trigger, note]) => <li key={title}><span className="font-medium text-foreground">{trigger}</span>{note ? `. ${note}` : ''}</li>)}
              </ul>
            )}
            {current.unsupported.map((u) => <p key={u} className="mt-2 text-sm text-destructive">Not generated: {u}</p>)}
            <p className="mt-3 flex flex-wrap gap-1.5">{current.classes.map((c) => <code key={c} className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{c}</code>)}</p>
          </div>
        ) : (
          <>
            <h2 className="text-xl font-semibold">Sections in page order</h2>
            <p className="mt-1 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">The preview and <strong className="font-semibold text-foreground">Copy full page</strong> contain exactly these sections. Paste Global styles first, once per project, then the full page.</p>
            <ol className="mt-5 grid grid-cols-1 gap-x-8 sm:grid-cols-2 xl:grid-cols-3">
              {blocks.map((b, i) => (
                <li key={b.id} className="min-w-0 border-b">
                  <button type="button" onClick={() => { show(b.key); window.scrollTo({ top: 0 }); }} className="flex w-full items-baseline gap-3 py-2.5 text-left text-sm hover:text-accent-foreground">
                    <span className="w-6 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate font-medium">{b.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{b.category}</span>
                  </button>
                </li>
              ))}
            </ol>
            {extra.length > 0 && <p className="mt-5 text-sm text-muted-foreground">{extra.length} more blocks in this template are not part of the page. Find them in the dropdown above, or <Link href={`/?style=${slug}`} className="font-medium text-accent-foreground underline underline-offset-4">browse all {tpl.blockIds.length} blocks</Link>.</p>}
            {tpl.source && <p className="mt-6 max-w-3xl text-sm text-muted-foreground">{tpl.source}</p>}
          </>
        )}
      </div>
    </div>
  );
}
