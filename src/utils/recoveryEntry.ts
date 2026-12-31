import { stripBase, withBase } from './basePath';

// Remove the fragment before any router, auth client or analytics can read it.
function readStudentCode() {
  if (stripBase(location.pathname).replace(/\/$/, '') !== '/student-login') return;
  const value = new URLSearchParams(location.hash.slice(1)).get('student_reset');
  if (value === null) return;
  history.replaceState(null, '', location.pathname);
  return /^[a-f0-9]{32}$/.test(value) ? value : 'invalid';
}
export const studentRecoveryCode = readStudentCode();

// Run before the normal Supabase client can persist a recovery session over
// the account already signed in on this device. Signup links stay untouched.
function readRecoveryLink() {
  if (location.protocol === 'file:') return;
  const path = stripBase(location.pathname).replace(/\/$/, '');
  const hash = new URLSearchParams(location.hash.slice(1));
  const query = new URLSearchParams(location.search);
  const requested = hash.get('type') === 'recovery';
  // Supabase omits the action type on expired implicit links.
  const expired = !path && [hash, query].some(p => p.get('error_code') === 'otp_expired');
  if (requested || expired || path === '/login/reset-password') {
    history.replaceState(null, '', withBase('/login/reset-password/'));
    const access_token = hash.get('access_token');
    const refresh_token = hash.get('refresh_token');
    if (requested && !expired && !hash.has('error') && access_token && refresh_token) {
      return { access_token, refresh_token };
    }
  }
}

let pending = readRecoveryLink();
export function takeRecoveryLink() {
  const link = pending;
  pending = undefined;
  return link;
}
