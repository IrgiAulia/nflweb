import type { Metadata, Viewport } from 'next';
import './globals.css';
import './sections.css';
import './forms.css';
import { heroFont, poppins } from './fonts';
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
  themeColor: '#043c2c',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${poppins.variable} ${heroFont.variable}`} suppressHydrationWarning>
      <head>
        {/* GitHub Pages tidak bisa mengirim header HTTP, jadi CSP dipasang lewat <meta> (frame-ancestors tidak berlaku di meta). Dilewati saat `next dev`. */}
        {CSP && <meta httpEquiv="Content-Security-Policy" content={CSP} />}
        {/* Tandai JS aktif sebelum paint agar animasi awal tidak berkedip dan konten tetap terlihat tanpa JS. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
