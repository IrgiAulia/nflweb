import { MotionProvider } from '@/components/motion/MotionProvider';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <MotionProvider>
      <a className="skip-link" href="#konten">
        Lewati ke konten utama
      </a>
      <SiteHeader />
      <main id="konten">{children}</main>
      <SiteFooter />
    </MotionProvider>
  );
}
