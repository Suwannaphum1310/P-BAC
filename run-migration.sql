-- ============================================
-- P-BAC Teacher System Migration
-- รันใน Supabase Dashboard > SQL Editor
-- ============================================

-- 1) เพิ่มฟิลด์ใหม่ใน teachers table
ALTER TABLE public.teachers
ADD COLUMN IF NOT EXISTS avatar_url TEXT,
ADD COLUMN IF NOT EXISTS position TEXT,
ADD COLUMN IF NOT EXISTS bio TEXT,
ADD COLUMN IF NOT EXISTS education TEXT,
ADD COLUMN IF NOT EXISTS specialization TEXT,
ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- RLS teachers
DROP POLICY IF EXISTS "Anyone can view teachers" ON public.teachers;
DROP POLICY IF EXISTS "Authenticated users can insert teachers" ON public.teachers;
DROP POLICY IF EXISTS "Authenticated users can update teachers" ON public.teachers;
DROP POLICY IF EXISTS "Authenticated users can delete teachers" ON public.teachers;

CREATE POLICY "Public can view active teachers" ON public.teachers FOR SELECT USING (is_active = true);
CREATE POLICY "Authenticated can view all teachers" ON public.teachers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert teachers" ON public.teachers FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update teachers" ON public.teachers FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete teachers" ON public.teachers FOR DELETE TO authenticated USING (true);

-- Trigger teachers updated_at
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_teachers_updated_at') THEN
    CREATE TRIGGER update_teachers_updated_at
      BEFORE UPDATE ON public.teachers
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

