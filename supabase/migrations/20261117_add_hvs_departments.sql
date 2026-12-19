-- ==============================================================
-- P-BAC Migration: Add 5 ปวส. (High Vocational) Departments
-- ==============================================================

INSERT INTO public.departments (id, name, code)
VALUES
  ('143dff07-a427-400f-b223-ecf6ffd2bd0e', 'ช่างยนต์ (ปวส.)', 'AUTO-HV'),
  ('35d72ebc-12a2-4788-8765-5d394a937c86', 'อิเล็กทรอนิกส์ (ปวส.)', 'ELEC-HV'),
  ('f7ee4cdb-2162-435c-af2a-2336d36d6dda', 'เทคโนโลยีธุรกิจดิจิทัล (ปวส.)', 'DBT-HV'),
  ('f52ce2e4-0214-4e6a-8787-444a94a06fdd', 'การจัดการงานบริการสถานพยาบาล (ปวส.)', 'HSM-HV'),
  ('08112e4b-653e-43d0-bf16-d124cd2bb673', 'การบัญชี (ปวส.)', 'ACCT-HV')
ON CONFLICT (code) DO UPDATE
SET name = EXCLUDED.name;
