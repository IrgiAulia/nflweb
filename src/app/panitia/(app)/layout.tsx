import Link from 'next/link';
import { redirect } from 'next/navigation';
import { LogoutButton } from '@/components/panitia/LogoutButton';
import { getSession } from '@/lib/auth/guard';

export const dynamic = 'force-dynamic';

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect('/panitia/login');
  return (
    <>
      <header className="pt-header">
        <div className="pt-header-inner">
          <Link href="/panitia" className="pt-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-nfl.png" alt="Nusantara Future Leaders" width={120} height={36} />
            <span>Portal Panitia</span>
          </Link>
          <div className="pt-user">
            <span>
              {session.name} <em>{session.role}</em>
            </span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="pt-main">{children}</main>
    </>
  );
}
