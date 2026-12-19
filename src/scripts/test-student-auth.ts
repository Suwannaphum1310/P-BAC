import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://adqfgtizpkonkfpkaquk.supabase.co';
const supabaseKey = 'sb_publishable_LjgjQxFJ_HRjEhuLYrVMKA_BMvTlFVz';
const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
  const email = '680001@student.pbac.ac.th';
  const password = 'password123';

  // 1. Try to sign in first
  const signInRes = await supabase.auth.signInWithPassword({ email, password });
  console.log('SignIn attempt:', { user: signInRes.data.user?.id, error: signInRes.error?.message });

  if (!signInRes.data.user) {
    // 2. Try to sign up
    const signUpRes = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: 'สมหมาย ใจดี',
          student_id: '680001'
        }
      }
    });
    console.log('SignUp attempt:', {
      user: signUpRes.data.user?.id,
      session: !!signUpRes.data.session,
      confirmed: signUpRes.data.user?.confirmed_at,
      error: signUpRes.error?.message
    });
  }
}

main();

