/**
 * Uji e2e di Chromium terhadap build statis (out/) + Apps Script palsu (Code.gs asli di harness).
 *   npm run build   (dengan NEXT_PUBLIC_APPS_SCRIPT_URL=http://127.0.0.1:8787/exec)
 *   npm run e2e
 * Butuh paket `playwright` (di lingkungan ini sudah terpasang global) dan Node >= 22.18 (menjalankan harness .ts langsung).
 */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(ROOT, 'out');
const SITE = 'http://127.0.0.1:4173';
const MOCK = 'http://127.0.0.1:8787';
const SHOTS = process.env.SHOTS_DIR || '';
const TOKEN = 'panitia-token-0123456789abcdef';

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? '  ✓' : '  ✗'} ${name}${ok || !detail ? '' : `\n      ${detail}`}`);
}

// ───────── server statis ala GitHub Pages ─────────
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.json': 'application/json', '.woff2': 'font/woff2' };
function staticServer() {
  return http.createServer((req, res) => {
    const url = new URL(req.url, SITE);
    let p = decodeURIComponent(url.pathname);
    let file = path.join(OUT, p);
    if (!file.startsWith(OUT)) return res.writeHead(403).end();
    let stat = fs.existsSync(file) ? fs.statSync(file) : null;
    if (stat?.isDirectory()) {
      if (!p.endsWith('/')) return res.writeHead(301, { Location: p + '/' + url.search }).end();
      file = path.join(file, 'index.html');
      stat = fs.existsSync(file) ? fs.statSync(file) : null;
    }
    if (!stat) {
      res.writeHead(404, { 'Content-Type': MIME['.html'] });
      return res.end(fs.readFileSync(path.join(OUT, '404.html')));
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
}

const control = (p, body) => fetch(MOCK + p, { method: 'POST', body: JSON.stringify(body ?? {}) });
const state = () => fetch(MOCK + '/__state').then((r) => r.json());
const VIDEO = 'https://www.tiktok.com/@budi.s/video/7300000000000000000';
const FOLDER = 'https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz?usp=sharing';
const pdfBytes = (label) => Buffer.concat([Buffer.from(`%PDF-1.4\n1 0 obj<<>>endobj\n% ${label}\ntrailer<<>>\n%%EOF\n`), Buffer.alloc(500, 32)]);
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

async function main() {
  if (!fs.existsSync(path.join(OUT, 'index.html'))) throw new Error('out/ belum ada — jalankan npm run build lebih dulu');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nfl-e2e-'));
  const essayPath = path.join(tmp, 'esai-budi.pdf');
  const motivPath = path.join(tmp, 'motivation-letter-budi.pdf');
  const cvPath = path.join(tmp, 'cv-budi.pdf');
  const twPath = path.join(tmp, 'twibbon.png');
  const payPath = path.join(tmp, 'bukti-transfer.png');
  const wrongPath = path.join(tmp, 'bukan-pdf.png');
  fs.writeFileSync(essayPath, pdfBytes('esai'));
  fs.writeFileSync(motivPath, pdfBytes('motivation letter'));
  fs.writeFileSync(cvPath, pdfBytes('cv'));
  fs.writeFileSync(twPath, PNG);
  fs.writeFileSync(payPath, PNG);
  fs.writeFileSync(wrongPath, PNG);

  const mock = spawn(process.execPath, [path.join(__dirname, 'mock-apps-script.mjs')], { stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, NODE_NO_WARNINGS: '1' } });
  await new Promise((resolve, reject) => {
    mock.stdout.on('data', (d) => String(d).includes('mock Apps Script') && resolve());
    mock.on('exit', (c) => reject(new Error('mock berhenti: ' + c)));
    setTimeout(() => reject(new Error('mock tidak siap')), 15000);
  });
  const site = staticServer().listen(4173, '127.0.0.1');
  const browser = await chromium.launch();
  const consoleProblems = [];

  const newContext = async (opts = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
    await ctx.route('**/*', (route) => {
      const u = route.request().url();
      if (u.startsWith(SITE) || u.startsWith(MOCK) || u.startsWith('blob:') || u.startsWith('data:')) return route.continue();
      if (u.startsWith('https://fonts.googleapis.com')) return route.fulfill({ contentType: 'text/css', body: '' });
      return route.abort(); // jaringan luar dimatikan (foto Unsplash, font)
    });
    return ctx;
  };
  const watch = (page, label) => {
    page.on('pageerror', (e) => consoleProblems.push(`[${label}] pageerror: ${e.message}`));
    page.on('console', (m) => {
      const t = m.text();
      if (m.type() === 'error' && !/Failed to load resource|net::ERR_FAILED|ERR_BLOCKED/.test(t)) consoleProblems.push(`[${label}] ${t}`);
      if (/Content Security Policy|Refused to/.test(t)) consoleProblems.push(`[${label}] CSP: ${t}`);
    });
  };
  const shot = async (page, name) => {
    if (SHOTS) {
      fs.mkdirSync(SHOTS, { recursive: true });
      await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true });
    }
  };

  try {
    await control('/__reset');
    const ctx = await newContext();
    const page = await ctx.newPage();
    watch(page, 'publik');
    const videoRequests = [];
    page.on('request', (request) => request.url().endsWith('/teaser/nyong-kencot-colorful.mp4') && videoRequests.push(request.url()));
    const apiCalls = [];
    page.on('request', (r) => r.url().startsWith(MOCK + '/exec') && apiCalls.push({ method: r.method(), type: r.headers()['content-type'], preflight: r.method() === 'OPTIONS' }));

    console.log('\n[Halaman publik]');
    await page.goto(SITE + '/');
    await page.waitForSelector('.hero-title');
    check('beranda: tanpa pil/label dekoratif (pil status, chip hero, label kecil, ikon kartu isu, garis judul)',
      await page.locator('.status-pill, .hero-chip, .section-kicker, .issue-symbol, .scholarship-icon, .hero-tile.is-stat i').count() === 0
      && await page.evaluate(() => getComputedStyle(document.querySelector('.about-heading .h2'), '::after').content === 'none'));
    check('beranda: kartu isu tetap menampilkan lima isu bernomor', await page.locator('.issue-card').count() === 5 && /01/.test(await page.textContent('.issue-card')));
    check('beranda: semua foto dokumentasi (4 foto hero, galeri, kartu program) berlabel "NFL 2025" dan tidak ada sisa "foto ilustrasi"',
      await page.locator('.hero-tile .photo-tag').count() === 4 && (await page.locator('.hero-tile .photo-tag').allTextContents()).every((t) => t === 'NFL 2025')
      && /^NFL 2025$/.test(await page.textContent('.gallery-stage .photo-tag')) && /NFL 2025/.test(await page.textContent('.program-badge'))
      && !/foto ilustrasi/i.test(await page.content()) && !/NFL Camp · 2026/.test(await page.textContent('.program-frame')));
    check('beranda: video teaser baru dimuat setelah pengguna memutarnya',
      await page.locator('.teaser-video').getAttribute('preload') === 'none' && videoRequests.length === 0);
    const iconLinks = await page.$$eval('link[rel~="icon"], link[rel="apple-touch-icon"]', (els) => els.map((e) => e.getAttribute('href')));
    check('beranda: favicon (ico, png, apple-touch-icon) terpasang dan semuanya dapat dimuat',
      iconLinks.length >= 3 && (await Promise.all(iconLinks.map(async (h) => (await ctx.request.get(new URL(h, SITE).href)).status()))).every((s) => s === 200), JSON.stringify(iconLinks));
    await shot(page, 'beranda');

    await page.goto(SITE + '/galeri/');
    const galleryImage = page.locator('.photo-gallery-card img').first();
    await galleryImage.waitFor({ state: 'visible' });
    const day1GallerySrc = await galleryImage.getAttribute('src');
    await page.locator('.photo-gallery-tab').nth(1).click();
    await page.waitForFunction(() => new URL(location.href).searchParams.get('album') === 'day-2');
    const day2GallerySrc = await galleryImage.getAttribute('src');
    await page.reload();
    await galleryImage.waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.querySelector('.photo-gallery-tab[aria-current="true"]')?.textContent === 'Hari ke-2');
    check('galeri: album Hari ke-2 tetap terpilih setelah refresh dan Hari ke-1 menghapus pilihan dari URL',
      day2GallerySrc !== day1GallerySrc
      && new URL(page.url()).searchParams.get('album') === 'day-2'
      && await galleryImage.getAttribute('src') === day2GallerySrc
      && await page.locator('.photo-gallery-tab').nth(1).getAttribute('aria-current') === 'true');
    await page.locator('.photo-gallery-tab').nth(0).click();
    await page.waitForFunction(() => !new URL(location.href).searchParams.has('album'));
    check('galeri: memilih Hari ke-1 kembali ke album awal dan menghapus parameter album',
      new URL(page.url()).searchParams.has('album') === false
      && await galleryImage.getAttribute('src') === day1GallerySrc);

    const gallerySrc = await galleryImage.getAttribute('src');
    const originalDownload = await page.locator('.photo-gallery-card a[download]').first().getAttribute('href');
    await page.locator('button[aria-label^="Perbesar foto"]').first().click();
    check('galeri: tampilan dan lightbox memakai WebP ringan, unduhan tetap memakai foto asli',
      gallerySrc?.includes('/optimized/') === true
      && await page.locator('.photo-gallery-lightbox-image img').getAttribute('src') === gallerySrc
      && originalDownload?.endsWith('.jpg') === true && !originalDownload.includes('/optimized/'));

    await page.goto(SITE + '/nfl-2026');
    check('/nfl-2026 (tanpa slash) dialihkan ke /nfl-2026/ seperti GitHub Pages', page.url() === SITE + '/nfl-2026/');
    await page.waitForSelector('form[aria-label="Formulir pendaftaran NFL 2026"]');
    check('formulir tampil setelah status dimuat', true);
    check('permintaan ke Apps Script: POST text/plain (tanpa preflight CORS)', apiCalls.length > 0 && apiCalls.every((c) => c.method === 'POST' && /^text\/plain/.test(c.type || '') && !c.preflight), JSON.stringify(apiCalls));

    console.log('\n[Pendaftaran]');
    await control('/__advance', { ms: 60_000 }); // lewati jeda minimal pengisian 10 dtk
    const f = (id, v) => page.fill('#' + id, v);
    await f('fullName', 'Budi Santoso');
    await f('email', 'budi@example.com');
    await f('whatsapp', '0812-3456-7890');
    await f('schoolName', 'SMA Negeri 1 Makassar');
    await page.selectOption('#grade', 'XII');
    await f('orgName', 'OSIS');
    await f('orgPosition', 'Ketua Umum');
    check('formulir mengikuti Google Form: tanpa Instagram/provinsi/kota/masa jabatan; ada tautan video TikTok, tautan Drive pemberkasan, dan 8 berkas',
      await page.locator('textarea').count() === 0 && await page.locator('input[type="file"]').count() === 8 && await page.locator('#videoUrl').count() === 1 && await page.locator('#folderUrl').count() === 1
      && await page.locator('#instagram, #province, #city, #orgTerm, input[name="innovation"]').count() === 0);
    check('label biaya pendaftaran Rp150.001 tampil pada formulir', /Rp150\.001/.test(await page.textContent('body')));
    check('formulir memuat rekening pembayaran (Bank Mandiri, 1370016308617, a.n. WELLA APRILLIANA PUTRI) dan berkas Motivation Letter',
      /Bank Mandiri/.test(await page.textContent('.pay-box')) && /1370016308617/.test(await page.textContent('.pay-box')) && /WELLA APRILLIANA PUTRI/.test(await page.textContent('.pay-box'))
      && /Motivation Letter/.test(await page.textContent('#motivation-label')));
    check('esai (PDF) hanya menerima PDF; bukti pembayaran menerima gambar atau PDF',
      /pdf/.test(await page.getAttribute('input[name="essay"]', 'accept')) && !/image/.test(await page.getAttribute('input[name="essay"]', 'accept'))
      && /image\/png/.test(await page.getAttribute('input[name="payment"]', 'accept')) && /pdf/.test(await page.getAttribute('input[name="payment"]', 'accept')));
    await shot(page, 'formulir-berkas');
    await page.setInputFiles('input[name="essay"]', wrongPath);
    await page.waitForSelector('#essay-err');
    check('validasi klien: PNG dipilih sebagai esai ditolak ("Esai harus berupa file PDF")', /Esai harus berupa file PDF/.test(await page.textContent('#essay-err')));
    await page.setInputFiles('input[name="essay"]', essayPath);
    await page.setInputFiles('input[name="cv"]', cvPath);
    await page.setInputFiles('input[name="motivation"]', motivPath);
    for (const kind of ['twibbon', 'followIg', 'followTiktok', 'repost']) await page.setInputFiles(`input[name="${kind}"]`, twPath);
    await f('videoUrl', 'bukan tautan');
    await f('folderUrl', FOLDER);
    await page.check('input[name="consent"]');
    await page.click('button[type="submit"]');
    await page.waitForSelector('#payment-err');
    check('validasi klien: bukti pembayaran wajib diunggah (tanpa memanggil server)', /Bukti pembayaran wajib diunggah/.test(await page.textContent('#payment-err')) && (await state()).rows.length === 0);
    check('validasi klien: tautan video yang bukan URL ditolak', /URL/.test(await page.textContent('#videoUrl-err')));
    await page.setInputFiles('input[name="payment"]', payPath);
    await f('videoUrl', VIDEO);
    await page.click('button[type="submit"]');
    await page.waitForSelector('dialog.success-dialog[open]', { timeout: 30000 });
    const successId = (await page.textContent('.success-id')).replace('ID:', '').trim();
    check('pendaftaran sukses: modal menampilkan ID NFL26-XXXXXX', /^NFL26-[A-Z2-9]{6}$/.test(successId), successId);
    check('modal sukses memuat tautan grup WhatsApp dari server', await page.locator('dialog a[href^="https://chat.whatsapp.com"]').count() === 1);
    await shot(page, 'pendaftaran-sukses');
    let st = await state();
    check('baris tersimpan di sheet dengan status "Menunggu Review"', st.rows.length === 1 && st.rows[0].status === 'Menunggu Review' && st.rows[0].whatsapp === '6281234567890', JSON.stringify(st.rows[0]));
    check('tidak ada email verifikasi yang dikirim', st.outbox.length === 0);
    check('delapan berkas tersimpan (tautan Drive tercatat), tautan video dan Drive pemberkasan disimpan, ukuran jaket kosong (opsional)',
      ['essayUrl', 'cvUrl', 'motivationUrl', 'twibbonUrl', 'followIgUrl', 'followTiktokUrl', 'repostUrl', 'paymentUrl'].every((k) => /drive\.google\.com/.test(st.rows[0][k])) && st.rows[0].videoUrl === VIDEO && st.rows[0].folderUrl === FOLDER && st.rows[0].jacketSize === '', JSON.stringify(st.rows[0]));
    check('draf lokal dibersihkan setelah sukses', await page.evaluate(() => !localStorage.getItem('nfl-2026-draft-v2')));
    await page.click('dialog button:has-text("Tutup")');

    console.log('\n[Portal panitia]');
    await page.goto(SITE + '/panitia/');
    await page.waitForURL(/\/panitia\/login\/\?next=/);
    check('tanpa sesi, /panitia/ dialihkan ke login', true);
    await page.fill('input[name="token"]', 'token-salah');
    await page.click('button:has-text("Masuk")');
    await page.waitForSelector('.pt-error');
    check('token salah ditolak', /Token tidak valid/.test(await page.textContent('.pt-error')));
    await page.fill('input[name="token"]', TOKEN);
    await page.fill('input[name="name"]', 'Rina');
    await page.click('button:has-text("Masuk")');
    await page.waitForSelector('.pt-list .pt-item');
    check('login sukses → ruang kurasi (nama reviewer tampil di header)', /Rina/.test(await page.textContent('.pt-user')));
    check('sidebar kiri menampilkan pendaftar beserta status seleksinya', /Budi Santoso/.test(await page.textContent('.pt-list')) && /Menunggu Review/.test(await page.textContent('.pt-list .pt-item .pt-badge')));
    check('badge live aktif', /Live/.test(await page.textContent('.live-badge')));
    check('sesi tersimpan di sessionStorage, bukan localStorage/cookie', await page.evaluate(() => !!sessionStorage.getItem('nfl-panitia-session-v1') && !localStorage.getItem('nfl-panitia-session-v1') && document.cookie === ''));
    await shot(page, 'panitia-dashboard');

    // Pendaftar pertama terbuka otomatis; mengklik item memperbarui alamat tanpa memuat ulang halaman.
    await page.click('.pt-list .pt-item');
    await page.waitForURL(/\/panitia\/\?id=NFL26-/);
    await page.waitForFunction(() => document.querySelector('iframe.pt-viewer')?.getAttribute('src')?.startsWith('blob:'));
    check('review: esai (PDF) terbuka lebih dulu sebagai blob lokal di iframe', /Esai/.test(await page.textContent('.pt-tabs [aria-selected="true"]')));
    const videoHref = await page.getAttribute('a:has-text("Buka video")', 'href');
    check('review: tautan video TikTok tampil dan dibuka di tab baru', videoHref === VIDEO && (await page.getAttribute('a:has-text("Buka video")', 'target')) === '_blank');
    check('review: tautan Drive pemberkasan pendaftar tampil', (await page.getAttribute('a:has-text("Drive pemberkasan")', 'href')) === FOLDER);
    await page.click('.pt-tabs button:has-text("CV")');
    await page.waitForFunction(() => /CV/.test(document.querySelector('iframe.pt-viewer')?.getAttribute('title') || ''));
    check('review: CV dimuat sebagai blob lokal di iframe', true);
    await page.click('.pt-tabs button:has-text("Motivation Letter")');
    await page.waitForFunction(() => /Motivation Letter/.test(document.querySelector('iframe.pt-viewer')?.getAttribute('title') || ''));
    check('review: Motivation Letter (PDF) dimuat sebagai blob lokal di iframe', true);
    for (const [tab, alt] of [['Twibbon', /twibbon/], ['Follow IG', /Instagram/], ['Follow TikTok', /TikTok/], ['Repost', /repost/]]) {
      await page.click(`.pt-tabs button:has-text("${tab}")`);
      await page.waitForFunction((src) => new RegExp(src, 'i').test(document.querySelector('img.pt-image')?.getAttribute('alt') || '') && document.querySelector('img.pt-image')?.naturalWidth > 0, alt.source);
      check(`review: gambar ${tab} tampil dari blob`, true);
    }
    await page.click('.pt-tabs button:has-text("Bukti Bayar")');
    await page.waitForFunction(() => /pembayaran/.test(document.querySelector('img.pt-image')?.getAttribute('alt') || '') && document.querySelector('img.pt-image')?.naturalWidth > 0);
    check('review: bukti pembayaran tampil dari blob', true);
    const groups = page.locator('.pt-score');
    check('skala penilaian 1–10 (sepuluh tombol per kriteria)', await groups.nth(0).locator('.pt-score-row button').count() === 10 && /30/.test(await page.textContent('.pt-total')));
    await groups.nth(0).locator('button', { hasText: /^8$/ }).click();
    await groups.nth(1).locator('button', { hasText: /^10$/ }).click();
    await groups.nth(2).locator('button', { hasText: /^6$/ }).click();
    check('total skor dihitung langsung di UI (8+10+6 = 24 dari 30)', /24/.test(await page.textContent('.pt-total strong')));
    await page.selectOption('.pt-score-form select', 'Lolos');
    await page.fill('.pt-score-form textarea', 'Kandidat kuat');
    await page.click('button:has-text("Simpan ke Spreadsheet")');
    await page.waitForSelector('.pt-toast:has-text("Tersimpan")');
    st = await state();
    check('penilaian tersimpan di sheet (skor, total, status, reviewer)', st.rows[0].totalScore === 24 && st.rows[0].scoreLeadership === 10 && st.rows[0].status === 'Lolos' && st.rows[0].reviewedBy === 'Rina' && st.rows[0].notes === 'Kandidat kuat', JSON.stringify(st.rows[0]));
    await shot(page, 'panitia-review');

    // Dua reviewer: konflik penyimpanan
    const ctx2 = await newContext();
    const p2 = await ctx2.newPage();
    watch(p2, 'reviewer2');
    await p2.goto(SITE + '/panitia/login/');
    await p2.fill('input[name="token"]', TOKEN);
    await p2.fill('input[name="name"]', 'Dewi');
    await p2.click('button:has-text("Masuk")');
    await p2.waitForSelector('.pt-item');
    await p2.click('.pt-item');
    await p2.waitForSelector('.pt-score');
    await page.locator('.pt-score').nth(0).locator('button', { hasText: /^2$/ }).click(); // reviewer 1 mengedit (belum disimpan)
    await p2.locator('.pt-score').nth(1).locator('button', { hasText: /^1$/ }).click();
    await p2.click('button:has-text("Simpan ke Spreadsheet")');
    await p2.waitForSelector('.pt-toast:has-text("Tersimpan")');
    await page.click('button:has-text("Simpan ke Spreadsheet")');
    await page.waitForSelector('.pt-banner.is-error');
    check('dua reviewer: penyimpanan basi memunculkan banner konflik (data Dewi tidak tertimpa)', /Konflik penyimpanan/.test(await page.textContent('.pt-banner.is-error')) && (await state()).rows[0].scoreLeadership === 1);
    await shot(page, 'panitia-konflik');
    await page.click('button:has-text("Pakai data terbaru")');
    check('"Pakai data terbaru" memuat versi Dewi', /^15/.test((await page.textContent('.pt-total strong')).trim()));
    await ctx2.close();

    // Email hasil seleksi
    page.once('dialog', (d) => d.accept());
    await page.click('button:has-text("Kirim email hasil seleksi")');
    await page.waitForSelector('.pt-toast:has-text("Email terkirim")');
    st = await state();
    check('email hasil seleksi terkirim ke pendaftar', st.outbox.length === 1 && /lolos/i.test(st.outbox[0].subject) && st.rows[0].decisionEmailSentAt !== '');
    await page.waitForSelector('button:has-text("kirim lagi")', { timeout: 15000 });
    page.once('dialog', (d) => d.accept());
    await page.click('button:has-text("kirim lagi")');
    await page.waitForSelector('.pt-toast:has-text("Email terkirim")');
    check('"kirim lagi" memakai force dan benar-benar mengirim', (await state()).outbox.length === 2);

    console.log('\n[Ruang kurasi tiga kolom]');
    const box = (sel) => page.locator(sel).boundingBox();
    const [bl, bd, bs] = await Promise.all([box('.pt-pane-list'), box('.pt-pane-docs'), box('.pt-pane-score')]);
    check('desktop: tiga kolom berjajar kiri→kanan (daftar · berkas · penilaian) dengan tinggi yang sama',
      bl.x < bd.x && bd.x < bs.x && Math.abs(bl.y - bd.y) < 2 && Math.abs(bd.y - bs.y) < 2 && Math.abs(bl.height - bd.height) < 2 && Math.abs(bd.height - bs.height) < 2, JSON.stringify([bl, bd, bs]));
    check('desktop: kolom tengah paling lebar; halaman tidak menggulir (tiap kolom menggulir sendiri)', bd.width > bl.width && bd.width > bs.width && await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1));
    check('kiri: daftar + status; tengah: berkas (8 tab); kanan: penilaian',
      await page.locator('.pt-pane-list .pt-item').count() === 1 && await page.locator('.pt-pane-docs [role="tab"]').count() === 8 && await page.locator('.pt-pane-score .pt-score').count() === 3);
    check('tab berkas: Esai, CV, Motivation Letter, Twibbon, Follow IG, Follow TikTok, Repost, Bukti bayar', (await page.locator('.pt-pane-docs [role="tab"]').allTextContents()).map((t) => t.trim().toLowerCase()).join('|') === 'esai|cv|motivation letter|twibbon|follow ig|follow tiktok|repost|bukti bayar');
    check('tombol simpan tetap terlihat di kolom penilaian', await page.locator('.pt-score-actions').isVisible());
    await shot(page, 'panitia-tiga-kolom');

    const seedRes = await control('/__seed', { names: ['Citra Lestari', 'Dewi Anggraini', 'Eko Prasetyo'] });
    check('mendaftarkan tiga pendaftar tambahan langsung ke backend (untuk uji daftar)', seedRes.ok, await seedRes.text());
    await page.waitForFunction(() => document.querySelectorAll('.pt-list .pt-item').length === 4, null, { timeout: 25000 });
    check('pendaftar baru muncul di sidebar lewat polling live tanpa muat ulang', /4 pendaftar/.test(await page.textContent('.pt-list-count')));
    check('item daftar menampilkan status seleksi (Lolos untuk Budi, Menunggu Review untuk lainnya)',
      /Lolos/.test(await page.textContent('.pt-item[data-id] .pt-badge.s-lolos')) && await page.locator('.pt-item .pt-badge.s-menunggu-review').count() === 3);
    await page.selectOption('.pt-list-filters select[aria-label="Filter status"]', 'Lolos');
    check('filter status "Lolos" menyisakan satu pendaftar', await page.locator('.pt-list .pt-item').count() === 1 && /1 dari 4/.test(await page.textContent('.pt-list-count')));
    await page.selectOption('.pt-list-filters select[aria-label="Filter status"]', '');
    await page.fill('.pt-list-filters input[type="search"]', 'dewi');
    check('pencarian "dewi" menyaring daftar', await page.locator('.pt-list .pt-item').count() === 1 && /Dewi Anggraini/.test(await page.textContent('.pt-list')));
    await page.fill('.pt-list-filters input[type="search"]', '');

    const idOf = async (name) => page.locator('.pt-item', { hasText: name }).getAttribute('data-id');
    const budiId = await idOf('Budi Santoso');
    const citraId = await idOf('Citra Lestari');
    await page.click('.pt-item:has-text("Citra Lestari")');
    await page.waitForFunction((n) => document.querySelector('.pt-doc-head h1')?.textContent === n, 'Citra Lestari');
    check('memilih pendaftar lain mengganti panel tengah & kanan dan memperbarui alamat (?id=)', page.url().endsWith('/panitia/?id=' + citraId));
    await page.waitForFunction(() => document.querySelector('iframe.pt-viewer')?.getAttribute('src')?.startsWith('blob:') || document.querySelector('img.pt-image'));
    check('tab berkas yang sedang dibuka tetap sama saat berpindah pendaftar', /Bukti bayar/i.test(await page.textContent('.pt-tabs [aria-selected="true"]')));
    await page.locator('.pt-score').nth(0).locator('button', { hasText: /^7$/ }).click();
    check('mengubah skor menandai item di daftar "belum disimpan"', await page.locator('.pt-item[data-id="' + citraId + '"] .pt-unsaved').count() === 1);
    await page.click('.pt-item[data-id="' + budiId + '"]');
    await page.waitForFunction((n) => document.querySelector('.pt-doc-head h1')?.textContent === n, 'Budi Santoso');
    check('pindah ke pendaftar lain: skor Budi (15 dari versi Dewi) tetap tampil, bukan isian Citra', /^15/.test((await page.textContent('.pt-total strong')).trim()));
    await page.click('.pt-item[data-id="' + citraId + '"]');
    await page.waitForFunction((n) => document.querySelector('.pt-doc-head h1')?.textContent === n, 'Citra Lestari');
    check('kembali ke Citra: skor 7 yang belum disimpan masih ada', await page.locator('.pt-score').nth(0).locator('button[aria-checked="true"]').textContent() === '7' && /^7/.test((await page.textContent('.pt-total strong')).trim()));
    await page.selectOption('.pt-score-form select', 'Cadangan');
    await page.click('button:has-text("Simpan ke Spreadsheet")');
    await page.waitForSelector('.pt-toast:has-text("Tersimpan")');
    check('setelah simpan, status di sidebar langsung berubah (Cadangan) dan penanda belum-disimpan hilang',
      /Cadangan/.test(await page.textContent('.pt-item[data-id="' + citraId + '"] .pt-badge')) && await page.locator('.pt-unsaved').count() === 0);
    check('penilaian Citra tersimpan di sheet', (await state()).rows.find((r) => r.id === citraId)?.status === 'Cadangan');
    await page.focus('.pt-item[data-id="' + citraId + '"]');
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction((id) => document.querySelector('.pt-item[aria-current="true"]')?.getAttribute('data-id') !== id, citraId);
    const afterDown = await page.getAttribute('.pt-item[aria-current="true"]', 'data-id');
    await page.click('button[aria-label="Pendaftar sebelumnya"]');
    await page.waitForFunction((id) => document.querySelector('.pt-item[aria-current="true"]')?.getAttribute('data-id') === id, citraId);
    check('panah ↓ pada daftar dan tombol "Pendaftar sebelumnya" memindah pilihan', afterDown !== citraId);
    const fileCalls = [];
    page.on('request', (r) => r.url().startsWith(MOCK + '/exec') && /"action":"getFile"/.test(r.postData() || '') && fileCalls.push(r.postData()));
    await page.click('.pt-item[data-id="' + budiId + '"]');
    await page.waitForFunction((n) => document.querySelector('.pt-doc-head h1')?.textContent === n, 'Budi Santoso');
    await page.waitForFunction(() => document.querySelector('img.pt-image')?.naturalWidth > 0);
    await page.waitForTimeout(500);
    check('berkas yang pernah dibuka tidak diunduh ulang saat kembali ke pendaftarnya', fileCalls.length === 0, JSON.stringify(fileCalls));
    await shot(page, 'panitia-tiga-kolom-daftar');

    // Tampilan ponsel: satu panel sekaligus dengan tab Pendaftar · Berkas · Penilaian
    const pctx = await newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const pp = await pctx.newPage();
    watch(pp, 'ponsel-kurasi');
    await pp.goto(SITE + '/panitia/login/');
    await pp.fill('input[name="token"]', TOKEN);
    await pp.click('button:has-text("Masuk")');
    await pp.waitForSelector('.pt-list .pt-item');
    check('ponsel: tab Pendaftar · Berkas · Penilaian tampil dan hanya daftar yang terlihat dulu', await pp.locator('.pt-panes button').count() === 3 && await pp.locator('.pt-pane-list').isVisible() && !(await pp.locator('.pt-pane-docs').isVisible()) && !(await pp.locator('.pt-pane-score').isVisible()));
    await shot(pp, 'panitia-ponsel-daftar');
    await pp.click('.pt-item:has-text("Eko Prasetyo")');
    await pp.waitForSelector('.pt-pane-docs .pt-doc-head');
    check('ponsel: memilih pendaftar membuka panel Berkas', await pp.locator('.pt-pane-docs').isVisible() && /Eko Prasetyo/.test(await pp.textContent('.pt-doc-head h1')));
    await shot(pp, 'panitia-ponsel-berkas');
    await pp.click('.pt-panes button:has-text("Penilaian")');
    check('ponsel: tab Penilaian menampilkan skor dan tombol simpan', await pp.locator('.pt-score-actions').isVisible() && await pp.locator('.pt-score').count() === 3);
    await shot(pp, 'panitia-ponsel-penilaian');
    check('ponsel: tidak ada scroll horizontal di ruang kurasi', await pp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    await pctx.close();

    // Logout & sesi berakhir
    await page.click('.pt-user button:has-text("Keluar")');
    await page.waitForURL(/\/panitia\/login\//);
    check('logout menghapus sesi dan kembali ke login', await page.evaluate(() => !sessionStorage.getItem('nfl-panitia-session-v1')));
    await page.goto(SITE + '/panitia/pendaftar/?id=NFL26-AAAAAA');
    await page.waitForURL(/\/panitia\/login\/\?next=/);
    check('halaman dalam portal tanpa sesi → login', true);
    await page.fill('input[name="token"]', TOKEN);
    await page.click('button:has-text("Masuk")');
    await page.waitForURL(/\/panitia\/\?id=NFL26-AAAAAA/);
    check('setelah login, tautan lama /panitia/pendaftar/?id= dialihkan ke ruang kurasi (?id=)', true);
    await page.waitForSelector('.pt-pane-empty:has-text("tidak ditemukan")');
    check('ID yang tidak ada di data → pesan "tidak ditemukan", bukan pendaftar lain', true);
    await page.goto(SITE + '/panitia/login/?next=' + encodeURIComponent('https://evil.example'));
    await page.waitForURL(/\/panitia\/$/);
    check('?next= ke luar situs diabaikan (open redirect)', page.url() === SITE + '/panitia/');
    await page.waitForSelector('.pt-list');
    await control('/__advance', { ms: 9 * 3600 * 1000 });
    await page.waitForURL(/\/panitia\/login\//, { timeout: 25000 });
    check('sesi 8 jam berakhir → polling ditolak server → kembali ke login', true);

    console.log('\n[Pendaftaran ditutup / token diganti]');
    await control('/__props', { REGISTRATION_OPEN: 'false' });
    await page.goto(SITE + '/nfl-2026/');
    await page.waitForSelector('.form-card.is-closed');
    check('status ditutup dari server → kartu "Pendaftaran Resmi Ditutup" tanpa deploy ulang', true);
    check('kartu status di bagian pendaftaran menampilkan "Pendaftaran ditutup"', /Pendaftaran ditutup/.test(await page.textContent('.status-card, .form-card.is-closed')));
    await control('/__props', { REGISTRATION_OPEN: 'true' });

    // Tampilan ponsel
    const mctx = await newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const mp = await mctx.newPage();
    watch(mp, 'ponsel');
    await mp.goto(SITE + '/nfl-2026/');
    await mp.waitForSelector('form[aria-label="Formulir pendaftaran NFL 2026"]');
    check('ponsel: tidak ada scroll horizontal di /nfl-2026/', await mp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    await shot(mp, 'ponsel-nfl-2026');
    await mp.goto(SITE + '/panitia/login/');
    await mp.waitForSelector('.pt-login-card');
    check('ponsel: tidak ada scroll horizontal di login panitia', await mp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    await mctx.close();

    await page.goto(SITE + '/tidak-ada/');
    check('halaman tak dikenal → 404.html', /404|tidak ditemukan|not found/i.test(await page.textContent('body')));
  } finally {
    await browser.close();
    site.close();
    mock.kill();
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  check('tidak ada galat konsol / pelanggaran CSP di semua halaman', consoleProblems.length === 0, consoleProblems.slice(0, 8).join('\n      '));
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} lulus`);
  process.exit(failed.length ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
