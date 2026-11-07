/**
 * Apps Script palsu untuk uji e2e: menjalankan Code.gs ASLI lewat harness (layanan Google ditiru di memori) dan
 * menyajikannya seperti Web App sungguhan: POST /exec → 302 → GET /echo/<id> (JSON). Dipakai juga untuk mencoba situs
 * secara lokal tanpa kredensial Google:  node tests/e2e/mock-apps-script.mjs   lalu  NEXT_PUBLIC_APPS_SCRIPT_URL=http://127.0.0.1:8787/exec
 *
 * Endpoint kendali (hanya di mock): GET /__state, POST /__reset, POST /__advance {ms}, POST /__props {k:v}, POST /__down {down:boolean},
 * POST /__seed {names:[…]} (mendaftarkan pendaftar tambahan langsung ke backend)
 */
import http from 'node:http';

const { createGas, validPayload } = await import('../gas/harness.ts');

const PORT = Number(process.env.PORT || 8787);
let gas = createGas({ props: { RECAPTCHA_DISABLED: '' } });
let offset = 0; // geser waktu (mis. lewati batas sesi 8 jam / jeda minimal pengisian)
let down = false;
const results = new Map();
let seq = 0;

const cors = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' };
const readBody = (req) => new Promise((resolve) => {
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
});

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (req.method === 'OPTIONS') {
      // Apps Script tidak menjawab preflight; jika klien memicunya, uji harus gagal.
      res.writeHead(405).end();
      return;
    }
    if (url.pathname === '/exec' && req.method === 'POST') {
      const body = await readBody(req);
      if (down) {
        res.writeHead(200, { 'Content-Type': 'text/html', ...cors }).end('<!doctype html><title>Error</title>Layanan Google tidak tersedia');
        return;
      }
      gas.clock.now = Date.now() + offset;
      const out = JSON.stringify(gas.raw(body));
      const id = String(++seq);
      results.set(id, out);
      res.writeHead(302, { Location: `/echo/${id}`, ...cors }).end();
      return;
    }
    if (url.pathname.startsWith('/echo/')) {
      const out = results.get(url.pathname.slice(6));
      results.delete(url.pathname.slice(6));
      res.writeHead(out ? 200 : 404, { 'Content-Type': 'application/json; charset=utf-8', ...cors }).end(out ?? '{}');
      return;
    }
    if (url.pathname === '/__state') {
      gas.clock.now = Date.now() + offset;
      res.writeHead(200, { 'Content-Type': 'application/json', ...cors }).end(JSON.stringify({ outbox: gas.outbox, rows: gas.rows(), logs: gas.logs }));
      return;
    }
    if (url.pathname === '/__reset') {
      gas = createGas({ props: { RECAPTCHA_DISABLED: '' } });
      offset = 0;
      down = false;
      res.writeHead(200, cors).end('ok');
      return;
    }
    if (url.pathname === '/__advance') {
      offset += JSON.parse(await readBody(req)).ms;
      res.writeHead(200, cors).end('ok');
      return;
    }
    if (url.pathname === '/__seed') {
      gas.clock.now = Date.now() + offset;
      const { names = [] } = JSON.parse((await readBody(req)) || '{}');
      const failed = [];
      names.forEach((fullName, i) => {
        const slug = fullName.toLowerCase().replace(/[^a-z]+/g, '.');
        const out = gas.call('register', validPayload(gas, { fullName, email: `${slug}${i}@example.com`, whatsapp: `08123450${String(i).padStart(4, '0')}`, schoolName: `SMA Negeri ${i + 2} Contoh`, province: 'Jawa Barat', city: 'Bandung' }));
        if (!out.ok) failed.push(out);
      });
      res.writeHead(failed.length ? 500 : 200, cors).end(JSON.stringify({ failed }));
      return;
    }
    if (url.pathname === '/__props') {
      for (const [k, v] of Object.entries(JSON.parse(await readBody(req)))) (v === null ? gas.props.delete(k) : gas.props.set(k, String(v)));
      res.writeHead(200, cors).end('ok');
      return;
    }
    if (url.pathname === '/__down') {
      down = Boolean(JSON.parse(await readBody(req)).down);
      res.writeHead(200, cors).end('ok');
      return;
    }
    res.writeHead(404, cors).end('not found');
  } catch (err) {
    res.writeHead(500, cors).end(String(err?.stack || err));
  }
}).listen(PORT, '127.0.0.1', () => console.log(`mock Apps Script di http://127.0.0.1:${PORT}/exec`));
