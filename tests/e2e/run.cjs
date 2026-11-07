/**
 * Uji e2e di Chromium terhadap build statis (out/) + Apps Script palsu (Code.gs asli di harness).
 *   npm run build   (dengan NEXT_PUBLIC_APPS_SCRIPT_URL=http://127.0.0.1:8787/exec NEXT_PUBLIC_RECAPTCHA_SITE_KEY=e2e-site-key)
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
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.json': 'application/json', '.woff2': 'font/woff2' };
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
const VIDEO = 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/view?usp=sharing';
const pdfBytes = (label) => Buffer.concat([Buffer.from(`%PDF-1.4\n1 0 obj<<>>endobj\n% ${label}\ntrailer<<>>\n%%EOF\n`), Buffer.alloc(500, 32)]);
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

async function main() {
  if (!fs.existsSync(path.join(OUT, 'index.html'))) throw new Error('out/ belum ada — jalankan npm run build lebih dulu');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nfl-e2e-'));
  const essayPath = path.join(tmp, 'esai-budi.pdf');
  const innoPath = path.join(tmp, 'esai-inovasi-budi.pdf');
  const cvPath = path.join(tmp, 'cv-budi.pdf');
  const twPath = path.join(tmp, 'twibbon.png');
  const payPath = path.join(tmp, 'bukti-transfer.png');
  const wrongPath = path.join(tmp, 'bukan-pdf.png');
  fs.writeFileSync(essayPath, pdfBytes('esai'));
  fs.writeFileSync(innoPath, pdfBytes('inovasi'));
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
      if (u.startsWith('https://www.google.com/recaptcha/api.js')) {
        return route.fulfill({ contentType: 'text/javascript', body: 'window.grecaptcha={ready:function(f){f()},execute:function(){return Promise.resolve("e2e-captcha-token")}};' });
      }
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
    const iconLinks = await page.$$eval('link[rel~="icon"], link[rel="apple-touch-icon"]', (els) => els.map((e) => e.getAttribute('href')));
    check('beranda: favicon (ico, png, apple-touch-icon) terpasang dan semuanya dapat dimuat',
      iconLinks.length >= 3 && (await Promise.all(iconLinks.map(async (h) => (await ctx.request.get(new URL(h, SITE).href)).status()))).every((s) => s === 200), JSON.stringify(iconLinks));
    await shot(page, 'beranda');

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
    await f('instagram', '@budi.s');
    await f('schoolName', 'SMA Negeri 1 Makassar');
    await page.selectOption('#province', 'Sulawesi Selatan');
    await f('city', 'Makassar');
    await page.selectOption('#grade', 'XII');
    await f('orgName', 'OSIS');
    await page.selectOption('#orgPosition', 'Ketua');
    await f('orgTerm', '2025/2026');
    check('formulir tidak punya kolom ketik esai; ada motivation letter PDF, esai inovasi PDF, CV, twibbon, bukti pembayaran, dan tautan video',
      await page.locator('textarea').count() === 0 && await page.locator('input[type="file"]').count() === 5 && await page.locator('#videoUrl').count() === 1);
    check('istilah "Motivation letter" dipakai pada formulir dan tidak ada lagi "esai motivasi"', /Motivation letter/.test(await page.textContent('#essay-label')) && !/esai motivasi/i.test(await page.textContent('form')));
    check('label biaya pendaftaran Rp150.001 tampil pada formulir', /Rp150\.001/.test(await page.textContent('body')));
    check('formulir memuat rekening pembayaran (Bank Mandiri, 1370016308617, a.n. WELLA APRILLIANA PUTRI) dan label esai inovasi 1000–1500 kata',
      /Bank Mandiri/.test(await page.textContent('.pay-box')) && /1370016308617/.test(await page.textContent('.pay-box')) && /WELLA APRILLIANA PUTRI/.test(await page.textContent('.pay-box'))
      && /Esai inovasi/.test(await page.textContent('#innovation-label')) && /1000–1500 kata/.test(await page.textContent('#innovation-label')));
    check('esai (PDF) hanya menerima PDF; bukti pembayaran menerima gambar atau PDF',
      /pdf/.test(await page.getAttribute('input[name="essay"]', 'accept')) && !/image/.test(await page.getAttribute('input[name="essay"]', 'accept'))
      && /image\/png/.test(await page.getAttribute('input[name="payment"]', 'accept')) && /pdf/.test(await page.getAttribute('input[name="payment"]', 'accept')));
    await shot(page, 'formulir-berkas');
    await page.setInputFiles('input[name="essay"]', wrongPath);
    await page.waitForSelector('#essay-err');
    check('validasi klien: PNG dipilih sebagai esai ditolak ("Motivation letter harus berupa file PDF")', /Motivation letter harus berupa file PDF/.test(await page.textContent('#essay-err')));
    await page.setInputFiles('input[name="essay"]', essayPath);
    await page.setInputFiles('input[name="innovation"]', innoPath);
    await page.setInputFiles('input[name="cv"]', cvPath);
    await page.setInputFiles('input[name="twibbon"]', twPath);
    await f('videoUrl', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    await page.check('input[name="consent"]');
    await page.click('button[type="submit"]');
    await page.waitForSelector('#payment-err');
    check('validasi klien: bukti pembayaran wajib diunggah (tanpa memanggil server)', /Bukti pembayaran wajib diunggah/.test(await page.textContent('#payment-err')) && (await state()).rows.length === 0);
    check('validasi klien: tautan video selain Google Drive ditolak', /Google Drive/.test(await page.textContent('#videoUrl-err')));
    await page.setInputFiles('input[name="payment"]', payPath);
    await f('videoUrl', VIDEO);
    await page.click('button[type="submit"]');
    await page.waitForSelector('dialog.success-dialog[open]', { timeout: 30000 });
    const successId = (await page.textContent('.success-id')).replace('ID:', '').trim();
    check('pendaftaran sukses: modal menampilkan ID NFL26-XXXXXX', /^NFL26-[A-Z2-9]{6}$/.test(successId), successId);
    check('modal sukses memuat tautan grup WhatsApp dari server', await page.locator('dialog a[href^="https://chat.whatsapp.com"]').count() === 1);
    await shot(page, 'pendaftaran-sukses');
    let st = await state();
    check('baris tersimpan di sheet dengan status "Menunggu Verifikasi Email"', st.rows.length === 1 && st.rows[0].status === 'Menunggu Verifikasi Email' && st.rows[0].whatsapp === '6281234567890', JSON.stringify(st.rows[0]));
    check('email verifikasi terkirim ke pendaftar dengan tautan https://nflugm.com/verifikasi/', st.outbox.length === 1 && st.outbox[0].to === 'budi@example.com' && /https:\/\/nflugm\.com\/verifikasi\/\?token=/.test(st.outbox[0].body));
    check('lima berkas tersimpan (tautan Drive tercatat) dan tautan video disimpan', ['essayUrl', 'innovationUrl', 'cvUrl', 'twibbonUrl', 'paymentUrl'].every((k) => /drive\.google\.com/.test(st.rows[0][k])) && st.rows[0].videoUrl === VIDEO, JSON.stringify(st.rows[0]));
    check('draf lokal dibersihkan setelah sukses', await page.evaluate(() => !localStorage.getItem('nfl-2026-draft-v1')));
    await page.click('dialog button:has-text("Tutup")');

    console.log('\n[Verifikasi email]');
    const link = st.outbox[0].body.match(/https:\/\/nflugm\.com\/verifikasi\/\?token=\S+/)[0].replace('https://nflugm.com', SITE);
    await page.goto(link);
    await page.waitForSelector('button:has-text("Konfirmasi Email")');
    check('membuka tautan TIDAK memverifikasi otomatis (aman dari pemindai tautan)', (await state()).rows[0].emailVerified === 'Belum');
    await page.click('button:has-text("Konfirmasi Email")');
    await page.waitForSelector('h1:has-text("Email Berhasil Diverifikasi")');
    check('tombol konfirmasi memverifikasi email', (await state()).rows[0].emailVerified === 'Ya');
    await shot(page, 'verifikasi-sukses');
    await page.goto(link);
    await page.click('button:has-text("Konfirmasi Email")');
    await page.waitForSelector('h1:has-text("Email Sudah Terverifikasi")');
    check('verifikasi ulang → "sudah terverifikasi"', true);
    await page.goto(SITE + '/verifikasi/?token=abc.def');
    await page.click('button:has-text("Konfirmasi Email")');
    await page.waitForSelector('h1:has-text("Tautan Tidak Valid")');
    check('token rusak → "Tautan Tidak Valid" + form kirim ulang', await page.locator('#resend-email').count() === 1);
    await page.fill('#resend-email', 'tidak-ada@example.com');
    await page.click('button:has-text("Kirim Ulang Tautan")');
    await page.waitForSelector('.field-hint[role="status"]');
    check('kirim ulang untuk email tak terdaftar: pesan netral & tidak ada email keluar', /Jika email tersebut terdaftar/.test(await page.textContent('.field-hint[role="status"]')) && (await state()).outbox.length === 1);
    await control('/__down', { down: true });
    await page.goto(link);
    await page.click('button:has-text("Konfirmasi Email")');
    await page.waitForSelector('h1:has-text("Verifikasi Belum Berhasil")');
    check('Apps Script mati/balas HTML → pesan ramah, tidak crash', true);
    await control('/__down', { down: false });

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
    check('review: esai (PDF) terbuka lebih dulu sebagai blob lokal di iframe', /Motivation letter/i.test(await page.textContent('.pt-tabs [aria-selected="true"]')));
    const videoHref = await page.getAttribute('a:has-text("Buka video")', 'href');
    check('review: tautan video Google Drive tampil dan dibuka di tab baru', videoHref === VIDEO && (await page.getAttribute('a:has-text("Buka video")', 'target')) === '_blank');
    await page.click('.pt-tabs button:has-text("Esai Inovasi")');
    await page.waitForFunction(() => /Esai inovasi/.test(document.querySelector('iframe.pt-viewer')?.getAttribute('title') || ''));
    check('review: esai inovasi (PDF) dimuat sebagai blob lokal di iframe', true);
    await page.click('.pt-tabs button:has-text("CV")');
    await page.waitForFunction(() => /CV/.test(document.querySelector('iframe.pt-viewer')?.getAttribute('title') || ''));
    check('review: CV dimuat sebagai blob lokal di iframe', true);
    await page.click('.pt-tabs button:has-text("Twibbon")');
    await page.waitForSelector('img.pt-image');
    await page.waitForFunction(() => document.querySelector('img.pt-image')?.naturalWidth > 0);
    check('review: gambar twibbon tampil dari blob', true);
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
    check('email hasil seleksi terkirim ke pendaftar', st.outbox.length === 2 && /lolos/i.test(st.outbox[1].subject) && st.rows[0].decisionEmailSentAt !== '');
    await page.waitForSelector('button:has-text("kirim lagi")', { timeout: 15000 });
    page.once('dialog', (d) => d.accept());
    await page.click('button:has-text("kirim lagi")');
    await page.waitForSelector('.pt-toast:has-text("Email terkirim")');
    check('"kirim lagi" memakai force dan benar-benar mengirim', (await state()).outbox.length === 3);

    console.log('\n[Ruang kurasi tiga kolom]');
    const box = (sel) => page.locator(sel).boundingBox();
    const [bl, bd, bs] = await Promise.all([box('.pt-pane-list'), box('.pt-pane-docs'), box('.pt-pane-score')]);
    check('desktop: tiga kolom berjajar kiri→kanan (daftar · berkas · penilaian) dengan tinggi yang sama',
      bl.x < bd.x && bd.x < bs.x && Math.abs(bl.y - bd.y) < 2 && Math.abs(bd.y - bs.y) < 2 && Math.abs(bl.height - bd.height) < 2 && Math.abs(bd.height - bs.height) < 2, JSON.stringify([bl, bd, bs]));
    check('desktop: kolom tengah paling lebar; halaman tidak menggulir (tiap kolom menggulir sendiri)', bd.width > bl.width && bd.width > bs.width && await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1));
    check('kiri: daftar + status; tengah: berkas (5 tab); kanan: penilaian',
      await page.locator('.pt-pane-list .pt-item').count() === 1 && await page.locator('.pt-pane-docs [role="tab"]').count() === 5 && await page.locator('.pt-pane-score .pt-score').count() === 3);
    check('tab berkas: Motivation letter, Esai inovasi, CV, Twibbon, Bukti bayar', (await page.locator('.pt-pane-docs [role="tab"]').allTextContents()).map((t) => t.trim().toLowerCase()).join('|') === 'motivation letter|esai inovasi|cv|twibbon|bukti bayar');
    check('tombol simpan tetap terlihat di kolom penilaian', await page.locator('.pt-score-actions').isVisible());
    await shot(page, 'panitia-tiga-kolom');

    const seedRes = await control('/__seed', { names: ['Citra Lestari', 'Dewi Anggraini', 'Eko Prasetyo'] });
    check('mendaftarkan tiga pendaftar tambahan langsung ke backend (untuk uji daftar)', seedRes.ok, await seedRes.text());
    await page.waitForFunction(() => document.querySelectorAll('.pt-list .pt-item').length === 4, null, { timeout: 25000 });
    check('pendaftar baru muncul di sidebar lewat polling live tanpa muat ulang', /4 pendaftar/.test(await page.textContent('.pt-list-count')));
    check('item daftar menampilkan status seleksi (Lolos untuk Budi, Menunggu Review untuk lainnya)',
      /Lolos/.test(await page.textContent('.pt-item[data-id] .pt-badge.s-lolos')) && await page.locator('.pt-item .pt-badge.s-menunggu-verifikasi-email, .pt-item .pt-badge.s-menunggu-review').count() === 3);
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

    console.log('\n[Verifikasi email: pengalaman pendaftar]');
    await control('/__reset');
    const ctx3 = await newContext();
    const pg = await ctx3.newPage();
    watch(pg, 'pendaftar2');
    await pg.goto(SITE + '/nfl-2026/');
    await pg.waitForSelector('form[aria-label="Formulir pendaftaran NFL 2026"]');
    await control('/__advance', { ms: 60_000 });
    const g = (id, v) => pg.fill('#' + id, v);
    await g('fullName', 'Siti Rahma');
    await g('email', 'siti@gmial.com');
    await g('whatsapp', '081298765432');
    await g('instagram', '@siti.r');
    await g('schoolName', 'SMA Negeri 3 Bandung');
    await pg.selectOption('#province', 'Jawa Barat');
    await g('city', 'Bandung');
    await pg.selectOption('#grade', 'XI');
    await g('orgName', 'OSIS');
    await pg.selectOption('#orgPosition', 'Ketua');
    await g('orgTerm', '2025/2026');
    await pg.setInputFiles('input[name="essay"]', essayPath);
    await pg.setInputFiles('input[name="innovation"]', innoPath);
    await pg.setInputFiles('input[name="cv"]', cvPath);
    await pg.setInputFiles('input[name="twibbon"]', twPath);
    await pg.setInputFiles('input[name="payment"]', payPath);
    await g('videoUrl', VIDEO);
    await pg.check('input[name="consent"]');
    await pg.click('button[type="submit"]');
    await pg.waitForSelector('.email-tip');
    check('email salah ketik (gmial.com): kirim pertama dihentikan dengan saran siti@gmail.com, belum ada baris di sheet',
      /siti@gmail\.com/.test(await pg.textContent('.email-tip')) && (await state()).rows.length === 0);
    await pg.click('button[type="submit"]'); // saran hanya peringatan: kirim kedua tetap diproses
    await pg.waitForSelector('dialog.success-dialog[open] .verify-panel', { timeout: 30000 });
    check('dialog sukses memuat panel verifikasi dengan alamat yang dikirimi', /siti@gmial\.com/.test(await pg.textContent('.verify-panel')));
    check('tombol "Kirim ulang email" nonaktif selama jeda 60 detik setelah pengiriman awal', await pg.locator('.verify-panel button:has-text("Kirim ulang email")').isDisabled());
    check('pendaftaran tersimpan di browser (tanda terima) untuk status berikutnya', await pg.evaluate(() => JSON.parse(localStorage.getItem('nfl-2026-pending-v1') || '{}').receipt?.includes('.')));
    await shot(pg, 'verifikasi-panel');

    // Tutup dialog + muat ulang: pengingat tetap ada dan membuka status yang sama
    await pg.click('dialog button:has-text("Tutup")');
    await pg.reload();
    await pg.waitForSelector('.pending-note');
    check('setelah dialog ditutup dan halaman dimuat ulang, pengingat "menunggu verifikasi email" tetap tampil', /NFL26-/.test(await pg.textContent('.pending-note')));
    await pg.click('.pending-note button:has-text("Buka status verifikasi")');
    await pg.waitForSelector('dialog.success-dialog[open] .verify-panel');

    // Salah ketik: ganti email dari dialog
    await pg.click('.verify-panel button:has-text("Salah alamat email?")');
    await pg.fill('#vp-new-email', 'siti@gmial.com');
    check('ganti email: dugaan salah ketik juga disarankan di kolom penggantian', /siti@gmail\.com/.test(await pg.textContent('.vp-change .field-hint')));
    await pg.fill('#vp-new-email', 'siti@gmail.com');
    await pg.click('button:has-text("Simpan dan kirim ulang")');
    await pg.waitForSelector('.vp-msg.is-ok');
    let st3 = await state();
    check('ganti email: sheet berisi alamat baru, status direset, dan tautan baru terkirim ke alamat baru',
      st3.rows[0].email === 'siti@gmail.com' && st3.outbox.length === 2 && st3.outbox[1].to === 'siti@gmail.com' && /diganti/.test(st3.rows[0].emailStatus), JSON.stringify(st3.rows[0]));
    check('setelah ganti ke Gmail: tombol "Buka Gmail" tampil dan tombol kirim ulang kembali dikunci sementara',
      await pg.locator('.verify-panel a[href="https://mail.google.com/"]').count() === 1 && await pg.locator('.verify-panel button:has-text("Kirim ulang email")').isDisabled());

    const linkOf = (mail) => mail.body.match(/https:\/\/nflugm\.com\/verifikasi\/\?token=\S+/)[0].replace('https://nflugm.com', SITE);
    const p3 = await ctx3.newPage();
    watch(p3, 'tab-email');
    await p3.goto(linkOf(st3.outbox[0]));
    await p3.click('button:has-text("Konfirmasi Email")');
    await p3.waitForSelector('h1:has-text("Tautan Sudah Tidak Berlaku")');
    check('tautan ke alamat lama (salah ketik) tidak lagi memverifikasi', (await state()).rows[0].emailVerified === 'Belum');

    // Tautan kedaluwarsa: satu klik meminta tautan baru ke email terdaftar
    await control('/__advance', { ms: 8 * 24 * 3600 * 1000 });
    await p3.goto(linkOf(st3.outbox[1]));
    await p3.click('button:has-text("Konfirmasi Email")');
    await p3.waitForSelector('h1:has-text("Tautan Kedaluwarsa")');
    await p3.click('button:has-text("Kirim Tautan Baru")');
    await p3.waitForSelector('.vp-msg.is-ok');
    st3 = await state();
    check('tautan kedaluwarsa: satu klik mengirim tautan baru ke email terdaftar (tanpa mengetik ulang), alamat ditampilkan tersamar',
      st3.outbox.length === 3 && st3.outbox[2].to === 'siti@gmail.com' && /s\*\*\*i@gmail\.com/.test(await p3.textContent('.vp-msg')));

    // Verifikasi di tab/perangkat lain: dialog pendaftar berubah sendiri
    await p3.goto(linkOf(st3.outbox[2]));
    await p3.click('button:has-text("Konfirmasi Email")');
    await p3.waitForSelector('h1:has-text("Email Berhasil Diverifikasi")');
    await pg.waitForSelector('.verify-panel.is-ok', { timeout: 40000 });
    check('dialog di tab pendaftar berubah otomatis menjadi "Email terverifikasi" tanpa muat ulang',
      /Email terverifikasi/.test(await pg.textContent('.verify-panel')) && (await state()).rows[0].emailVerified === 'Ya');
    check('data tertunda di browser dibersihkan setelah terverifikasi', await pg.evaluate(() => !localStorage.getItem('nfl-2026-pending-v1')));
    await pg.click('dialog button:has-text("Tutup")');
    check('pengingat hilang setelah terverifikasi dan dialog ditutup', await pg.locator('.pending-note').count() === 0);

    // Halaman /verifikasi/ tanpa token
    const p4 = await ctx3.newPage();
    watch(p4, 'verifikasi-tanpa-token');
    await p4.goto(SITE + '/verifikasi/');
    await p4.waitForSelector('h1:has-text("Minta Tautan Verifikasi")');
    check('/verifikasi/ tanpa token dan tanpa pendaftaran tersimpan → formulir minta tautan lewat email', await p4.locator('#resend-email').count() === 1);
    await p4.evaluate(() => localStorage.setItem('nfl-2026-pending-v1', JSON.stringify({ id: 'NFL26-AAAAAA', email: 'x@example.com', receipt: 'palsu.palsu', emailSent: true, sentAt: 0 })));
    await p4.goto(SITE + '/verifikasi/');
    await p4.waitForSelector('h1:has-text("Menunggu Verifikasi Email")');
    await p4.click('button:has-text("Sudah verifikasi? Periksa status")');
    await p4.waitForSelector('.verify-panel:has-text("tidak dikenali")');
    check('tanda terima tak dikenal server → pesan jelas dan data lokal dibersihkan', await p4.evaluate(() => !localStorage.getItem('nfl-2026-pending-v1')));
    await ctx3.close();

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
