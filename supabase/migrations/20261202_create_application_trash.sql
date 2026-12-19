-- ============================================
-- Application Trash Bin (ถังขยะใบสมัครเรียน)
-- เก็บ snapshot ของใบสมัครที่ถูกลบ เพื่อกู้คืนภายหลัง
-- รันใน Supabase Dashboard > SQL Editor
-- ============================================

CREATE TABLE IF NOT EXISTS public.application_trash (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL,
  data JSONB NOT NULL,
  deleted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by TEXT,
  deletion_reason TEXT
);

CREATE INDEX IF NOT EXISTS idx_application_trash_deleted_at
  ON public.application_trash (deleted_at DESC);

CREATE INDEX IF NOT EXISTS idx_application_trash_application_id
  ON public.application_trash (application_id);

ALTER TABLE public.application_trash ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow admin full access on application_trash" ON public.application_trash;

CREATE POLICY "Allow admin full access on application_trash"
  ON public.application_trash
  FOR ALL
  USING (true)
  WITH CHECK (true);

COMMENT ON TABLE public.application_trash IS 'ถังขยะใบสมัครเรียน: เก็บ snapshot ใบสมัครที่ถูกลบ พร้อมข้อมูลผู้ลบและเหตุผล เพื่อกู้คืน';
COMMENT ON COLUMN public.application_trash.application_id IS 'id เดิมของใบสมัครในตาราง applications';
COMMENT ON COLUMN public.application_trash.data IS 'ข้อมูลใบสมัครทั้งแถว ณ เวลาที่ถูกลบ (snapshot)';
COMMENT ON COLUMN public.application_trash.deleted_by IS 'ชื่อผู้ดูแลระบบที่ลบใบสมัคร';
COMMENT ON COLUMN public.application_trash.deletion_reason IS 'เหตุผลการลบ (ถ้ามี)';
