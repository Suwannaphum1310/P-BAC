// Node 24+. No network or project credentials required.
import assert from 'node:assert/strict';
import { handleRecovery } from '../supabase/functions/student-recovery/handler.ts';

const config = { url: 'https://db.invalid', serviceKey: 'mock', mailKey: 'mock', sender: 'qa@example.invalid' };
const email = 'student@example.invalid';
const code = 'a'.repeat(32);
const body = { studentId: 'QA', email, redirectTo: 'https://other.invalid' };
for (const origin of ['https://pbaccollege-code.github.io', 'https://suwannaphum1310.github.io']) {
  const request = (payload = body, host = origin, method = 'POST') => new Request(config.url, {
    method, headers: { origin: host }, body: method === 'POST' ? JSON.stringify(payload) : undefined,
  });
  let calls = 0;
  let mail;
  let grant = { email, code };
  const send = async (url, init) => {
    calls++;
    if (url === config.url + '/rest/v1/rpc/issue_student_recovery') {
      assert.deepEqual(JSON.parse(init.body), { _student_id: 'QA', _email: email });
      return Response.json(grant);
    }
    assert.equal(url, 'https://api.brevo.com/v3/smtp/email');
    assert.equal(init.headers['api-key'], config.mailKey);
    mail = JSON.parse(init.body);
    return Response.json({}, { status: 201 });
  };
  assert.equal((await handleRecovery(request(body, 'https://other.invalid'), config, send)).status, 403);
  assert.equal((await handleRecovery(request(body, origin, 'OPTIONS'), config, send)).status, 204);
  assert.equal((await handleRecovery(request({}), config, send)).status, 400);
  assert.equal((await handleRecovery(request(), {}, send)).status, 503);
  assert.equal(calls, 0);
  let pending;
  const accepted = await handleRecovery(request(), config, send, job => { pending = job; });
  assert.ok(pending);
  await pending;
  assert.equal(accepted.status, 202);
  assert.equal(accepted.headers.get('Access-Control-Allow-Origin'), origin);
  assert.deepEqual(await accepted.json(), { accepted: true });
  assert.deepEqual(mail.to, [{ email }]);
  assert.ok(mail.textContent.includes(origin + '/P-BAC/student-login/#student_reset=' + code));
  assert.ok(!mail.textContent.includes('other.invalid'));
  grant = null;
  const unknown = await handleRecovery(request(), config, send);
  assert.equal(unknown.status, 202);
  assert.deepEqual(await unknown.json(), { accepted: true });
  grant = { email: 'wrong@example.invalid', code };
  assert.equal((await handleRecovery(request(), config, send)).status, 503);
  assert.equal(calls, 4);
  console.log(origin, 'student recovery mail tests passed');
}
