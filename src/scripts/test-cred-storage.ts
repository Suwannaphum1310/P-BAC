import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://adqfgtizpkonkfpkaquk.supabase.co';
const supabaseKey = 'sb_publishable_LjgjQxFJ_HRjEhuLYrVMKA_BMvTlFVz';
const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
  // Test reading students
  const { data: students } = await supabase.from('students').select('id, student_id, address, phone');
  console.log('Students:', students?.length);

  // Check if we can store credentials in students table
  // For example, in students table we have 'address', 'phone'
  // Or in a news record with category 'student_auth'
}

main();

