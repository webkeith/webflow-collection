'use client';
import { toast } from 'sonner';
import { PageHeader } from '@/components/app-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { writeClipboard } from '@/lib/actions';
import { library } from '@/lib/library';
import { getState, setState, useStore } from '@/lib/store';

export function ImagesView() {
  const urls = useStore((s) => s.urls);
  const hydrated = useStore((s) => s.hydrated);
  const set = library.images.filter((i) => urls[i.key]).length;
  const save = (key: string, value: string) => {
    const next = { ...getState().urls };
    if (value.trim()) next[key] = value.trim(); else delete next[key];
    setState({ urls: next });
    toast.success('Image URL saved.');
  };
  return (
    <>
      <PageHeader title="Images" meta={set ? `${set} of ${library.images.length} image URLs set.` : 'No image URLs set yet. Copied blocks point at this site’s files.'}>
        <p>Upload each file from the repository’s <code className="font-mono text-sm">images/</code> folder to Webflow Assets, copy its URL and paste it here. Copied blocks then use your hosted images. URLs are saved in this browser.</p>
      </PageHeader>
      <ul className="px-5 pb-16 sm:px-8 lg:px-10">
        {library.images.map((img) => {
          const state = img.key === 'placeholder' ? 'Reusable placeholder' : img.ready ? 'Ready' : 'Using placeholder until the file is added';
          return (
            <li key={img.key} className="grid gap-x-6 gap-y-3 border-t py-6 first:border-t-0 sm:grid-cols-[12rem_minmax(0,1fr)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.path} alt="" loading="lazy" className="aspect-video w-full rounded-lg bg-stage object-cover" />
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{img.key}</span>
                  {img.ratio && <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{img.ratio}</code>}
                  <Badge variant={img.ready ? 'accent' : 'warn'}>{state}</Badge>
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{img.use}. File <code className="font-mono text-xs">{img.file}</code>{img.size ? `, ${img.size}` : ''}.</p>
                <label htmlFor={`url-${img.key}`} className="mt-3 block text-[0.8125rem] font-medium">Webflow asset URL</label>
                <Input id={`url-${img.key}`} key={hydrated ? 'h' : 's'} type="url" defaultValue={urls[img.key] ?? ''} placeholder={`https://cdn.prod.website-files.com/…/${img.file}`} autoComplete="off" className="mt-1 max-w-2xl"
                  onBlur={(e) => { if (e.target.value.trim() !== (getState().urls[img.key] ?? '')) save(img.key, e.target.value); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
                {img.prompt && (
                  <details className="mt-3 text-sm">
                    <summary className="w-fit text-muted-foreground hover:text-foreground">Generation prompt</summary>
                    <p className="mt-2 max-w-2xl text-muted-foreground">{img.prompt}</p>
                    <Button variant="link" className="mt-1" onClick={() => (writeClipboard('text/plain', img.prompt) ? toast.success('Prompt copied.') : toast.error('Copy blocked.'))}>Copy prompt</Button>
                  </details>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
