import 'server-only';
import { storageDriver } from '@/lib/env';
import { GoogleStore } from '@/lib/store/google';
import { LocalStore } from '@/lib/store/local';
import type { RegistrationStore } from '@/lib/store/types';

const globalForStore = globalThis as unknown as { __nflStore?: RegistrationStore; __nflStoreDriver?: string };

/** Satu instance per proses (menjaga cache pembacaan Sheets dan antrean tulis lokal). */
export function getStore(): RegistrationStore {
  const driver = storageDriver();
  if (!globalForStore.__nflStore || globalForStore.__nflStoreDriver !== driver) {
    globalForStore.__nflStore = driver === 'google' ? new GoogleStore() : new LocalStore();
    globalForStore.__nflStoreDriver = driver;
  }
  return globalForStore.__nflStore;
}
