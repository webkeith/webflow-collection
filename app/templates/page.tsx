import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/app-shell';
import { fullSrc } from '@/lib/library';
import { Badge } from '@/components/ui/badge';
import { library } from '@/lib/library';

export const metadata: Metadata = { title: 'Templates' };

export default function TemplatesPage() {
  return (
    <>
      <PageHeader title="Templates" meta={`${library.templates.length} templates`}>
        <p>Each template is one complete page that you open and copy in a single paste. Its sections are also available one by one, from the dropdown inside the template and in Blocks.</p>
      </PageHeader>
      <ul className="grid gap-x-6 gap-y-10 px-5 pb-16 sm:grid-cols-2 sm:px-8 lg:px-10 2xl:grid-cols-3">
        {library.templates.map((t) => (
          <li key={t.slug}>
            <Link href={`/templates/${t.slug}`} data-template={t.slug} className="group block rounded-xl">
              <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-stage ring-1 ring-border transition-shadow group-hover:shadow-lg">
                <iframe src={fullSrc(t.slug, 'static')} title="" aria-hidden="true" tabIndex={-1} loading="lazy" className="pointer-events-none absolute top-0 left-0 h-[250%] w-[250%] origin-top-left scale-[0.4] border-0 bg-white" />
              </div>
              <div className="mt-3 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold group-hover:text-accent-foreground">{t.name}</h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">{t.pageIds.length}-section page{t.blockIds.length > t.pageIds.length ? `, ${t.blockIds.length} blocks` : ''}. {t.fontNames.replace(/\s*\(.*\)/, '')}.</p>
                </div>
                <Badge variant={t.kind === 'Complete page' ? 'accent' : 'outline'} className="mt-1 shrink-0">{t.kind}</Badge>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
