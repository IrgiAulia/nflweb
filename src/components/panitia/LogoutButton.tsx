'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="pt-btn"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch('/api/panitia/logout', { method: 'POST' }).catch(() => undefined);
        router.replace('/panitia/login');
        router.refresh();
      }}
    >
      Keluar
    </button>
  );
}
