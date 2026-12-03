import { Suspense } from 'react';
import type { Metadata } from 'next';
import { BlockBrowser } from '@/components/block-browser';

export const metadata: Metadata = { title: 'Blocks' };

export default function BlocksPage() {
  return <Suspense><BlockBrowser /></Suspense>;
}
