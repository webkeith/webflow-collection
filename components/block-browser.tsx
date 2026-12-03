'use client';
import { useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { SearchIcon } from 'lucide-react';
import { PageHeader } from '@/components/app-shell';
import { BlockCard } from '@/components/block-card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { library } from '@/lib/library';
import { plural } from '@/lib/payload';

export function BlockBrowser() {
  const router = useRouter(), pathname = usePathname(), params = useSearchParams();
  const tpl = params.get('template') ?? '', cat = params.get('category') ?? '', q = params.get('q') ?? '';
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value && value !== 'all') next.set(key, value); else next.delete(key);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return library.blocks.filter((b) => (!tpl || b.slug === tpl) && (!cat || b.category === cat)
      && (!needle || `${b.name} ${b.desc} ${b.category} ${b.tplName} ${b.classes.join(' ')}`.toLowerCase().includes(needle)));
  }, [tpl, cat, q]);
  const counts = useMemo(() => new Map(library.categories.map((c) => [c, library.blocks.filter((b) => b.category === c && (!tpl || b.slug === tpl)).length])), [tpl]);

  return (
    <>
      <PageHeader title={cat || 'All blocks'} meta={plural(list.length, 'block')}>
        <p>Copy a block and paste it in the Webflow Designer. Click a block to select it, then Ctrl/Cmd + C also copies it. Paste a template’s Global styles block once per project before its sections.</p>
      </PageHeader>
      <div className="sticky top-[53px] z-20 flex flex-wrap items-center gap-2 border-y bg-background/95 px-5 py-2.5 backdrop-blur sm:px-8 lg:top-0 lg:px-10">
        <Select value={tpl || 'all'} onValueChange={(v) => set('template', v)}>
          <SelectTrigger className="w-44" aria-label="Filter by template"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All templates</SelectItem>
            {library.templates.map((t) => <SelectItem key={t.slug} value={t.slug}>{t.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={cat || 'all'} onValueChange={(v) => set('category', v)}>
          <SelectTrigger className="w-48" aria-label="Filter by category"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {library.categories.map((c) => <SelectItem key={c} value={c} disabled={!counts.get(c)}>{c} ({counts.get(c)})</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="relative min-w-40 flex-1 sm:max-w-xs">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" defaultValue={q} onChange={(e) => set('q', e.target.value)} placeholder="Search names and classes" aria-label="Search blocks" className="pl-8" />
        </div>
      </div>
      <div className="px-5 pb-16 pl-9 sm:px-8 sm:pl-12 lg:px-10 lg:pl-14">
        {list.map((b) => <BlockCard key={b.id} block={b} />)}
        {!list.length && <p className="py-16 text-center text-muted-foreground">No blocks match these filters. Clear the search or choose another template or category.</p>}
      </div>
    </>
  );
}
