import type { Metadata } from 'next';
import { ChecksView } from '@/components/checks-view';

export const metadata: Metadata = { title: 'Paste checks' };

export default function ChecksPage() {
  return <ChecksView />;
}
