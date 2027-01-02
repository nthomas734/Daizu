import type { Viewport } from 'next';
import { Tonight } from '@/components/tonight/Tonight';
export const viewport: Viewport = {
  themeColor: '#1a2a3f',
  viewportFit: 'cover',
  width: 'device-width',
  initialScale: 1,
};
export default function Page() {
  return <Tonight />;
}
