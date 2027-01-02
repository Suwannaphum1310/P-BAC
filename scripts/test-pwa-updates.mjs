// Run with node --test scripts/test-pwa-updates.mjs. No network or database access.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../src/lib/pwaUpdates.ts', import.meta.url), 'utf8');
const code = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const settle = () => new Promise(resolve => setImmediate(resolve));

async function setup(base = '/P-BAC/') {
  const listeners = {};
  const state = { reloads: 0, updates: 0, version: 'A', fields: [], dialog: false, now: 0 };
  const origin = 'https://example.invalid';
  const listen = (event, fn) => { listeners[event] = fn; };
  const workers = {
    controller: { scriptURL: origin + base + 'sw.js' }, addEventListener: listen,
    async register(url, options) {
      state.registered = [url, options.scope, options.updateViaCache];
      return { update: async () => { state.updates++; } };
    },
  };
  const location = { origin, pathname: base + 'dashboard', hash: '', search: '', reload() { state.reloads++; } };
  const document = {
    hidden: false, addEventListener: listen,
    querySelector(selector) {
      if (selector.startsWith('script')) return { src: origin + base + 'assets/A.js' };
      return state.dialog && selector === '[role="dialog"]';
    },
    querySelectorAll: () => state.fields,
  };
  const storage = new Map();
  const context = {
    URL, URLSearchParams, Date: { now: () => state.now }, location, document, exports: {},
    require: () => ({ BASE_URL: base, stripBase: path => '/' + path.slice(base.length) }),
    navigator: { onLine: true, serviceWorker: workers },
    sessionStorage: { getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v), removeItem: k => storage.delete(k) },
    window: {
      addEventListener: listen, clearTimeout() {},
      setInterval(fn, ms) { state.interval = ms; listeners.tick = fn; },
      setTimeout(fn) { listeners.retry = fn; },
    },
    fetch: async url => {
      state.request = url.href;
      if (state.fail) throw Error('offline');
      return { ok: true, text: async () => `<script type="module" crossorigin src="${base}assets/${state.version}.js"></script>` };
    },
  };
  runInNewContext(code, context);
  context.exports.startPwaUpdates();
  await settle();
  const emit = async (event, data) => { await listeners[event](data); await settle(); };
  return { state, emit, document, location, navigator: context.navigator };
}

test('root and project scopes, first activation and duplicate events', async () => {
  for (const base of ['/', '/P-BAC/']) {
    const { state, emit } = await setup(base);
    const scope = 'https://example.invalid' + base;
    assert.deepEqual(state.registered, [scope + 'sw.js', scope, 'none']);
    assert.equal(state.request, scope + 'index.html');
    await emit('controllerchange');
    assert.equal(state.reloads, 0);
    state.version = 'B';
    await emit('controllerchange');
    await emit('controllerchange');
    assert.equal(state.reloads, 1);
  }
});

test('throttle focus, skip background checks and retry on reconnect', async () => {
  const { state, emit, document, navigator } = await setup();
  await emit('focus');
  assert.equal(state.updates, 0);
  document.hidden = true;
  state.now = state.interval;
  await emit('tick');
  assert.equal(state.updates, 0);
  document.hidden = false;
  await emit('visibilitychange');
  await emit('focus');
  assert.equal(state.updates, 1);
  state.fail = true;
  await emit('pageshow', { persisted: true });
  assert.equal(state.updates, 2);
  navigator.onLine = false;
  state.fail = false;
  state.version = 'B';
  await emit('controllerchange');
  assert.equal(state.reloads, 0);
  navigator.onLine = true;
  await emit('online');
  assert.equal(state.reloads, 1);
});

test('defer sensitive routes, forms and portal dialogs until safe', async () => {
  for (const route of ['register','login/reset-password','profile','dashboard/grades','dashboard/attendance','dashboard/term']) {
    const { state, location, emit } = await setup();
    location.pathname = '/P-BAC/' + route;
    state.version = 'B';
    await emit('controllerchange');
    assert.equal(state.reloads, 0);
    location.pathname = '/P-BAC/dashboard';
    state.dialog = true;
    await emit('retry');
    assert.equal(state.reloads, 0);
    location.pathname = '/P-BAC/news';
    state.fields = [{ value: 'draft' }];
    await emit('retry');
    assert.equal(state.reloads, 0);
    state.fields = [];
    await emit('retry');
    assert.equal(state.reloads, 1);
  }
});
