import { supabase } from '@/integrations/supabase/client';

const columns = 'id, title, content, image_url, source, category, facebook_post_url, created_at';

function queryPublishedNews<T extends string>(select: T) {
  return supabase
    .from('news')
    .select(select)
    .eq('is_published', true)
    .not('category', 'in', '("ปฏิทินการศึกษา","academic_calendar")')
    .order('created_at', { ascending: false });
}

export async function fetchPublishedNews() {
  const result = await queryPublishedNews(`${columns}, facebook_embed`);
  const { error } = result;
  // Older databases may not have the optional Facebook embed column yet.
  if (!error || error.code !== '42703' || !/\bfacebook_embed\b/i.test(error.message)) {
    return result;
  }

  const fallback = await queryPublishedNews(columns);
  if (fallback.error) return fallback;
  return { ...fallback, data: fallback.data.map(row => ({ ...row, facebook_embed: null })) };
}
