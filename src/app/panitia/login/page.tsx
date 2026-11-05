import { LoginForm } from '@/components/panitia/LoginForm';

export const metadata = { title: 'Masuk' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  // Hanya izinkan tujuan internal di bawah /panitia (cegah open redirect).
  const safeNext = typeof next === 'string' && /^\/panitia(\/[A-Za-z0-9_-]*)?$/.test(next) ? next : '/panitia';
  return (
    <div className="pt-login">
      <LoginForm next={safeNext} />
    </div>
  );
}
