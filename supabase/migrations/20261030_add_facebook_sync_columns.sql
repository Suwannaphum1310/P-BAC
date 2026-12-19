-- Add columns to track Facebook-synced news
ALTER TABLE news ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'manual';
ALTER TABLE news ADD COLUMN IF NOT EXISTS facebook_post_id TEXT;
ALTER TABLE news ADD COLUMN IF NOT EXISTS facebook_post_url TEXT;

-- Add unique constraint to prevent duplicate Facebook posts
CREATE UNIQUE INDEX IF NOT EXISTS news_facebook_post_id_unique ON news (facebook_post_id) WHERE facebook_post_id IS NOT NULL;

-- Comment for documentation
COMMENT ON COLUMN news.source IS 'Source of the news: manual (admin created) or facebook (auto-synced)';
COMMENT ON COLUMN news.facebook_post_id IS 'Facebook post ID to prevent duplicate syncs';
COMMENT ON COLUMN news.facebook_post_url IS 'Direct link to the original Facebook post';
