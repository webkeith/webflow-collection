import type { Metadata } from 'next';
import Link from 'next/link';
import { PanelsTopLeftIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Templates' };

export default function TemplatesPage() {
  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center px-6 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground"><PanelsTopLeftIcon className="size-7" /></span>
      <Badge variant="accent" className="mt-6">Coming soon</Badge>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">Templates</h1>
      <p className="mt-3 max-w-md text-[0.9375rem] leading-relaxed text-muted-foreground">Full-page templates, from navigation to footer in one paste, are on the way. Until then, every section is available as a block.</p>
      <Button asChild className="mt-6"><Link href="/">Browse blocks</Link></Button>
    </div>
  );
}
