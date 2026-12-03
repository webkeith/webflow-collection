import type { Metadata } from 'next';
import { PageBuilder } from '@/components/page-builder';

export const metadata: Metadata = { title: 'Page builder' };

export default function PageBuilderPage() {
  return <PageBuilder />;
}
