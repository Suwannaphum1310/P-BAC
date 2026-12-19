-- ============================================
-- ระบบเกรดแบบตัวเลข + ข้อมูลรายวิชาสำหรับรายงาน ปพ.6
-- รันใน Supabase Dashboard > SQL Editor
-- ============================================

-- 1) ข้อมูลรายวิชา (หน่วยกิต / หมวดวิชา / ครูผู้สอน / ชั้นปี)
ALTER TABLE public.subjects
  ADD COLUMN IF NOT EXISTS credits NUMERIC(4,1) NOT NULL DEFAULT 3,
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'basic',
  ADD COLUMN IF NOT EXISTS teacher_name TEXT,
  ADD COLUMN IF NOT EXISTS year INTEGER;

ALTER TABLE public.subjects DROP CONSTRAINT IF EXISTS subjects_category_check;
ALTER TABLE public.subjects
  ADD CONSTRAINT subjects_category_check
  CHECK (category IN ('basic', 'additional', 'activity'));

ALTER TABLE public.subjects DROP CONSTRAINT IF EXISTS subjects_year_check;
ALTER TABLE public.subjects
  ADD CONSTRAINT subjects_year_check
  CHECK (year IS NULL OR year BETWEEN 1 AND 3);

COMMENT ON COLUMN public.subjects.credits IS 'หน่วยกิตของรายวิชา';
COMMENT ON COLUMN public.subjects.category IS 'หมวดวิชา: basic=พื้นฐาน, additional=เพิ่มเติม, activity=กิจกรรม';
COMMENT ON COLUMN public.subjects.teacher_name IS 'ชื่อครูผู้สอน (ใช้ในรายงาน ปพ.6)';
COMMENT ON COLUMN public.subjects.year IS 'ชั้นปีที่เปิดสอน (1-3), NULL = ทุกชั้นปี';

-- 2) คะแนนแบบตัวเลขในตาราง grades
ALTER TABLE public.grades
  ADD COLUMN IF NOT EXISTS score NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS max_score NUMERIC(5,2) NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS credits NUMERIC(4,1),
  ADD COLUMN IF NOT EXISTS conduct INTEGER,
  ADD COLUMN IF NOT EXISTS analysis INTEGER;

ALTER TABLE public.grades DROP CONSTRAINT IF EXISTS grades_score_check;
ALTER TABLE public.grades
  ADD CONSTRAINT grades_score_check
  CHECK (score IS NULL OR (score >= 0 AND score <= max_score));

ALTER TABLE public.grades DROP CONSTRAINT IF EXISTS grades_conduct_check;
ALTER TABLE public.grades
  ADD CONSTRAINT grades_conduct_check
  CHECK (conduct IS NULL OR (conduct BETWEEN 0 AND 3));

ALTER TABLE public.grades DROP CONSTRAINT IF EXISTS grades_analysis_check;
ALTER TABLE public.grades
  ADD CONSTRAINT grades_analysis_check
  CHECK (analysis IS NULL OR (analysis BETWEEN 0 AND 3));

COMMENT ON COLUMN public.grades.score IS 'คะแนนที่ได้ (0 ถึง max_score)';
COMMENT ON COLUMN public.grades.max_score IS 'คะแนนเต็ม (ค่าเริ่มต้น 100)';
COMMENT ON COLUMN public.grades.credits IS 'หน่วยกิต ณ วันที่บันทึกผล (snapshot)';
COMMENT ON COLUMN public.grades.conduct IS 'คะแนนคุณลักษณะอันพึงประสงค์ (0-3)';
COMMENT ON COLUMN public.grades.analysis IS 'คะแนนคิดวิเคราะห์ (0-3)';

-- 3) เติมหน่วยกิตให้ผลการเรียนเดิม (ถ้ามี)
UPDATE public.grades g
SET credits = s.credits
FROM public.subjects s
WHERE g.subject_id = s.id
  AND g.credits IS NULL;
