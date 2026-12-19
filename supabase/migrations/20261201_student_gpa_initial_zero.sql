-- Students start with a college GPA of 0.00 until grades are recorded.
-- An applicant's previous-school GPA (applications.gpa) must not become the college GPA.
ALTER TABLE IF EXISTS public.students
  ALTER COLUMN gpa SET DEFAULT 0;

-- Reset students that do not have any grade rows yet (clears values copied from applications,
-- e.g. 3.00/4.00) so the ratio starts from the beginning.
UPDATE public.students s
SET gpa = 0
WHERE NOT EXISTS (
  SELECT 1 FROM public.grades g WHERE g.student_id = s.id
);
