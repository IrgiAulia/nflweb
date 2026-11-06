import { Suspense } from 'react';
import { LoginForm } from '@/components/panitia/LoginForm';

export const metadata = { title: 'Masuk' };

export default function LoginPage() {
  return (
    <div className="pt-login">
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
