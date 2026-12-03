'use client';
import { useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { SearchIcon } from 'lucide-react';
import { PageHeader } from '@/components/app-shell';
import { BlockDetail } from '@/components/block-detail';
import { previewSrc } from '@/components/preview';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { blockById, library } from '@/lib/library';
import { plural } from '@/lib/payload';
import type { BlockInfo } from '@/lib/types';

function BlockTile({ block, onOpen }: { block: BlockInfo; onOpen: () => void }) {
  return (
    <li>
      <button type="button" onClick={onOpen} data-block={block.id} className="group block w-full rounded-xl text-left">
        <span className="relative block aspect-[16/10] overflow-hidden rounded-xl bg-white ring-1 ring-border transition-shadow group-hover:shadow-lg group-hover:ring-ring/60">
          {block.global
            ? <span className="absolute inset-0 flex items-center justify-center bg-stage px-6 text-center text-sm text-muted-foreground">Global styles and page structure for {block.tplName} blocks</span>
            : <iframe src={previewSrc(block.id, 'static')} title="" aria-hidden="true" tabIndex={-1} loading="lazy" className="pointer-events-none absolute top-0 left-0 h-[400%] w-[400%] origin-top-left scale-25 border-0 bg-white" />}
        </span>
        <span className="mt-2.5 block font-semibold group-hover:text-accent-foreground">{block.name}</span>
        <span className="mt-0.5 block text-[0.8125rem] text-muted-foreground">{block.category}, {block.tplName} style</span>
      </button>
    </li>
  );
}

export function BlockBrowser() {
  const router = useRouter(), pathname = usePathname(), params = useSearchParams();
  const style = params.get('style') ?? '', cat = params.get('category') ?? '', q = params.get('q') ?? '';
  const open = blockById.get(params.get('block') ?? '') ?? null;
  const set = (key: string, value: string | null, push = false) => {
    const next = new URLSearchParams(params);
    if (value && value !== 'all') next.set(key, value); else next.delete(key);
    const url = next.toString() ? `${pathname}?${next}` : pathname;
    if (push) router.push(url, { scroll: false }); else router.replace(url, { scroll: false });
  };
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return library.blocks.filter((b) => (!style || b.slug === style) && (!cat || b.category === cat)
      && (!needle || `${b.name} ${b.desc} ${b.category} ${b.tplName} ${b.classes.join(' ')}`.toLowerCase().includes(needle)));
  }, [style, cat, q]);

  return (
    <>
      <PageHeader title={cat || 'All blocks'} meta={plural(list.length, 'block')}>
        <p>Click a block to preview it and copy it to Webflow. Each block belongs to a style; paste that style’s Global styles block once per project before its other blocks.</p>
      </PageHeader>
      <div className="sticky top-[53px] z-20 flex flex-wrap items-center gap-2 border-y bg-background/95 px-5 py-2.5 backdrop-blur sm:px-8 lg:top-0 lg:px-10">
        <Select value={style || 'all'} onValueChange={(v) => set('style', v)}>
          <SelectTrigger className="w-44" aria-label="Filter by style"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All styles</SelectItem>
            {library.templates.map((t) => <SelectItem key={t.slug} value={t.slug}>{t.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={cat || 'all'} onValueChange={(v) => set('category', v)}>
          <SelectTrigger className="w-48 lg:hidden" aria-label="Filter by category"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {library.categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="relative min-w-40 flex-1 sm:max-w-xs">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" defaultValue={q} onChange={(e) => set('q', e.target.value)} placeholder="Search names and classes" aria-label="Search blocks" className="pl-8" />
        </div>
      </div>
      <ul className="grid gap-x-6 gap-y-9 px-5 py-8 sm:grid-cols-2 sm:px-8 lg:px-10 xl:grid-cols-3">
        {list.map((b) => <BlockTile key={b.id} block={b} onOpen={() => set('block', b.id, true)} />)}
      </ul>
      {!list.length && <p className="px-5 pb-16 text-center text-muted-foreground">No blocks match these filters. Clear the search or choose another style or category.</p>}
      <BlockDetail block={open} list={list.some((b) => b.id === open?.id) ? list : open ? [open] : []} onShow={(id) => set('block', id)} />
    </>
  );
}
