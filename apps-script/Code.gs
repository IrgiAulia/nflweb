/**
 * NFL 2026 — Google Apps Script (Web App + menu Spreadsheet)
 *
 * Dipasang sebagai script TERIKAT pada Spreadsheet pendaftaran (Extensions → Apps Script).
 * Berjalan sebagai akun panitia → berkas/Docs menjadi milik akun tersebut dan email keluar
 * dari alamat resmi NFL. Panduan lengkap: docs/SETUP-GOOGLE.md
 *
 * Script Properties yang dibutuhkan (Project Settings → Script properties):
 *   APP_SECRET       rahasia bersama; HARUS sama dengan APPS_SCRIPT_SECRET di website
 *   ROOT_FOLDER_ID   ID folder Drive induk berkas pendaftar
 * Opsional:
 *   SITE_URL         mis. https://www.nflugm.id  (tautan verifikasi yang tidak berawalan ini ditolak)
 *   SENDER_NAME      nama pengirim email (default "Panitia NFL 2026")
 *   REPLY_TO         alamat balasan email
 *   WHATSAPP_GROUP_URL  tautan grup WhatsApp peserta
 *   SERVICE_ACCOUNT_EMAIL  email service account; akan diberi akses Editor ke folder tiap pendaftar
 *   SHEET_TAB        nama tab (default "Pendaftar")
 */

// ───────────── Konstanta (sinkron dengan src/lib/google/columns.ts & docs.ts) ─────────────
var DOC_MARKERS = { essay: 'ESAI MOTIVASI', notes: 'CATATAN REVIEWER' };
var STATUSES = ['Menunggu Verifikasi Email', 'Menunggu Review', 'Sedang Direview', 'Lolos', 'Cadangan', 'Tidak Lolos'];
var FINAL = ['Lolos', 'Cadangan', 'Tidak Lolos'];
var COLUMNS = [
  ['id', 'ID'], ['createdAt', 'Waktu Daftar'], ['fullName', 'Nama Lengkap'], ['email', 'Email'],
  ['whatsapp', 'WhatsApp'], ['instagram', 'Instagram'], ['schoolName', 'Sekolah'], ['city', 'Kota/Kabupaten'],
  ['province', 'Provinsi'], ['region', 'Wilayah'], ['grade', 'Kelas'], ['orgName', 'Organisasi'],
  ['orgPosition', 'Jabatan'], ['orgTerm', 'Masa Jabatan'], ['folderUrl', 'Link Folder'], ['essayUrl', 'Link Esai (Docs)'],
  ['cvUrl', 'Link CV'], ['twibbonUrl', 'Link Twibbon'], ['emailVerified', 'Email Terverifikasi'],
  ['verifiedAt', 'Waktu Verifikasi'], ['emailStatus', 'Status Email Verifikasi'], ['scoreEssay', 'Skor Esai'],
  ['scoreLeadership', 'Skor Kepemimpinan'], ['scoreContribution', 'Skor Kontribusi'], ['totalScore', 'Total Skor'],
  ['status', 'Status Seleksi'], ['notes', 'Catatan Reviewer'], ['reviewedBy', 'Direview Oleh'],
  ['updatedAt', 'Diperbarui Pada'], ['decisionEmailSentAt', 'Email Hasil Terkirim']
];

function colIndex_(key) { // 1-based
  for (var i = 0; i < COLUMNS.length; i++) if (COLUMNS[i][0] === key) return i + 1;
  throw new Error('Kolom tidak dikenal: ' + key);
}

function prop_(name, fallback) {
  var v = PropertiesService.getScriptProperties().getProperty(name);
  return v ? v : (fallback === undefined ? '' : fallback);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function safeEqual_(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function esc_(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ───────────── Web App ─────────────
function doGet() {
  return json_({ ok: true, data: { service: 'nfl-apps-script', time: new Date().toISOString() } });
}

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    if (!safeEqual_(String(req.secret || ''), prop_('APP_SECRET'))) return json_({ ok: false, error: 'Unauthorized' });
    var p = req.payload || {};
    switch (req.action) {
      case 'ping': return json_({ ok: true, data: { pong: true, quota: MailApp.getRemainingDailyQuota() } });
      case 'saveRegistration': return json_({ ok: true, data: saveRegistration_(p) });
      case 'sendVerificationEmail': sendVerificationEmail_(p); return json_({ ok: true, data: { sent: true } });
      case 'sendDecisionEmail': sendDecisionEmail_(p.to, p.name, p.registrationId, p.decision); return json_({ ok: true, data: { sent: true } });
      default: return json_({ ok: false, error: 'Aksi tidak dikenal' });
    }
  } catch (err) {
    console.error(err && err.stack ? err.stack : err);
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

// ───────────── Simpan pendaftaran: folder + Docs esai + berkas ─────────────
function saveRegistration_(p) {
  if (!p || !/^NFL26-[A-Z2-9]{6}$/.test(String(p.id))) throw new Error('ID tidak valid');
  var a = p.applicant || {};
  var root = DriveApp.getFolderById(prop_('ROOT_FOLDER_ID'));
  var safeName = String(a.fullName || '').replace(/[\\/:*?"<>|]/g, ' ').slice(0, 60);
  var folder = root.createFolder(p.id + ' - ' + safeName);

  // Dokumen esai: ringkasan pendaftar + ESAI MOTIVASI + CATATAN REVIEWER (diisi Docs API dari website)
  var doc = DocumentApp.create('Esai Motivasi - ' + safeName + ' (' + p.id + ')');
  var body = doc.getBody();
  body.clear();
  body.appendParagraph('Nusantara Future Leaders 2026').setHeading(DocumentApp.ParagraphHeading.TITLE);
  body.appendParagraph(
    'ID: ' + p.id + '\nNama: ' + a.fullName + '\nSekolah: ' + a.schoolName + ', ' + a.city + ' (' + a.province + ' · ' + a.region + ')\n' +
    'Organisasi: ' + a.orgName + ' — ' + a.orgPosition + '\nDaftar: ' + p.createdAt
  );
  body.appendParagraph(DOC_MARKERS.essay).setHeading(DocumentApp.ParagraphHeading.HEADING2);
  String(p.essay || '').split(/\n+/).forEach(function (line) { if (line.trim()) body.appendParagraph(line.trim()); });
  body.appendParagraph(DOC_MARKERS.notes).setHeading(DocumentApp.ParagraphHeading.HEADING2);
  doc.saveAndClose();
  DriveApp.getFileById(doc.getId()).moveTo(folder);

  var out = { folderUrl: folder.getUrl(), essayUrl: doc.getUrl(), cvUrl: '', twibbonUrl: '' };
  var ext = { 'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
  (p.files || []).forEach(function (f) {
    if (f.kind !== 'cv' && f.kind !== 'twibbon') return;
    var label = f.kind === 'cv' ? 'CV' : 'Twibbon';
    var blob = Utilities.newBlob(Utilities.base64Decode(f.base64), f.mime, p.id + ' - ' + label + ' - ' + safeName + '.' + (ext[f.mime] || 'bin'));
    var file = folder.createFile(blob);
    if (f.kind === 'cv') out.cvUrl = file.getUrl(); else out.twibbonUrl = file.getUrl();
  });

  var sa = prop_('SERVICE_ACCOUNT_EMAIL');
  if (sa) { try { folder.addEditor(sa); } catch (err) { console.warn('Gagal membagikan ke service account: ' + err); } }
  return out;
}

// ───────────── Email ─────────────
function sendMail_(to, subject, plain, html) {
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(to))) throw new Error('Alamat email tidak valid');
  if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Kuota email harian habis');
  var opts = { to: to, subject: subject, body: plain, htmlBody: html, name: prop_('SENDER_NAME', 'Panitia NFL 2026') };
  var reply = prop_('REPLY_TO');
  if (reply) opts.replyTo = reply;
  MailApp.sendEmail(opts);
}

function layout_(heading, innerHtml, ctaLabel, ctaUrl, noteHtml) {
  var cta = ctaUrl
    ? '<p style="margin:28px 0"><a href="' + esc_(ctaUrl) + '" style="display:inline-block;background:#e8b640;color:#032d22;font-weight:800;text-decoration:none;padding:14px 26px;border-radius:3px">' + esc_(ctaLabel) + '</a></p>'
    : '';
  return '<div style="background:#faf6e9;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#173a2c">' +
    '<div style="max-width:560px;margin:0 auto;background:#fffdf6;border:1px solid #e2d9bd">' +
    '<div style="background:#07543b;padding:22px 28px;border-bottom:4px solid #e8b640"><div style="color:#f4d77b;font-size:11px;letter-spacing:.2em;font-weight:700">NUSANTARA FUTURE LEADERS · 2026</div>' +
    '<div style="color:#ffffff;font-size:20px;font-weight:800;margin-top:6px">' + esc_(heading) + '</div></div>' +
    '<div style="padding:28px;font-size:15px;line-height:1.65">' + innerHtml + cta + (noteHtml || '') + '</div>' +
    '<div style="padding:16px 28px;background:#032d22;color:#fff5db;font-size:12px">Berakar pada daerah, bergerak untuk Indonesia.<br>Serikat Mahasiswa UGM</div>' +
    '</div></div>';
}

function sendVerificationEmail_(p) {
  var site = prop_('SITE_URL');
  if (site && String(p.verifyUrl).indexOf(site) !== 0) throw new Error('Tautan verifikasi tidak berasal dari SITE_URL');
  var html = layout_('Verifikasi email pendaftaran',
    '<p>Halo <strong>' + esc_(p.name) + '</strong>,</p>' +
    '<p>Terima kasih telah mendaftar Nusantara Future Leaders 2026. Berkas Anda sudah kami terima dengan ID pendaftaran <strong>' + esc_(p.registrationId) + '</strong>.</p>' +
    '<p>Satu langkah lagi: verifikasi alamat email ini agar pendaftaran Anda dapat diproses panitia. Tautan berlaku <strong>48 jam</strong>.</p>',
    'Verifikasi Email', p.verifyUrl,
    '<p style="font-size:12px;color:#66776b;word-break:break-all">Tombol tidak berfungsi? Salin tautan ini ke browser:<br>' + esc_(p.verifyUrl) + '</p>');
  var plain = 'Halo ' + p.name + ',\n\nTerima kasih telah mendaftar NFL 2026 (ID ' + p.registrationId + ').\nVerifikasi email Anda (berlaku 48 jam):\n' + p.verifyUrl + '\n\nJika Anda tidak merasa mendaftar, abaikan email ini.';
  sendMail_(p.to, 'Verifikasi email pendaftaran NFL 2026 (' + p.registrationId + ')', plain, html);
}

function sendDecisionEmail_(to, name, id, decision) {
  var wa = prop_('WHATSAPP_GROUP_URL');
  var copy = {
    'Lolos': { subject: 'Selamat! Anda lolos seleksi NFL 2026', heading: 'Selamat, Anda terpilih!',
      text: 'Kami dengan senang hati menyampaikan bahwa Anda dinyatakan <strong>lolos seleksi</strong> sebagai peserta Nusantara Future Leaders 2026. Informasi lanjutan akan disampaikan melalui email ini dan kanal resmi peserta.' },
    'Cadangan': { subject: 'Hasil seleksi NFL 2026: daftar cadangan', heading: 'Anda masuk daftar cadangan',
      text: 'Terima kasih atas partisipasi Anda. Saat ini Anda berada pada <strong>daftar cadangan</strong> peserta NFL 2026. Panitia akan menghubungi Anda bila terdapat kuota yang tersedia.' },
    'Tidak Lolos': { subject: 'Hasil seleksi NFL 2026', heading: 'Terima kasih atas partisipasi Anda',
      text: 'Terima kasih telah mendaftar dan meluangkan waktu menyiapkan berkas. Mohon maaf, Anda <strong>belum dapat kami pilih</strong> pada seleksi NFL 2026. Semoga tetap semangat berkarya untuk daerah dan Indonesia.' }
  }[decision];
  if (!copy) throw new Error('Keputusan tidak dikenal');
  var html = layout_(copy.heading,
    '<p>Halo <strong>' + esc_(name) + '</strong>,</p><p>' + copy.text + '</p><p style="color:#66776b;font-size:13px">ID pendaftaran: ' + esc_(id) + '</p>',
    decision === 'Lolos' && wa ? 'Gabung Grup WhatsApp Peserta' : '', decision === 'Lolos' ? wa : '');
  sendMail_(to, copy.subject, 'Halo ' + name + ',\n\n' + copy.text.replace(/<[^>]+>/g, '') + '\n\nID pendaftaran: ' + id, html);
}

// ───────────── Spreadsheet: setup, menu, trigger ─────────────
function sheet_() {
  var ss = SpreadsheetApp.getActive();
  var name = prop_('SHEET_TAB', 'Pendaftar');
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('NFL 2026')
    .addItem('Setup sheet (sekali saja)', 'setupSheet')
    .addSeparator()
    .addItem('Kirim email hasil: baris terpilih', 'sendDecisionForSelection')
    .addItem('Kirim email hasil: semua yang sudah diputuskan', 'sendDecisionBatch')
    .addToUi();
}

/** Jalankan sekali: header, validasi, pewarnaan, pembekuan baris, dan trigger onEdit. */
function setupSheet() {
  var sh = sheet_();
  var headers = COLUMNS.map(function (c) { return c[1]; });
  sh.getRange(1, 1, 1, headers.length).setValues([headers])
    .setFontWeight('bold').setFontColor('#f4d77b').setBackground('#07543b').setWrap(true).setVerticalAlignment('middle');
  sh.setFrozenRows(1);
  sh.setFrozenColumns(3);
  var max = 2000;

  var status = sh.getRange(2, colIndex_('status'), max, 1);
  status.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(false).build());
  var scores = sh.getRange(2, colIndex_('scoreEssay'), max, 3);
  scores.setDataValidation(SpreadsheetApp.newDataValidation().requireNumberBetween(1, 5).setAllowInvalid(false).setHelpText('Skor 1–5').build());

  var rules = [
    ['Lolos', '#d9ead3'], ['Cadangan', '#fff2cc'], ['Tidak Lolos', '#f4cccc'], ['Sedang Direview', '#d9e8f5']
  ].map(function (r) {
    return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(r[0]).setBackground(r[1]).setRanges([status]).build();
  });
  sh.setConditionalFormatRules(rules);

  // Kolom identitas/berkas dilindungi (peringatan saja) agar tidak tertimpa tanpa sengaja.
  var prot = sh.getRange(2, 1, max, colIndex_('emailStatus')).protect().setDescription('Diisi otomatis oleh website');
  prot.setWarningOnly(true);

  sh.setColumnWidths(1, headers.length, 150);
  sh.setColumnWidth(colIndex_('notes'), 360);

  // Trigger onEdit terpasang (tidak terpicu oleh penulisan Sheets API → tidak ada loop).
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'onSheetEdit') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('onSheetEdit').forSpreadsheet(SpreadsheetApp.getActive()).onEdit().create();
  SpreadsheetApp.getActive().toast('Sheet siap. Header, validasi, dan trigger sudah dipasang.', 'NFL 2026', 6);
}

/** Edit manual di sheet pada kolom penilaian → hitung total, catat editor & waktu (dibaca website sebagai "Diperbarui Pada"). */
function onSheetEdit(e) {
  var r = e.range;
  var sh = r.getSheet();
  if (sh.getName() !== prop_('SHEET_TAB', 'Pendaftar') || r.getRow() < 2) return;
  var first = colIndex_('scoreEssay');
  var last = colIndex_('notes');
  if (r.getLastColumn() < first || r.getColumn() > last) return;
  for (var row = r.getRow(); row <= r.getLastRow(); row++) {
    var s = sh.getRange(row, colIndex_('scoreEssay'), 1, 3).getValues()[0];
    var any = s.some(function (v) { return v !== ''; });
    sh.getRange(row, colIndex_('totalScore')).setValue(any ? s.reduce(function (a, v) { return a + (Number(v) || 0); }, 0) : '');
    sh.getRange(row, colIndex_('reviewedBy')).setValue(Session.getActiveUser().getEmail() || 'Spreadsheet');
    sh.getRange(row, colIndex_('updatedAt')).setValue(new Date().toISOString());
  }
}

function rowObject_(sh, row) {
  var values = sh.getRange(row, 1, 1, COLUMNS.length).getValues()[0];
  var o = {};
  COLUMNS.forEach(function (c, i) { o[c[0]] = values[i]; });
  return o;
}

function sendDecisionRow_(sh, row) {
  var o = rowObject_(sh, row);
  if (!o.id || FINAL.indexOf(o.status) < 0 || o.decisionEmailSentAt) return false;
  sendDecisionEmail_(o.email, o.fullName, o.id, o.status);
  sh.getRange(row, colIndex_('decisionEmailSentAt')).setValue(new Date().toISOString());
  return true;
}

function sendDecisionForSelection() {
  var ui = SpreadsheetApp.getUi();
  var sh = sheet_();
  var range = SpreadsheetApp.getActiveRange();
  if (!range || range.getSheet().getName() !== sh.getName()) { ui.alert('Pilih baris pendaftar pada tab "' + sh.getName() + '".'); return; }
  var sent = 0;
  for (var row = Math.max(2, range.getRow()); row <= range.getLastRow(); row++) if (sendDecisionRow_(sh, row)) sent++;
  ui.alert(sent + ' email hasil terkirim. (Baris yang belum diputuskan atau sudah pernah dikirimi dilewati.)');
}

function sendDecisionBatch() {
  var ui = SpreadsheetApp.getUi();
  var sh = sheet_();
  if (ui.alert('Kirim email hasil ke SEMUA pendaftar yang statusnya sudah Lolos/Cadangan/Tidak Lolos dan belum dikirimi?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  var sent = 0, failed = 0;
  for (var row = 2; row <= sh.getLastRow(); row++) {
    if (MailApp.getRemainingDailyQuota() < 1) { ui.alert('Kuota email harian habis. Lanjutkan besok.'); break; }
    try { if (sendDecisionRow_(sh, row)) sent++; } catch (err) { failed++; console.error('Baris ' + row + ': ' + err); }
  }
  ui.alert('Terkirim: ' + sent + '. Gagal: ' + failed + '.');
}
