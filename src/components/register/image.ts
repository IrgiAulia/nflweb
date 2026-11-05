/** Kompres gambar di sisi klien agar muat batas unggahan (terutama tangkapan layar dari ponsel). */
export async function compressImage(file: File, maxBytes: number, maxDim = 1600): Promise<File> {
  if (!file.type.startsWith('image/') || file.size <= Math.min(maxBytes, 900 * 1024)) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const q of [0.84, 0.72, 0.6]) {
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', q));
      if (blob && blob.size < file.size) {
        const out = new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
        if (out.size <= maxBytes) return out;
      }
    }
  } catch {
    /* gunakan berkas asli bila peramban tidak mendukung */
  }
  return file;
}
