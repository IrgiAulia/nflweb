import Link from 'next/link';
import { footerNav, registerHref, site } from '@/content/site';

export function SiteFooter() {
  const wa = `https://wa.me/${site.phone.replace(/\D/g, '')}`;
  return (
    <footer className="site-footer">
      <div className="footer-main section-container">
        <div className="footer-brand">
          <Link href="/" aria-label="Kembali ke beranda">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-nfl.png" width={503} height={153} alt="Nusantara Future Leaders" />
          </Link>
          <p>
            Berakar pada daerah,
            <br />
            bergerak untuk Indonesia.
          </p>
        </div>
        <div className="footer-links">
          <h3>Jelajahi</h3>
          {footerNav.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
          <Link href={registerHref}>Daftar</Link>
        </div>
        <div className="footer-links footer-contact">
          <h3>Terhubung</h3>
          <a href={site.websiteUrl} target="_blank" rel="noopener noreferrer">
            Website · www.nflugm.id <span>↗</span>
          </a>
          <a href={site.instagramUrl} target="_blank" rel="noopener noreferrer">
            Instagram · @nfl.ugm <span>↗</span>
          </a>
          <a href={`mailto:${site.email}`}>
            {site.email} <span>↗</span>
          </a>
          <a href={wa} target="_blank" rel="noopener noreferrer">
            Contact: {site.phoneDisplay} <span>↗</span>
          </a>
        </div>
        <div className="footer-note">
          <span className="footer-star">✳</span>
          <p>
            Ruang tumbuh bagi
            <br />
            pemimpin masa depan.
          </p>
          <span className="footer-year">NFL · 2026</span>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="section-container">
          <span>© 2026 Nusantara Future Leaders</span>
          <span>{site.organizer}</span>
          <a href="#beranda">Kembali ke atas ↑</a>
        </div>
      </div>
    </footer>
  );
}
