-- Migration: Create academic_calendar table for P-BAC
CREATE TABLE IF NOT EXISTS public.academic_calendar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  start_date DATE,
  end_date DATE,
  date_display TEXT NOT NULL,
  academic_year INTEGER NOT NULL DEFAULT 2569,
  semester TEXT NOT NULL DEFAULT 'ภาคเรียนที่ 1',
  category TEXT NOT NULL DEFAULT 'general',
  description TEXT,
  color TEXT DEFAULT '#8b0000',
  is_published BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.academic_calendar ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view published academic calendar" 
  ON public.academic_calendar 
  FOR SELECT 
  USING (true);

CREATE POLICY "Authenticated users can manage academic calendar" 
  ON public.academic_calendar 
  FOR ALL 
  TO authenticated 
  USING (true) 
  WITH CHECK (true);

-- Insert initial events
INSERT INTO public.academic_calendar (title, start_date, end_date, date_display, academic_year, semester, category, description, color, display_order)
VALUES
  ('ลงทะเบียนเรียนและชำระค่าธรรมเนียมการศึกษา ภาคเรียนที่ 1', '2026-05-01', '2026-05-15', '1 - 15 พฤษภาคม 2569', 2569, 'ภาคเรียนที่ 1', 'registration', 'นักศึกษาทุกระดับชั้นติดต่อลงทะเบียน ณ ห้องทะเบียน', '#8b0000', 1),
  ('วันเปิดภาคเรียนที่ 1/2569 และปฐมนิเทศนักศึกษาใหม่', '2026-05-18', '2026-05-18', '18 พฤษภาคม 2569', 2569, 'ภาคเรียนที่ 1', 'classes', 'เริ่มการเรียนการสอนทุกสาขาวิชา', '#16a34a', 2),
  ('พิธีไหว้ครู ประจำปีการศึกษา 2569', '2026-06-11', '2026-06-11', '11 มิถุนายน 2569', 2569, 'ภาคเรียนที่ 1', 'activity', 'พิธีมอบตัวเป็นศิษย์และคารวะคณาจารย์', '#d97706', 3),
  ('สอบกลางภาคเรียนที่ 1/2569', '2026-07-01', '2026-07-05', '1 - 5 กรกฎาคม 2569', 2569, 'ภาคเรียนที่ 1', 'exam', 'การวัดผลประเมินผลกลางภาคเรียน', '#dc2626', 4),
  ('สอบปลายภาคเรียนที่ 1/2569 และปิดภาคเรียน', '2026-09-15', '2026-09-20', '15 - 20 กันยายน 2569', 2569, 'ภาคเรียนที่ 1', 'exam', 'สิ้นสุดการเรียนการสอนภาคเรียนที่ 1', '#dc2626', 5),
  ('ลงทะเบียนเรียนภาคเรียนที่ 2/2569', '2026-10-15', '2026-10-30', '15 - 30 ตุลาคม 2569', 2569, 'ภาคเรียนที่ 2', 'registration', 'เปิดระบบลงทะเบียนเรียนออนไลน์', '#8b0000', 6),
  ('วันเปิดภาคเรียนที่ 2/2569', '2026-11-02', '2026-11-02', '2 พฤศจิกายน 2569', 2569, 'ภาคเรียนที่ 2', 'classes', 'เปิดภาคเรียนที่ 2', '#16a34a', 7),
  ('สัปดาห์กิจกรรมกีฬาภายใน (พิกุลเกมส์)', '2026-12-14', '2026-12-18', '14 - 18 ธันวาคม 2569', 2569, 'ภาคเรียนที่ 2', 'activity', 'การแข่งขันกีฬาเพื่อเชื่อมความสัมพันธ์', '#2563eb', 8),
  ('สอบปลายภาคเรียนที่ 2/2569 และปัจฉิมนิเทศผู้สำเร็จการศึกษา', '2027-02-22', '2027-02-27', '22 - 27 กุมภาพันธ์ 2570', 2569, 'ภาคเรียนที่ 2', 'exam', 'สอบปลายภาคเรียนและจัดกิจกรรมปัจฉิมนิเทศ', '#dc2626', 9);

