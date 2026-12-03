'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { forWebflow, writeClipboard } from '@/lib/actions';
import { library } from '@/lib/library';
import { analyseCopy, type CalibLine } from '@/lib/payload';
import { setState, useStore } from '@/lib/store';

const LINE = { ok: 'text-accent-foreground', diff: 'text-destructive', info: 'text-muted-foreground' } as const;
const BOX = 'mt-3 min-h-16 rounded-lg border border-dashed border-input bg-card px-4 py-3 text-sm text-muted-foreground empty:before:content-[attr(data-placeholder)]';
const tests = new Map<string, string>();

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="border-t py-8 first:border-t-0 first:pt-0">
      <h2 className="text-lg font-semibold">{n}. {title}</h2>
      <div className="mt-2 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

export function ChecksView() {
  const calib = useStore((s) => s.calib);
  const [inspect, setInspect] = useState('Waiting for a paste…');
  const [results, setResults] = useState<Record<string, string>>({});
  const [lines, setLines] = useState<CalibLine[]>([]);
  const [captured, setCaptured] = useState<string | null>(null);

  const onInspect = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const types = Array.from(e.clipboardData.types || []);
    const json = e.clipboardData.getData('application/json');
    if (!json) return setInspect(`No Webflow data on the clipboard (types: ${types.join(', ') || 'none'}). The browser blocked the copy.`);
    try {
      const d = JSON.parse(json);
      setInspect(`OK: Webflow data found: ${d.payload.nodes.length} elements, ${d.payload.styles.length} classes, ${(d.payload.ix2 && d.payload.ix2.events.length) || 0} interaction triggers.`);
    } catch (err) { setInspect(`Clipboard has data but it is not valid JSON: ${(err as Error).message}`); }
  };
  const copyTest = async (key: string) => {
    const cached = tests.has(key);
    const text = tests.get(key) ?? String(await (await fetch(`/data/tests/${key}.json`)).text());
    tests.set(key, text);
    const ok = writeClipboard('application/json', forWebflow(text));
    setResults((r) => ({ ...r, [key]: ok ? 'Copied. Paste in Webflow' : cached ? 'Copy blocked' : 'Ready. Press again' }));
    if (ok) toast.success('Copied. Paste in the Webflow Designer.');
  };
  const onCalibrate = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const json = e.clipboardData.getData('application/json') || e.clipboardData.getData('text/plain');
    try {
      const d = JSON.parse(json);
      if (d.type !== '@webflow/XscpData') throw new Error('not Webflow data');
      const r = analyseCopy(d);
      setCaptured(json);
      setLines(r.lines);
      if (r.result) setState({ calib: r.result });
    } catch (err) { setLines([{ kind: 'diff', text: `That paste was not copied from the Webflow Designer (${(err as Error).message}).` }]); }
  };
  const shown = lines.length ? lines : calib ? [{ kind: calib.targetIdFormat === 'prefixed' ? 'diff' : 'ok', text: `Calibration saved: interaction targets use the ${calib.targetIdFormat === 'prefixed' ? '"pageId|elementId"' : 'element id'} format.` } as CalibLine] : [];

  return (
    <>
      <PageHeader title="Paste checks" meta="Use these when a paste into Webflow does not behave as expected." />
      <div className="px-5 pb-16 sm:px-8 lg:px-10">
        <Step n={1} title="Check the clipboard">
          <p>Press any <strong>Copy to Webflow</strong>, click the box below and press Ctrl/Cmd + V. It confirms whether the clipboard holds Webflow data.</p>
          <div className={BOX} tabIndex={0} role="textbox" aria-label="Paste here to check the clipboard" contentEditable suppressContentEditableWarning onPaste={onInspect} data-inspector />
          <p className="mt-2 text-sm" aria-live="polite" data-inspector-out>{inspect}</p>
        </Step>
        <Step n={2} title="Test in Webflow">
          <p>If the data is there but Webflow pastes nothing, paste each test into an empty page and note which appear.</p>
          <ul className="mt-4 space-y-2">
            {library.tests.map((t) => (
              <li key={t.key} className="flex flex-wrap items-center gap-3 text-sm">
                <Button variant="outline" size="sm" className="w-14" onClick={() => copyTest(t.key)} data-test={t.key}>{t.key.toUpperCase()}</Button>
                <span className="text-foreground">{t.name}</span>
                <span className="text-accent-foreground" aria-live="polite">{results[t.key]}</span>
              </li>
            ))}
          </ul>
        </Step>
        <Step n={3} title="Calibrate interactions from a real Webflow copy">
          <p>Webflow doesn’t document how interactions are stored on the clipboard. In the Designer, select any element that has a classic <strong>Mouse hover</strong> interaction set on its class (and, ideally, a combo class), press Ctrl/Cmd + C, then click the box below and press Ctrl/Cmd + V. The library compares Webflow’s real data with what it generates and adapts future copies.</p>
          <div className={BOX} tabIndex={0} role="textbox" aria-label="Paste a copied Webflow element here to calibrate" contentEditable suppressContentEditableWarning onPaste={onCalibrate} data-calibrate />
          <ul className="mt-3 space-y-1 text-sm" aria-live="polite" data-calib-report>{shown.map((l) => <li key={l.text} className={LINE[l.kind]}>{l.text}</li>)}</ul>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            {captured && <Button variant="outline" size="sm" onClick={() => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([captured], { type: 'application/json' })); a.download = 'webflow-ix2-sample.json'; a.click(); }}>Download captured sample</Button>}
            {calib && <Button variant="link" onClick={() => { setState({ calib: null }); setLines([]); toast.success('Calibration reset.'); }}>Reset calibration</Button>}
          </div>
        </Step>
      </div>
    </>
  );
}
