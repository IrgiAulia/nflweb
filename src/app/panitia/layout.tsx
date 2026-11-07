import type { Metadata } from 'next';
import { ApiPreconnect } from '@/components/ApiPreconnect';
import './panitia.css';

export const metadata: Metadata = {
  title: { default: 'Portal Panitia', template: '%s · Portal Panitia NFL' },
  robots: { index: false, follow: false, nocache: true },
};

export default function PanitiaLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="pt-root">
      <ApiPreconnect />
      {children}
    </div>
  );
}
