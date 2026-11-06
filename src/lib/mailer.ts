import 'server-only';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { siteUrl, storageDriver } from '@/lib/env';
import { callAppsScript } from '@/lib/google/apps-script';
import type { Registration } from '@/lib/registration/types';
import { createVerifyToken } from '@/lib/tokens';

export type Decision = 'Lolos' | 'Cadangan' | 'Tidak Lolos';

export function verifyUrlFor(reg: Pick<Registration, 'id'>): string {
  return `${siteUrl()}/verifikasi?token=${encodeURIComponent(createVerifyToken(reg.id))}`;
}

/** Pengembangan: tulis email ke .data/outbox agar alur bisa dicoba tanpa Apps Script. */
async function writeOutbox(kind: string, reg: Registration, extra: Record<string, unknown>) {
  const dir = path.join(process.env.LOCAL_DATA_DIR || path.join(process.cwd(), '.data'), 'outbox');
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `${Date.now()}-${kind}-${reg.id}.json`);
  await writeFile(file, JSON.stringify({ to: reg.email, name: reg.fullName, kind, ...extra }, null, 2));
  if (process.env.NODE_ENV !== 'production') console.info(`[mail:local] ${kind} → ${reg.email} (${file})`);
}

export async function sendVerificationEmail(reg: Registration): Promise<void> {
  const verifyUrl = verifyUrlFor(reg);
  if (storageDriver() === 'google') {
    await callAppsScript('sendVerificationEmail', { to: reg.email, name: reg.fullName, registrationId: reg.id, verifyUrl });
  } else {
    await writeOutbox('verification', reg, { verifyUrl });
  }
}

export async function sendDecisionEmail(reg: Registration, decision: Decision): Promise<void> {
  if (storageDriver() === 'google') {
    await callAppsScript('sendDecisionEmail', { to: reg.email, name: reg.fullName, registrationId: reg.id, decision });
  } else {
    await writeOutbox('decision', reg, { decision });
  }
}
