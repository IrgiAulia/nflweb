import { describe, expect, it } from 'vitest';
import { FILE_KINDS, FILE_RULES, extensionFor, formatBytes, sniffMime } from '@/lib/registration/files';

const bytes = (...b: number[]) => new Uint8Array(b);

describe('sniffMime (tidak percaya Content-Type klien)', () => {
  it('mengenali PDF, PNG, JPEG, WebP dari byte awal', () => {
    expect(sniffMime(bytes(0x25, 0x50, 0x44, 0x46, 0x2d, 0x31))).toBe('application/pdf');
    expect(sniffMime(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe('image/png');
    expect(sniffMime(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe('image/jpeg');
    expect(sniffMime(bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50))).toBe('image/webp');
  });
  it('menolak berkas lain (mis. skrip/HTML/EXE yang disamarkan)', () => {
    expect(sniffMime(new TextEncoder().encode('<script>alert(1)</script>'))).toBeNull();
    expect(sniffMime(bytes(0x4d, 0x5a, 0x90, 0x00))).toBeNull();
    expect(sniffMime(bytes())).toBeNull();
  });
});

describe('aturan berkas', () => {
  it('batas ukuran sesuai PRD', () => {
    expect(FILE_RULES.essay.maxBytes).toBe(2 * 1024 * 1024);
    expect(FILE_RULES.innovation.maxBytes).toBe(2 * 1024 * 1024);
    expect(FILE_RULES.cv.maxBytes).toBe(1.5 * 1024 * 1024);
    expect(FILE_RULES.twibbon.maxBytes).toBe(2 * 1024 * 1024);
    expect(FILE_RULES.payment.maxBytes).toBe(2 * 1024 * 1024);
  });
  it('lima berkas wajib; kedua esai & CV hanya PDF, twibbon hanya gambar, bukti pembayaran gambar atau PDF', () => {
    expect(FILE_KINDS).toEqual(['essay', 'innovation', 'cv', 'twibbon', 'payment']);
    expect(FILE_RULES.essay.mimes).toEqual(['application/pdf']);
    expect(FILE_RULES.innovation.mimes).toEqual(['application/pdf']);
    expect(FILE_RULES.cv.mimes).toEqual(['application/pdf']);
    expect(FILE_RULES.twibbon.mimes).toEqual(['image/jpeg', 'image/png', 'image/webp']);
    expect([...FILE_RULES.payment.mimes].sort()).toEqual(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);
  });
  it('ekstensi dan format ukuran', () => {
    expect(extensionFor('image/jpeg')).toBe('jpg');
    expect(extensionFor('application/x-unknown')).toBe('bin');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2 KB');
    expect(formatBytes(1.5 * 1024 * 1024)).toBe('1.5 MB');
  });
});
