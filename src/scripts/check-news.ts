import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://adqfgtizpkonkfpkaquk.supabase.co';
const SUPABASE_KEY = 'sb_publishable_LjgjQxFJ_HRjEhuLYrVMKA_BMvTlFVz';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function check() {
  const { data, error } = await supabase.from('news').select('*').limit(5);
  
  if (error) {
    console.error('Error fetching news:', error.message);
    return;
  }
  
  console.log(`Fetched ${data?.length || 0} news rows.`);
  if (data && data.length > 0) {
    console.log('Columns in news table:', Object.keys(data[0]));
    console.log('\nSample row 0:', JSON.stringify(data[0], null, 2));
    data.forEach((item, i) => {
      console.log(`[${i}] title: "${item.title}" | category: "${item.category}" | date: "${item.created_at || item.date}"`);
    });
  }
}

check().catch(console.error);
