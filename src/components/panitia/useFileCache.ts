'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { ApiFailure, getFile } from '@/lib/client/api';
import type { FileKind } from '@/lib/registration/files';

export interface FileState {
  status: 'loading' | 'ready' | 'error';
  url?: string;
  mime?: string;
  filename?: string;
  error?: string;
}

/** Berkas yang disimpan di memori (≤ ±2 MB each). Pindah-pindah pendaftar tidak mengunduh ulang berkas yang baru dilihat. */
const MAX_ENTRIES = 16;

function base64ToBlobUrl(base64: string, mime: string): string {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return URL.createObjectURL(new Blob([bytes], { type: mime }));
}

/** Penyimpanan kecil di luar React: urutan sisip Map = urutan pemakaian (LRU); URL blob dilepas saat tergusur. */
class FileStore {
  private map = new Map<string, FileState>();
  private listeners = new Set<() => void>();
  private version = 0;

  private key = (id: string, kind: FileKind) => `${id}:${kind}`;
  subscribe = (cb: () => void) => {
    this.listeners.add(cb);
    return () => void this.listeners.delete(cb);
  };
  getVersion = () => this.version;

  get(id: string, kind: FileKind): FileState | undefined {
    const k = this.key(id, kind);
    const v = this.map.get(k);
    if (v) {
      this.map.delete(k);
      this.map.set(k, v); // tandai baru dipakai
    }
    return v;
  }
  set(id: string, kind: FileKind, state: FileState) {
    const k = this.key(id, kind);
    this.map.delete(k);
    this.map.set(k, state);
    while (this.map.size > MAX_ENTRIES) {
      const oldest = this.map.keys().next().value as string;
      const old = this.map.get(oldest);
      if (old?.url) URL.revokeObjectURL(old.url);
      this.map.delete(oldest);
    }
    this.emit();
  }
  clear() {
    this.map.forEach((v) => v.url && URL.revokeObjectURL(v.url));
    this.map.clear();
  }
  private emit() {
    this.version += 1;
    this.listeners.forEach((l) => l());
  }
}

/**
 * Berkas pendaftar diambil sebagai base64 lewat Apps Script lalu ditampilkan dari blob: lokal (Drive pendaftar tidak dibuka publik).
 * `load` aman dipanggil berulang: berkas yang sedang dimuat atau sudah siap tidak diminta lagi; yang gagal dicoba ulang.
 */
export function useFileCache(session: string, handleAuthError: (err: unknown) => boolean) {
  const [store] = useState(() => new FileStore());
  useSyncExternalStore(store.subscribe, store.getVersion, store.getVersion);
  useEffect(() => () => store.clear(), [store]);

  const load = useCallback(
    async (id: string, kind: FileKind) => {
      const current = store.get(id, kind);
      if (current && current.status !== 'error') return;
      store.set(id, kind, { status: 'loading' });
      try {
        const file = await getFile(session, id, kind);
        store.set(id, kind, { status: 'ready', url: base64ToBlobUrl(file.base64, file.mime), mime: file.mime, filename: file.filename });
      } catch (err) {
        if (handleAuthError(err)) return;
        store.set(id, kind, { status: 'error', error: err instanceof ApiFailure ? err.message : 'Berkas gagal dimuat' });
      }
    },
    [store, session, handleAuthError],
  );

  return { get: (id: string, kind: FileKind) => store.get(id, kind), load };
}
