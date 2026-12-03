import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TemplateView } from '@/components/template-view';
import { library, templateBySlug } from '@/lib/library';

export const dynamicParams = false;
export const generateStaticParams = () => library.templates.map((t) => ({ slug: t.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const t = templateBySlug.get((await params).slug);
  return { title: t ? `${t.name} template` : 'Template' };
}

export default async function TemplatePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!templateBySlug.has(slug)) notFound();
  return <Suspense><TemplateView slug={slug} /></Suspense>;
}
