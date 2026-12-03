import { Suspense } from 'react';
import { BlockBrowser } from '@/components/block-browser';

export default function BlocksPage() {
  return <Suspense><BlockBrowser /></Suspense>;
}
