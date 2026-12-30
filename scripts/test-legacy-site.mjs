// node --test scripts/test-legacy-site.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { staticRoutes } from './pages-routes.mjs';

const { legacy, college } = JSON.parse(await readFile(new URL('../src/utils/deployment.json', import.meta.url)));
const builder = fileURLToPath(new URL('./build-legacy-site.mjs', import.meta.url));

test('Pages migration bundle', async t => {
  const temp = await mkdtemp(path.join(tmpdir(), 'pbac-pages-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const dir = path.join(temp, 'legacy-pages');
  const build = () => execFileSync(process.execPath, [builder, dir], { stdio: 'pipe' });
  build();
  assert.throws(build, /Command failed/);
  const html = await readFile(path.join(dir, 'index.html'), 'utf8');
  const script = html.match(/<script>([\s\S]+?)<\/script>/)[1];
  assert.equal(await readFile(path.join(dir, '404.html'), 'utf8'), html);
  assert.match(html, /content="no-referrer"/);
  const removed = [];
  const caches = {
    keys: async () => ['workbox-precache-v2-' + legacy, 'workbox-precache-v2-' + college, 'other'],
    delete: async key => removed.push(key),
  };
  async function navigate(href, onLine = true) {
    let destination;
    const link = {};
    await vm.runInNewContext(script, {
      URL, caches, setTimeout: resolve => resolve(), location: { href, replace: to => { destination = to; } },
      navigator: { onLine }, document: { querySelector: () => link },
    });
    return [destination, link.href];
  }
  const app = await readFile(new URL('../src/App.tsx', import.meta.url), 'utf8');
  for (const [, route] of app.matchAll(/path="\/([^"]+)"/g)) {
    if (route !== 'teacher/:id') assert(staticRoutes.includes(route), route);
  }
  for (const route of ['', ...staticRoutes]) {
    assert.equal(await readFile(path.join(dir, route, 'index.html'), 'utf8'), html);
    const expected = college + route;
    assert.deepEqual(await navigate(legacy + route + (route ? '/' : '')), [expected, expected]);
  }
  const id = '12345678-1234-1234-1234-123456789012';
  for (const [input, expected] of [
    ['teacher/' + id, 'teacher/' + id],
    ['login?email=test&from=student&code=secret#access_token=test', 'login?from=student'],
    ['student-login?studentId=123&from=teacher', 'student-login?from=teacher'],
    ['dashboard/grades?next=https://example.org', 'dashboard/grades'],
    ['//example.org', ''], ['%2F%2Fexample.org', ''], ['unknown', ''],
  ]) assert.equal((await navigate(legacy + input))[0], college + expected);
  assert.deepEqual(await navigate(legacy + 'news', false), [undefined, college + 'news']);
  assert.deepEqual(await navigate(college), [undefined, undefined]);
  assert.deepEqual(await navigate(new URL('/other/', legacy).href), [undefined, undefined]);
  assert(removed.length > 0 && removed.every(k => k === 'workbox-precache-v2-' + legacy));
  const sw = await readFile(path.join(dir, 'sw.js'), 'utf8');
  for (const scope of [legacy, college, new URL('/other/', legacy).href]) {
    const events = {};
    let retired = false;
    removed.length = 0;
    const self = {
      location: new URL(scope), registration: { scope, unregister() { retired = true; } },
      addEventListener: (key, fn) => { events[key] = fn; },
    };
    vm.runInNewContext(sw, { self, caches, URL });
    await events.activate?.({ waitUntil: p => p });
    assert.equal(retired, scope === legacy);
    assert.deepEqual(removed, scope === legacy ? ['workbox-precache-v2-' + legacy] : []);
  }
});
