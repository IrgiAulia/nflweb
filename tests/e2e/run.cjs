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
const words = (n) => Array.from({ length: n }, (_, i) => `gagasan${i % 23}`).join(' ');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

async function main() {
  if (!fs.existsSync(path.join(OUT, 'index.html'))) throw new Error('out/ belum ada — jalankan npm run build lebih dulu');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nfl-e2e-'));
  const cvPath = path.join(tmp, 'cv-budi.pdf');
  const twPath = path.join(tmp, 'twibbon.png');
  fs.writeFileSync(cvPath, Buffer.concat([Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n'), Buffer.alloc(500, 32)]));
  fs.writeFileSync(twPath, PNG);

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
    await page.waitForSelector('.status-pill');
    await page.waitForFunction(() => /Dibuka|Ditutup/.test(document.querySelector('.status-pill')?.textContent || ''));
    check('beranda: pil status dimuat dari server → "Dibuka"', /Dibuka/.test(await page.textContent('.status-pill')));
    check('permintaan ke Apps Script: POST text/plain (tanpa preflight CORS)', apiCalls.length > 0 && apiCalls.every((c) => c.method === 'POST' && /^text\/plain/.test(c.type || '') && !c.preflight), JSON.stringify(apiCalls));
    await shot(page, 'beranda');

    await page.goto(SITE + '/nfl-2026');
    check('/nfl-2026 (tanpa slash) dialihkan ke /nfl-2026/ seperti GitHub Pages', page.url() === SITE + '/nfl-2026/');
    await page.waitForSelector('form[aria-label="Formulir pendaftaran NFL 2026"]');
    check('formulir tampil setelah status dimuat', true);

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
    await f('essay', words(300));
    await page.setInputFiles('input[name="cv"]', cvPath);
    await page.setInputFiles('input[name="twibbon"]', twPath);
    await page.check('input[name="consent"]');
    await page.click('button[type="submit"]');
    await page.waitForSelector('#essay-err');
    check('validasi klien: esai < 450 kata ditolak tanpa memanggil server', /minimal 450/.test(await page.textContent('#essay-err')));
    await f('essay', words(500));
    await page.click('button[type="submit"]');
    await page.waitForSelector('dialog.success-dialog[open]', { timeout: 30000 });
    const successId = (await page.textContent('.success-id')).replace('ID:', '').trim();
    check('pendaftaran sukses: modal menampilkan ID NFL26-XXXXXX', /^NFL26-[A-Z2-9]{6}$/.test(successId), successId);
    check('modal sukses memuat tautan grup WhatsApp dari server', await page.locator('dialog a[href^="https://chat.whatsapp.com"]').count() === 1);
    await shot(page, 'pendaftaran-sukses');
    let st = await state();
    check('baris tersimpan di sheet dengan status "Menunggu Verifikasi Email"', st.rows.length === 1 && st.rows[0].status === 'Menunggu Verifikasi Email' && st.rows[0].whatsapp === '6281234567890', JSON.stringify(st.rows[0]));
    check('email verifikasi terkirim ke pendaftar dengan tautan https://nflugm.com/verifikasi/', st.outbox.length === 1 && st.outbox[0].to === 'budi@example.com' && /https:\/\/nflugm\.com\/verifikasi\/\?token=/.test(st.outbox[0].body));
    check('berkas CV & twibbon tersimpan (tautan Drive tercatat)', /drive\.google\.com/.test(st.rows[0].cvUrl) && /drive\.google\.com/.test(st.rows[0].twibbonUrl));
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
    await page.waitForSelector('.pt-table');
    check('login sukses → dashboard (nama reviewer tampil di header)', /Rina/.test(await page.textContent('.pt-user')));
    await page.waitForSelector('.pt-table tbody tr .pt-name');
    check('dashboard menampilkan pendaftar', (await page.textContent('.pt-table tbody')).includes('Budi Santoso'));
    check('badge live aktif', /Live/.test(await page.textContent('.live-badge')));
    check('sesi tersimpan di sessionStorage, bukan localStorage/cookie', await page.evaluate(() => !!sessionStorage.getItem('nfl-panitia-session-v1') && !localStorage.getItem('nfl-panitia-session-v1') && document.cookie === ''));
    await shot(page, 'panitia-dashboard');

    await page.click('.pt-name');
    await page.waitForURL(/\/panitia\/pendaftar\/\?id=NFL26-/);
    await page.waitForSelector('.pt-essay p');
    check('review: esai dimuat dari Docs (500 kata)', (await page.textContent('.pt-essay')).trim().split(/\s+/).length === 500);
    await page.waitForFunction(() => document.querySelector('iframe.pt-viewer')?.getAttribute('src')?.startsWith('blob:'));
    check('review: CV dimuat sebagai blob lokal di iframe', true);
    await page.click('.pt-tabs button:has-text("Twibbon")');
    await page.waitForSelector('img.pt-image');
    await page.waitForFunction(() => document.querySelector('img.pt-image')?.naturalWidth > 0);
    check('review: gambar twibbon tampil dari blob', true);
    const groups = page.locator('.pt-score');
    await groups.nth(0).locator('button', { hasText: '4' }).click();
    await groups.nth(1).locator('button', { hasText: '5' }).click();
    await groups.nth(2).locator('button', { hasText: '3' }).click();
    check('total skor dihitung langsung di UI', /12/.test(await page.textContent('.pt-total strong')));
    await page.selectOption('.pt-card select', 'Lolos');
    await page.fill('.pt-card textarea', 'Kandidat kuat');
    await page.click('button:has-text("Simpan ke Spreadsheet")');
    await page.waitForSelector('.pt-toast:has-text("Tersimpan")');
    st = await state();
    check('penilaian tersimpan di sheet (skor, total, status, reviewer)', st.rows[0].totalScore === 12 && st.rows[0].status === 'Lolos' && st.rows[0].reviewedBy === 'Rina' && st.rows[0].notes === 'Kandidat kuat', JSON.stringify(st.rows[0]));
    await shot(page, 'panitia-review');

    // Dua reviewer: konflik penyimpanan
    const ctx2 = await newContext();
    const p2 = await ctx2.newPage();
    watch(p2, 'reviewer2');
    await p2.goto(SITE + '/panitia/login/');
    await p2.fill('input[name="token"]', TOKEN);
    await p2.fill('input[name="name"]', 'Dewi');
    await p2.click('button:has-text("Masuk")');
    await p2.waitForSelector('.pt-name');
    await p2.click('.pt-name');
    await p2.waitForSelector('.pt-essay p');
    await page.locator('.pt-score').nth(0).locator('button', { hasText: '2' }).click(); // reviewer 1 mengedit (belum disimpan)
    await p2.locator('.pt-score').nth(1).locator('button', { hasText: '1' }).click();
    await p2.click('button:has-text("Simpan ke Spreadsheet")');
    await p2.waitForSelector('.pt-toast:has-text("Tersimpan")');
    await page.click('button:has-text("Simpan ke Spreadsheet")');
    await page.waitForSelector('.pt-banner.is-error');
    check('dua reviewer: penyimpanan basi memunculkan banner konflik (data Dewi tidak tertimpa)', /Konflik penyimpanan/.test(await page.textContent('.pt-banner.is-error')) && (await state()).rows[0].scoreLeadership === 1);
    await shot(page, 'panitia-konflik');
    await page.click('button:has-text("Pakai data terbaru")');
    check('"Pakai data terbaru" memuat versi Dewi', (await page.textContent('.pt-total strong')).includes('8'));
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

    // Logout & sesi berakhir
    await page.click('.pt-user button:has-text("Keluar")');
    await page.waitForURL(/\/panitia\/login\//);
    check('logout menghapus sesi dan kembali ke login', await page.evaluate(() => !sessionStorage.getItem('nfl-panitia-session-v1')));
    await page.goto(SITE + '/panitia/pendaftar/?id=NFL26-AAAAAA');
    await page.waitForURL(/\/panitia\/login\/\?next=/);
    check('halaman dalam portal tanpa sesi → login', true);
    await page.fill('input[name="token"]', TOKEN);
    await page.click('button:has-text("Masuk")');
    await page.waitForURL(/\/panitia\/pendaftar\/\?id=NFL26-AAAAAA/);
    check('setelah login kembali ke halaman tujuan (?next=)', true);
    await page.waitForSelector('.pt-card');
    await page.goto(SITE + '/panitia/login/?next=' + encodeURIComponent('https://evil.example'));
    await page.waitForURL(/\/panitia\/$/);
    check('?next= ke luar situs diabaikan (open redirect)', page.url() === SITE + '/panitia/');
    await page.waitForSelector('.pt-table');
    await control('/__advance', { ms: 9 * 3600 * 1000 });
    await page.waitForURL(/\/panitia\/login\//, { timeout: 25000 });
    check('sesi 8 jam berakhir → polling ditolak server → kembali ke login', true);

    console.log('\n[Pendaftaran ditutup / token diganti]');
    await control('/__props', { REGISTRATION_OPEN: 'false' });
    await page.goto(SITE + '/nfl-2026/');
    await page.waitForSelector('.form-card.is-closed');
    check('status ditutup dari server → kartu "Pendaftaran Resmi Ditutup" tanpa deploy ulang', true);
    await page.goto(SITE + '/');
    await page.waitForFunction(() => /Ditutup/.test(document.querySelector('.status-pill')?.textContent || ''));
    check('beranda ikut menampilkan "Ditutup"', true);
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
