const sites = new Map([
  ['https://pbaccollege-code.github.io', 'https://pbaccollege-code.github.io/P-BAC/'],
  ['https://suwannaphum1310.github.io', 'https://suwannaphum1310.github.io/P-BAC/'],
]);

type Config = { url?: string; serviceKey?: string; mailKey?: string; sender?: string };

export async function handleRecovery(req: Request, config: Config, send: typeof fetch, defer?: (job: Promise<void>) => void) {
  const origin = req.headers.get('origin') ?? '';
  const native = ['capacitor://localhost', 'https://localhost', 'http://localhost'].includes(origin);
  const site = sites.get(native ? 'https://pbaccollege-code.github.io' : origin);
  if (!site) return new Response(null, { status: 403 });
  const headers = {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Cache-Control': 'no-store',
    'Vary': 'Origin',
  };
  const reply = (status: number) => Response.json({ accepted: status === 202 }, { status, headers });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'POST') return reply(405);
  const { url, serviceKey, mailKey, sender } = config;
  if (!url || !serviceKey || !mailKey || !sender) return reply(503);
  const body = await req.json().catch(() => null);
  const id = typeof body?.studentId === 'string' ? body.studentId.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  if (!id || id.length > 80 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply(400);

  // Only the database chooses the destination. Never log the request, grant or provider response.
  try {
    const issued = await send(url + '/rest/v1/rpc/issue_student_recovery', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000),
      headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ _student_id: id, _email: email }),
    });
    if (!issued.ok) return reply(503);
    const grant = await issued.json();
    if (!grant) return reply(202);
    if (!/^[a-f0-9]{32}$/.test(grant.code) || grant.email.toLowerCase() !== email.toLowerCase()) return reply(503);
    const link = site + 'student-login/#student_reset=' + grant.code;
    const delivery = send('https://api.brevo.com/v3/smtp/email', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000),
      headers: { 'api-key': mailKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender: { name: 'P-BAC Student Portal', email: sender },
        to: [{ email: grant.email }],
        subject: 'ตั้งรหัสผ่านใหม่สำหรับนักศึกษา P-BAC',
        textContent: [
          'เปิดลิงก์นี้เพื่อตั้งรหัสผ่านใหม่ภายใน 15 นาที ใช้ได้ครั้งเดียว',
          link,
          'หากเปิดไม่ได้ ให้เลือก ลืมรหัสผ่าน → มีรหัสกู้คืนแล้ว แล้ววางรหัสนี้',
          grant.code,
          'อย่าส่งต่อรหัสหรือลิงก์นี้ หากไม่ได้ขอเปลี่ยนรหัสผ่าน ให้ละเว้นอีเมลนี้',
        ].join('\n\n'),
      }),
    }).then(response => {
      if (!response.ok) console.error('Student recovery delivery failed', response.status);
    }).catch(() => console.error('Student recovery delivery failed'));
    if (defer) defer(delivery); else await delivery;
  } catch {
    console.error('Student recovery unavailable');
    return reply(503);
  }
  // Keep the response identical on unknown, shared, throttled and deliverable accounts.
  return reply(202);
}
