import Link from 'next/link';
import { ArrowRightIcon } from 'lucide-react';
import { PageHeader } from '@/components/app-shell';
import { Badge } from '@/components/ui/badge';
import { library } from '@/lib/library';

export default function TemplatesPage() {
  return (
    <>
      <PageHeader title="Templates" meta={`${library.templates.length} templates, ${library.blocks.filter((b) => !b.global).length} sections`}>
        <p>Each template is one page, from navigation to footer, that you copy in a single paste. Its sections are also available one by one from the dropdown. Every block follows Finsweet Client-First naming and pastes into the Webflow Designer.</p>
      </PageHeader>
      <ul className="grid gap-x-6 gap-y-10 px-5 pb-16 sm:grid-cols-2 sm:px-8 lg:px-10 2xl:grid-cols-3">
        {library.templates.map((t) => (
          <li key={t.slug}>
            <Link href={`/templates/${t.slug}`} className="group block rounded-xl">
              <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-stage ring-1 ring-border transition-shadow group-hover:shadow-lg">
                <iframe src={`/preview/full/${t.slug}.static.html`} title="" aria-hidden="true" tabIndex={-1} loading="lazy" className="pointer-events-none absolute top-0 left-0 h-[250%] w-[250%] origin-top-left scale-[0.4] border-0 bg-white" />
              </div>
              <div className="mt-3 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold">{t.name}</h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">{t.pageIds.length}-section page{t.blockIds.length > t.pageIds.length ? `, ${t.blockIds.length} blocks` : ''}. {t.fontNames.replace(/\s*\(.*\)/, '')}.</p>
                </div>
                <Badge variant={t.kind === 'Complete page' ? 'accent' : 'outline'} className="mt-1">{t.kind}</Badge>
              </div>
              <span className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-accent-foreground">Open template<ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" /></span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
