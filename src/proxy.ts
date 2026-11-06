import { NextResponse, type NextRequest } from 'next/server';
import { readSessionToken, sessionCookieName } from '@/lib/auth/session';

/**
 * Gerbang portal panitia: semua /panitia/* dan /api/panitia/* wajib sesi valid,
 * kecuali halaman dan endpoint login. Setiap route handler tetap memeriksa ulang (defense in depth).
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isLogin = pathname === '/panitia/login' || pathname === '/api/panitia/login';
  const session = await readSessionToken(req.cookies.get(sessionCookieName())?.value);

  if (pathname.startsWith('/api/')) {
    if (isLogin || session) return withPrivateHeaders(NextResponse.next());
    return NextResponse.json({ error: 'Tidak terautentikasi' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }

  if (pathname === '/panitia/login') {
    if (session) return NextResponse.redirect(new URL('/panitia', req.url));
    return withPrivateHeaders(NextResponse.next());
  }

  if (!session) {
    const url = new URL('/panitia/login', req.url);
    if (pathname !== '/panitia') url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }
  return withPrivateHeaders(NextResponse.next());
}

function withPrivateHeaders(res: NextResponse) {
  res.headers.set('Cache-Control', 'private, no-store');
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
}

export const config = {
  matcher: ['/panitia/:path*', '/api/panitia/:path*'],
};
