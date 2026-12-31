import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { handleRecovery } from './handler.ts';

Deno.serve((request) => handleRecovery(request, {
  url: Deno.env.get('SUPABASE_URL'),
  serviceKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
  mailKey: Deno.env.get('BREVO_API_KEY'),
  sender: Deno.env.get('BREVO_SENDER_EMAIL'),
}, fetch, job => EdgeRuntime.waitUntil(job)));
