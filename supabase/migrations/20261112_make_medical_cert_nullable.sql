-- Allow medical_cert_file_url to be NULL for applicants without chronic conditions
ALTER TABLE IF EXISTS public.applications
  ALTER COLUMN medical_cert_file_url DROP NOT NULL;

