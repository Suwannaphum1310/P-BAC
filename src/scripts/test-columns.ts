import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://adqfgtizpkonkfpkaquk.supabase.co';
const SUPABASE_KEY = 'sb_publishable_LjgjQxFJ_HRjEhuLYrVMKA_BMvTlFVz';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function testColumns() {
  const columnsToTest = ['facebook_embed', 'source', 'facebook_post_id', 'facebook_post_url'];
  
  for (const col of columnsToTest) {
    const { error } = await supabase.from('news').select(col).limit(1);
    if (error) {
      console.log(`Column [${col}]: ❌ NOT PRESENT (${error.message})`);
    } else {
      console.log(`Column [${col}]: ✅ EXISTS`);
    }
  }
}

testColumns().catch(console.error);
