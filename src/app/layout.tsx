import type { Metadata, Viewport } from 'next';
import './globals.css';
import './extras.css';
import { site } from '@/content/site';
import { CSP } from '@/lib/csp';
import { SITE_URL } from '@/lib/client/config';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${site.name} ${site.year}`, template: `%s · NFL ${site.year}` },
  description: site.description,
  applicationName: site.name,
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    siteName: `${site.name} ${site.year}`,
    title: `${site.name} ${site.year}`,
    description: site.description,
    images: [{ url: '/logo-nfl.png', width: 503, height: 153, alt: site.name }],
  },
  twitter: { card: 'summary', title: `${site.name} ${site.year}`, description: site.description },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#07543b',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        {/* GitHub Pages tidak bisa mengirim header HTTP, jadi CSP dipasang lewat <meta> (frame-ancestors tidak berlaku di meta). Dilewati saat `next dev`. */}
        {CSP && <meta httpEquiv="Content-Security-Policy" content={CSP} />}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Graduate&family=Manrope:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        {/* Tandai JS aktif sebelum paint agar animasi awal tidak berkedip dan konten tetap terlihat tanpa JS. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
