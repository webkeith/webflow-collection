'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { forWebflow, isCopying, pasteClip, pasteInto, setClip, sourceText } from '@/lib/actions';
import { blockById } from '@/lib/library';
import { modeLabel } from '@/lib/payload';
import { getState, hydrate, loadBlock, modeOf, peekBlock } from '@/lib/store';

const editable = (t: EventTarget | null) => t instanceof Element && !!t.closest('input, textarea, select, [contenteditable="true"]');

/** Loads saved state and wires Ctrl/Cmd + C and V to the selected block and the Page builder. */
export function Providers({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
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
      if (pathname !== '/page-builder' || editable(e.target)) return;
      e.preventDefault();
      const sys = e.clipboardData?.getData('application/json') || e.clipboardData?.getData('text/plain') || '';
      const { clip } = getState();
      if (clip && (!sys || sys === clip.sent || sys === forWebflow(clip.text))) return pasteClip();
      if (sys) return void pasteInto(sys, null, 'Pasted block', '');
      pasteClip();
    };
    document.addEventListener('copy', onCopy);
    document.addEventListener('paste', onPaste);
    return () => { document.removeEventListener('copy', onCopy); document.removeEventListener('paste', onPaste); };
  }, [pathname]);
  return <>{children}<Toaster /></>;
}
