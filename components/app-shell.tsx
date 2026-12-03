'use client';
import { Suspense, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { BlocksIcon, CheckIcon, ClipboardCheckIcon, ImageIcon, LayersIcon, LeafIcon, MenuIcon, PanelsTopLeftIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { ThemeToggle } from '@/components/theme-toggle';
import { library } from '@/lib/library';
import { useStore } from '@/lib/store';
import { cn } from '@/lib/utils';

function NavLink({ href, active, children, onNavigate }: { href: string; active: boolean; children: React.ReactNode; onNavigate?: () => void }) {
  return (
    <Link href={href} onClick={onNavigate} aria-current={active ? 'page' : undefined}
      className={cn('flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground', active && 'bg-card text-foreground shadow-sm ring-1 ring-border hover:bg-card hover:text-foreground')}>
      {children}
    </Link>
  );
}
const Count = ({ children }: { children: React.ReactNode }) => <span className="ml-auto text-xs tabular-nums text-muted-foreground">{children}</span>;

function Nav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const pageCount = useStore((s) => s.page.length);
  const urlCount = useStore((s) => library.images.filter((i) => s.urls[i.key]).length);
  const cat = pathname === '/' ? params.get('category') ?? '' : null;
  const style = pathname === '/' ? params.get('style') ?? '' : '';
  const count = (c: string) => library.blocks.filter((b) => (!c || b.category === c) && (!style || b.slug === style)).length;
  const catHref = (c: string) => { const q = new URLSearchParams(); if (c) q.set('category', c); if (style) q.set('style', style); return q.toString() ? `/?${q}` : '/'; };
  return (
    <div className="flex min-h-full flex-col gap-6 p-4">
      <Link href="/" onClick={onNavigate} className="flex items-center gap-3 rounded-md px-1 py-1">
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground"><LeafIcon className="size-5" /></span>
        <span className="leading-tight"><span className="block text-[0.9375rem] font-semibold">Block library</span><span className="block text-xs text-muted-foreground">Sections for Webflow</span></span>
      </Link>
      <nav aria-label="Main" className="flex flex-col gap-0.5">
        <NavLink href="/" active={pathname === '/' && !cat} onNavigate={onNavigate}><BlocksIcon className="size-4" />Blocks<Count>{library.blocks.length}</Count></NavLink>
        <NavLink href="/templates" active={pathname === '/templates'} onNavigate={onNavigate}><PanelsTopLeftIcon className="size-4" />Templates<span className="ml-auto rounded-full bg-accent px-2 py-0.5 text-[0.6875rem] font-medium text-accent-foreground">Soon</span></NavLink>
        <NavLink href="/page-builder" active={pathname === '/page-builder'} onNavigate={onNavigate}><LayersIcon className="size-4" />Page builder<Count>{pageCount || ''}</Count></NavLink>
        <NavLink href="/images" active={pathname === '/images'} onNavigate={onNavigate}><ImageIcon className="size-4" />Images<Count>{urlCount}/{library.images.length}</Count></NavLink>
        <NavLink href="/checks" active={pathname === '/checks'} onNavigate={onNavigate}><ClipboardCheckIcon className="size-4" />Paste checks</NavLink>
      </nav>
      <nav aria-label="Block categories" className="flex flex-col gap-0.5">
        <p className="px-2.5 pb-1 text-xs font-semibold text-muted-foreground">Categories</p>
        {library.categories.map((c) => (
          <NavLink key={c} href={catHref(c)} active={cat === c} onNavigate={onNavigate}>{c}<Count>{count(c)}</Count></NavLink>
        ))}
      </nav>
      <div className="mt-auto flex flex-col gap-2">
        <Badge variant="accent" className="ml-1"><CheckIcon />Client-First supported</Badge>
        <ThemeToggle />
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground">Skip to content</a>
      <aside className="sticky top-0 hidden h-dvh overflow-y-auto border-r bg-muted/40 lg:block"><Suspense><Nav /></Suspense></aside>
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b bg-background/95 px-4 py-2.5 backdrop-blur lg:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger className="rounded-md p-2 hover:bg-accent" aria-label="Open menu"><MenuIcon className="size-5" /></SheetTrigger>
          <SheetContent><SheetTitle className="sr-only">Menu</SheetTitle><SheetDescription className="sr-only">Library navigation</SheetDescription><Suspense><Nav onNavigate={() => setOpen(false)} /></Suspense></SheetContent>
        </Sheet>
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold"><span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground"><LeafIcon className="size-4" /></span>Block library</Link>
      </header>
      <main id="main" className="min-w-0">{children}</main>
    </div>
  );
}

export function PageHeader({ title, meta, children, actions }: { title: string; meta?: React.ReactNode; children?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 px-5 pt-8 pb-6 sm:px-8 lg:px-10 lg:pt-10">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        {meta && <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">{meta}</p>}
        {children && <div className="mt-3 text-[0.9375rem] leading-relaxed text-muted-foreground">{children}</div>}
      </div>
      {actions}
    </div>
  );
}
