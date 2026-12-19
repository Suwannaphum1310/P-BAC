-- ========================================================
-- อนุญาตให้อัปเดตรหัสนักศึกษาและรหัสผ่านได้
-- รันใน Supabase Dashboard > SQL Editor (ถ้าต้องการ)
-- ========================================================

-- ให้สิทธิ์ในการอัปเดตข้อมูลตาราง students
DROP POLICY IF EXISTS "Authenticated users can update students" ON public.students;
CREATE POLICY "Allow public update students" ON public.students 
FOR UPDATE USING (true) WITH CHECK (true);

