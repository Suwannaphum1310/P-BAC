// Run with Node 24+ from the project root. Does not contact Supabase.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { canVisit, duties, resolveAccess } from '../src/utils/staffAccess.ts';

const base = ['/dashboard', '/dashboard/grades', '/dashboard/attendance', '/dashboard/schedule'];
const byDuty = {
  news: ['news'], slides: ['hero-slides'], calendar: ['calendar'], documents: ['documents'],
  registrar: ['students', 'applications'], academic: ['subjects', 'programs', 'rooms', 'term'], personnel: ['teachers'],
};
const management = ['registrar', 'academic', 'personnel'];
const ownerOnly = ['/dashboard/user-roles'];
const links = Object.values(byDuty).flat().map(name => '/dashboard/' + name);
const all = [...base, ...links, ...ownerOnly].sort();

test('Menu, guarded dashboard routes and permissions stay in sync', () => {
  const read = relative => readFileSync(new URL(relative, import.meta.url), 'utf8');
  const routes = Array.from(read('../src/App.tsx').matchAll(/path="(\/dashboard[^"]*)" element=\{\s*<ProtectedRoute/g), m => m[1]);
  const menu = Array.from(read('../src/components/AdminLayout.tsx').matchAll(/href: '(\/dashboard[^']*)'/g), m => m[1]);
  assert.deepEqual(routes.sort(), all);
  assert.deepEqual(menu.sort(), all);
  assert.deepEqual([...duties].sort(), Object.keys(byDuty).sort());
});

test('Legacy roles, unknown paths and students have safe defaults', () => {
  const owner = resolveAccess('admin');
  assert.equal(owner.level, 'super_admin');
  assert.deepEqual(all.filter(path => canVisit(owner, path)), all);
  assert.deepEqual(all.filter(path => canVisit(resolveAccess('teacher'), path)), [...base].sort());
  for (const role of [null, 'guest', 'super_admin', 'student']) {
    const account = resolveAccess(role, { level: 'admin', duties });
    assert.ok(all.every(path => !canVisit(account, path)));
  }
  for (const path of ['/dashboard/unregistered', '/dashboard/database', '/dashboard/studio/']) {
    assert.equal(canVisit(owner, path), false);
  }
  assert.equal(canVisit(resolveAccess('teacher'), '/DASHBOARD/GRADES/'), true);
  assert.equal(canVisit(resolveAccess('teacher'), '/dashboard/database/'), false);
});

test('All 256 duty combinations for Teacher and Admin respect the same allowlist', () => {
  for (const level of ['teacher', 'admin']) {
    for (let mask = 0; mask < 2 ** duties.length; mask++) {
      const assigned = duties.filter((_, bit) => mask & (1 << bit));
      const access = resolveAccess('teacher', { level, duties: [...assigned, 'owner', 'invalid'] });
      const allowed = assigned.filter(d => level === 'admin' || !management.includes(d));
      assert.equal(access.level, level);
      assert.deepEqual(access.duties, allowed);
      const expected = [...base, ...allowed.flatMap(d => byDuty[d]).map(name => '/dashboard/' + name)].sort();
      assert.deepEqual(all.filter(path => canVisit(access, path)), expected);
    }
  }
});
