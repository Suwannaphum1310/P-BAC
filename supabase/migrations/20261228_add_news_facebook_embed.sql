-- Optional Facebook embed HTML for news. Existing posts keep NULL until an embed is supplied.
ALTER TABLE public.news ADD COLUMN IF NOT EXISTS facebook_embed text;

COMMENT ON COLUMN public.news.facebook_embed IS 'เก็บโค้ด Facebook Embed สำหรับแสดงโพสต์ในข่าว';
