// Run with node --test scripts/test-attendance-refresh.mjs. No external requests.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const code = ts.transpileModule(readFileSync(new URL('../src/lib/attendanceRefresh.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;

function setup() {
  const timers = new Map(), events = new Map();
  const state = { rows: [], probes: 0, pages: 0, now: 0, busy: false, online: true };
  const listen = {
    addEventListener: (k, f) => events.set(k, f),
    removeEventListener: k => events.delete(k),
  };
  const query = {
    select(cols, options) { state.cols = cols; state.count = options.count; return this; },
    eq(k, v) { assert.equal(k, 'schedule_entry_id'); assert.equal(v, 'class'); return this; },
    gte(k, v) { assert.equal(v, '2026-12-01T00:00:00+07:00'); return this; },
    lt(k, v) { assert.equal(v, '2027-01-01T00:00:00+07:00'); return this; },
    order() { return this; },
    limit(n) {
      assert.equal(state.cols, 'revision');
      assert.equal(state.count, 'exact');
      assert.equal(n, 1);
      state.probes++;
      return { data: state.rows.slice(0, n), count: state.rows.length, error: state.error };
    },
    range(a, b) {
      state.pages++;
      return { data: state.rows.slice(a, b + 1), error: state.error };
    },
  };
  const api = {};
  const document = { ...listen, hidden: false };
  runInNewContext(code, {
    exports: api, require: () => ({ supabase: { from: () => query } }),
    Date: class extends Date { static now() { return state.now; } },
    window: { ...listen, setTimeout(f, ms) { timers.set(f, ms); return f; }, clearTimeout: f => timers.delete(f) },
    navigator: { get onLine() { return state.online; } }, document,
  });
  const tick = async ms => {
    assert.equal(timers.size, 1);
    const [[f, delay]] = timers;
    assert.equal(delay, ms);
    timers.delete(f);
    state.now += ms;
    await f();
  };
  const read = (prev = '', valid = () => true) => api.readAttendance('class', '2026-12-31', prev, valid);
  return { state, read, timers, events, document, tick, watch: api.watchAttendance };
}

test('idle class transfers no rows beyond the single revision, including empty classes', async () => {
  const { state, read } = setup();
  const first = await read();
  assert.equal(await read(first.version), null);
  state.rows = [{ id: '1', revision: 'a' }];
  const next = await read(first.version);
  assert.equal(await read(next.version), null);
  assert.equal(state.pages, 2);
  assert.equal(state.probes, 3);
});

test('second site updates a row, deletes an older row and clears the last one', async () => {
  const { state, read } = setup();
  state.rows = [{ id: '1', revision: 'a' }, { id: '2', revision: 'b' }];
  const first = await read();
  state.rows[0] = { id: '1', revision: 'c', status: 'late' };
  const changed = await read(first.version);
  assert.equal(changed.records[0].status, 'late');
  state.rows.pop();
  const removed = await read(changed.version);
  assert.equal(removed.records.length, 1);
  state.rows.pop();
  assert.equal((await read(removed.version)).records.length, 0);
});

test('pagination, cancelled requests and overlapping pages', async () => {
  const { state, read } = setup();
  state.rows = Array.from({ length: 501 }, (_, id) => ({ id, revision: String(id) }));
  assert.equal((await read()).records.length, 501);
  assert.equal(state.pages, 2);
  assert.equal(await read('old', () => false), undefined);
  assert.equal(state.pages, 2);
  let active = true;
  const late = read('', () => active);
  active = false;
  assert.equal(await late, undefined);
  assert.equal(state.pages, 3);
  state.rows[500] = state.rows[0];
  await assert.rejects(read(), /pagination/);
});

test('temporary API failure does not consume a changed version', async () => {
  const { state, read } = setup();
  state.error = new Error('offline');
  await assert.rejects(read('1:a'), /offline/);
  state.error = null;
  assert.equal((await read('1:a')).records.length, 0);
});

test('no requests when hidden, offline, editing or unmounted; resume events coalesce', async () => {
  const { watch, tick, state, timers, events, document } = setup();
  let checks = 0;
  const stop = watch(async () => { checks++; }, () => state.busy);
  await tick(60000);
  state.busy = true;
  await tick(60000);
  await tick(3000);
  assert.equal(checks, 1);
  state.busy = false;
  await tick(3000);
  document.hidden = true;
  events.get('visibilitychange')();
  assert.equal(timers.size, 0);
  state.online = false;
  document.hidden = false;
  events.get('focus')();
  assert.equal(timers.size, 0);
  state.online = true;
  for (const name of ['online', 'focus', 'pageshow']) events.get(name)();
  await tick(15000);
  assert.equal(checks, 3);
  stop();
  assert.equal(events.size + timers.size, 0);
});

test('a slow response cannot overlap another check or restart a closed class', async () => {
  const { watch, tick, timers, events } = setup();
  let finish;
  const stop = watch(() => new Promise(resolve => { finish = resolve; }), () => false);
  const pending = tick(60000);
  events.get('focus')();
  assert.equal(timers.size, 0);
  stop();
  finish();
  await pending;
  assert.equal(timers.size, 0);
});
