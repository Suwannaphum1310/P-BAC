-- Migration: Enhance teachers table + Add teacher_reviews system
-- วันที่: 2026-06-01

-- ============================================
-- ส่วนที่ 1: เพิ่มฟิลด์ใหม่ใน teachers table
-- ============================================
ALTER TABLE public.teachers
ADD COLUMN IF NOT EXISTS avatar_url TEXT,
ADD COLUMN IF NOT EXISTS position TEXT,
ADD COLUMN IF NOT EXISTS bio TEXT,
ADD COLUMN IF NOT EXISTS education TEXT,
ADD COLUMN IF NOT EXISTS specialization TEXT,
ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- RLS Policies สำหรับ teachers (public เห็นเฉพาะที่ active)
DROP POLICY IF EXISTS "Anyone can view teachers" ON public.teachers;

CREATE POLICY "Public can view active teachers"
ON public.teachers
FOR SELECT
USING (is_active = true);

CREATE POLICY "Authenticated users can view all teachers"
ON public.teachers
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert teachers"
ON public.teachers
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update teachers"
ON public.teachers
FOR UPDATE
TO authenticated
USING (true);

-- Trigger updated_at
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'update_teachers_updated_at'
  ) THEN
    CREATE TRIGGER update_teachers_updated_at
      BEFORE UPDATE ON public.teachers
      FOR EACH ROW
      EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

COMMENT ON TABLE public.teachers IS 'Faculty members of P-BAC college';
COMMENT ON COLUMN public.teachers.is_active IS 'Whether the teacher profile is publicly visible';
COMMENT ON COLUMN public.teachers.position IS 'Academic position (e.g., Professor, Lecturer)';
COMMENT ON COLUMN public.teachers.specialization IS 'Field of expertise/specialization';
COMMENT ON COLUMN public.teachers.display_order IS 'Sort order for public listing (0 = default)';

-- ============================================
-- ส่วนที่ 2: สร้างตาราง teacher_reviews
-- ============================================
CREATE TABLE IF NOT EXISTS public.teacher_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  student_id UUID REFERENCES public.students(id) ON DELETE SET NULL,
  reviewer_name TEXT,                               -- สำหรับกรณีไม่ได้ login
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  is_approved BOOLEAN DEFAULT false,                -- admin ต้อง approve ก่อนแสดง
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Index สำหรับ query เร็วขึ้น
CREATE INDEX IF NOT EXISTS idx_teacher_reviews_teacher_id ON public.teacher_reviews(teacher_id);
CREATE INDEX IF NOT EXISTS idx_teacher_reviews_approved ON public.teacher_reviews(teacher_id, is_approved);
CREATE INDEX IF NOT EXISTS idx_teacher_reviews_rating ON public.teacher_reviews(teacher_id, rating);

-- Enable RLS
ALTER TABLE public.teacher_reviews ENABLE ROW LEVEL SECURITY;

-- RLS Policies สำหรับ teacher_reviews
CREATE POLICY "Public can view approved reviews"
ON public.teacher_reviews
FOR SELECT
USING (is_approved = true);

CREATE POLICY "Authenticated users can insert reviews"
ON public.teacher_reviews
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Admin can manage all reviews"
ON public.teacher_reviews
FOR ALL
TO authenticated
USING (true);

-- Trigger updated_at
CREATE TRIGGER update_teacher_reviews_updated_at
  BEFORE UPDATE ON public.teacher_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

COMMENT ON TABLE public.teacher_reviews IS 'Student reviews and ratings for teachers';
COMMENT ON COLUMN public.teacher_reviews.rating IS 'Rating from 1 to 5 stars';
COMMENT ON COLUMN public.teacher_reviews.is_approved IS 'Whether the review is approved by admin for public display';
