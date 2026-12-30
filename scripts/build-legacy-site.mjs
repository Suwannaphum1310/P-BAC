// Explicit, standalone output. Never runs during the regular Vite/Pages build.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { staticRoutes } from './pages-routes.mjs';

const { legacy, college } = JSON.parse(await readFile(new URL('../src/utils/deployment.json', import.meta.url)));
const [oldSite, newSite] = [legacy, college].map(value => new URL(value));
if (oldSite.origin === newSite.origin || [oldSite, newSite].some(url =>
  url.protocol !== 'https:' || url.pathname !== '/P-BAC/' || url.href !== url.origin + url.pathname)) {
  throw new Error('Invalid Pages migration configuration');
}
const output = process.argv[2];
if (!output || path.basename(output) !== 'legacy-pages') {
  throw new Error('Specify a new directory named legacy-pages, separate from dist');
}
await mkdir(output); // Refuse to overwrite any existing directory.

async function cleanPrecache(source) {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k.startsWith('workbox-precache-') && k.endsWith('-' + source))
    .map(k => caches.delete(k)));
}

async function redirect(source, target, routes) {
  const current = new URL(location.href);
  const old = new URL(source);
  const link = document.querySelector('a');
  if (current.origin !== old.origin || !current.pathname.startsWith(old.pathname)) return;
  const route = current.pathname.slice(old.pathname.length).replace(/\/$/, '');
  const teacher = /^teacher\/[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(route);
  const dest = new URL(target);
  if (routes.includes(route) || teacher) dest.pathname += route;
  // Do not carry account, reset, OAuth, free-text or fragment data across origins.
  const from = current.searchParams.get('from');
  if ((route === 'login' && from === 'student') || (route === 'student-login' && from === 'teacher')) {
    dest.searchParams.set('from', from);
  }
  link.href = dest.href;
  // Also handle users who arrive before the old worker finishes retiring.
  await Promise.race([
    cleanPrecache(source).catch(() => {}),
    new Promise(resolve => setTimeout(resolve, 1200)),
  ]);
  if (navigator.onLine) location.replace(dest.href);
}

const html = `<!doctype html>
<html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer"><meta name="robots" content="noindex">
<title>เว็บไซต์ใหม่ของ P-BAC</title>
<style>body{margin:0;background:#0b142a;color:white;font:1rem/1.7 system-ui;display:grid;place-items:center;min-height:100vh}main{padding:24px;max-width:32rem}a{display:inline-block;padding:.8rem 1.25rem;background:#ffb332;color:#10182b;font-weight:bold;border-radius:14px}</style></head>
<body><main><strong>P-BAC</strong><h1>เว็บไซต์วิทยาลัยย้ายแล้ว</h1>
<p>หากหน้าใหม่ไม่เปิด กรุณาตรวจสอบอินเทอร์เน็ตแล้วกดปุ่มด้านล่าง คุณอาจต้องเข้าสู่ระบบอีกครั้ง</p>
<a href="${college}" rel="noreferrer">ไปเว็บไซต์ใหม่</a></main>
<script>${cleanPrecache};(${redirect})(${JSON.stringify(legacy)},${JSON.stringify(college)},${JSON.stringify(staticRoutes)})</script></body></html>`;

for (const route of ['', ...staticRoutes]) {
  const dir = path.join(output, route);
  if (route) await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'index.html'), html);
}
await writeFile(path.join(output, '404.html'), html);

// Retire only the old worker. No forced tab reload, no deletion of shared runtime caches.
function retire(source) {
  if (self.registration.scope !== source || self.location.origin !== new URL(source).origin) return;
  self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
  self.addEventListener('activate', event => event.waitUntil((async () => {
    try {
      await cleanPrecache(source);
    } finally {
      await self.registration.unregister();
    }
  })()));
}
await writeFile(path.join(output, 'sw.js'), `${cleanPrecache};(${retire})(${JSON.stringify(legacy)});\n`);
console.log('Legacy site created in', output);
