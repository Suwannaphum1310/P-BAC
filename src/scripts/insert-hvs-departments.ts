import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://adqfgtizpkonkfpkaquk.supabase.co';
const SUPABASE_KEY = 'sb_publishable_LjgjQxFJ_HRjEhuLYrVMKA_BMvTlFVz';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const HVS_DEPTS = [
  { name: 'ช่างยนต์ (ปวส.)', code: 'AUTO-HV' },
  { name: 'อิเล็กทรอนิกส์ (ปวส.)', code: 'ELEC-HV' },
  { name: 'เทคโนโลยีธุรกิจดิจิทัล (ปวส.)', code: 'DBT-HV' },
  { name: 'การจัดการงานบริการสถานพยาบาล (ปวส.)', code: 'HSM-HV' },
  { name: 'การบัญชี (ปวส.)', code: 'ACCT-HV' },
];

async function main() {
  const tempEmail = `admin_setup_${Date.now()}@pbac.ac.th`;
  const password = 'Password@123456';

  console.log('Signing up temporary authenticated user:', tempEmail);
  const { data: signData, error: signErr } = await supabase.auth.signUp({
    email: tempEmail,
    password,
  });

  console.log('SIGNUP RESULT:', signData?.user?.id, signData?.session ? 'has session' : 'no session', signErr);

  if (signData?.session) {
    console.log('Inserting HVS departments with authenticated session...');
    const { data: ins, error: insErr } = await supabase.from('departments').insert(HVS_DEPTS).select();
    console.log('INSERT RESULT:', ins, insErr);
  }
}

main();
