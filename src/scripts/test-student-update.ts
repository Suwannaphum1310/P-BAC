import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://adqfgtizpkonkfpkaquk.supabase.co';
const supabaseKey = 'sb_publishable_LjgjQxFJ_HRjEhuLYrVMKA_BMvTlFVz';
const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
  // Test if we can update a student with a custom field or if error occurs
  const { error } = await supabase.from('students').update({
    phone: '123456' // could we store initial password or hash?
  }).eq('student_id', '680001');

  console.log('Update phone test:', error?.message || 'success');
}

main();

