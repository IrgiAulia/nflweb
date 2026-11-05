import 'server-only';
import { google } from '@/lib/env';

export type AppsScriptAction = 'ping' | 'saveRegistration' | 'sendVerificationEmail' | 'sendDecisionEmail';

interface Envelope<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

/**
 * Memanggil Web App Apps Script (…/exec). Secret dikirim di body karena Apps Script tidak
 * dapat membaca header kustom. Apps Script membalas dengan redirect 302 → fetch mengikuti sebagai GET.
 */
export async function callAppsScript<T = unknown>(action: AppsScriptAction, payload: unknown, timeoutMs = 45_000): Promise<T> {
  const cfg = google();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(cfg.appsScriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ secret: cfg.appsScriptSecret, action, payload }),
      redirect: 'follow',
      signal: ctrl.signal,
      cache: 'no-store',
    });
    const text = await res.text();
    let body: Envelope<T>;
    try {
      body = JSON.parse(text) as Envelope<T>;
    } catch {
      throw new Error(`Apps Script membalas non-JSON (HTTP ${res.status}). Periksa deployment: akses "Anyone" dan URL /exec.`);
    }
    if (!body.ok) throw new Error(body.error || 'Apps Script menolak permintaan');
    return body.data as T;
  } finally {
    clearTimeout(timer);
  }
}
