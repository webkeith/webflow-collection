'use client';
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { forWebflow, isCopying, pasteClip, pasteExternal, setClip, sourceText } from '@/lib/actions';
import { readWebflowClip } from '@/lib/render';
import { blockById } from '@/lib/library';
import { modeLabel } from '@/lib/payload';
import { getState, hydrate, loadBlock, modeOf, peekBlock } from '@/lib/store';

const editable = (t: EventTarget | null) => t instanceof Element && !!t.closest('input, textarea, select, [contenteditable="true"]');

/** Loads saved state and wires Ctrl/Cmd + C and V to the selected block and the Page builder. */
export function Providers({ children }: { children: React.ReactNode }) {
  const pathname = usePathname(), router = useRouter();
  useEffect(() => { hydrate(); }, []);
  useEffect(() => {
    const onCopy = (e: ClipboardEvent) => {
      if (isCopying() || editable(e.target) || String(window.getSelection())) return;
      const s = getState();
      let text: string, src: string | null, name: string, tpl: string, mode;
      const item = pathname === '/page-builder' ? s.page.find((it) => it.uid === s.pageSel) : undefined;
      if (item) {
        text = JSON.stringify(item.data); src = item.src; name = item.name; tpl = item.tpl; mode = item.mode;
      } else if (s.selected && blockById.has(s.selected) && pathname !== '/page-builder') {
        const info = blockById.get(s.selected)!, data = peekBlock(s.selected);
        if (!data) { void loadBlock(s.selected); return; }
        mode = info.global ? ('interactive' as const) : modeOf(s, s.selected);
        text = sourceText(data, mode); src = s.selected; name = info.name; tpl = info.tplName;
      } else return;
      const clip = setClip(text, src, name, tpl, mode);
      e.clipboardData?.setData('application/json', clip.sent);
      e.preventDefault();
      toast.success(`Copied ${name} (${modeLabel(mode)}). Paste in the Page builder or the Webflow Designer.`);
    };
    const onPaste = (e: ClipboardEvent) => {
      if (editable(e.target)) return;
      const dt = e.clipboardData;
      const sys = dt?.getData('application/json') || dt?.getData('text/plain') || '';
      const { clip } = getState();
      const own = !!clip && (!sys || sys === clip.sent || sys === forWebflow(clip.text));
      if (pathname !== '/page-builder') {
        // Elsewhere in the app, only a Webflow component copied outside the library is picked up; any other paste is left alone.
        if (own || !readWebflowClip(dt).ok) return;
        e.preventDefault();
        if (pasteExternal(dt, true)) toast.message('Added to the end of your page.', { action: { label: 'Open Page builder', onClick: () => router.push('/page-builder') } });
        return;
      }
      e.preventDefault();
      if (own) return pasteClip();
      if (sys || dt?.types?.length) return void pasteExternal(dt);
      pasteClip();
    };
    document.addEventListener('copy', onCopy);
    document.addEventListener('paste', onPaste);
    return () => { document.removeEventListener('copy', onCopy); document.removeEventListener('paste', onPaste); };
  }, [pathname, router]);
  return <>{children}<Toaster /></>;
}
