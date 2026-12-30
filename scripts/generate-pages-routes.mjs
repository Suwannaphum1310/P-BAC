/**
 * GitHub Pages has no server-side SPA rewrites. Copy the built index.html into
 * a directory for every static route so deep links and refreshes return HTTP 200
 * (e.g. /P-BAC/login/ serves dist/login/index.html), and keep 404.html as the
 * catch-all fallback for dynamic or unknown routes.
 */
import { copyFile, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { staticRoutes } from './pages-routes.mjs';

const distDir = path.resolve(process.cwd(), 'dist');
const indexFile = path.join(distDir, 'index.html');

await stat(indexFile);

for (const route of staticRoutes) {
  const targetDir = path.join(distDir, ...route.split('/'));
  await mkdir(targetDir, { recursive: true });
  await copyFile(indexFile, path.join(targetDir, 'index.html'));
}

await copyFile(indexFile, path.join(distDir, '404.html'));
console.log(`Generated ${staticRoutes.length} static route entries and 404.html fallback in dist/`);
