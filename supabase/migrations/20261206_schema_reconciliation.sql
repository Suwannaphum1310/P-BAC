-- ============================================================
-- P-BAC schema reconciliation — 2026-12-06
-- Purpose: make the live database match the application code.
-- Run in Supabase Dashboard > SQL Editor.
-- Safe to run more than once (idempotent).
-- ============================================================

-- ------------------------------------------------------------
-- 1) Academic calendar
-- ------------------------------------------------------------
create table if not exists public.academic_calendar (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  start_date date,
  end_date date,
  date_display text not null,
  academic_year integer not null default 2569,
  semester text not null default 'ภาคเรียนที่ 1',
  category text not null default 'general',
  description text,
  color text default '#8b0000',
  is_published boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.academic_calendar enable row level security;

drop policy if exists "Anyone can view published academic calendar" on public.academic_calendar;
create policy "Anyone can view published academic calendar"
  on public.academic_calendar for select
  using (is_published);

drop policy if exists "Authenticated users can manage academic calendar" on public.academic_calendar;
create policy "Authenticated users can manage academic calendar"
  on public.academic_calendar for all to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher'))
  with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher'));

-- ------------------------------------------------------------
-- 2) Hero slides
-- ------------------------------------------------------------
create table if not exists public.hero_slides (
  id uuid primary key default gen_random_uuid(),
  title_th text,
  title_en text,
  subtitle_th text,
  subtitle_en text,
  media_url text not null,
  button_label_th text,
  button_label_en text,
  button_url text,
  display_order integer not null default 0,
  is_published boolean not null default true,
  duration_ms integer not null default 6500,
  transition text not null default 'fade',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists hero_slides_published_order_idx
  on public.hero_slides (display_order, created_at)
  where is_published;

alter table public.hero_slides enable row level security;

drop policy if exists "Anyone can view published hero slides" on public.hero_slides;
create policy "Anyone can view published hero slides"
  on public.hero_slides for select
  using (is_published);

drop policy if exists "Authenticated users can manage hero slides" on public.hero_slides;
create policy "Authenticated users can manage hero slides"
  on public.hero_slides for all to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher'))
  with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher'));

-- ------------------------------------------------------------
-- 3) Documents centre
-- ------------------------------------------------------------
create table if not exists public.documents (
  id text primary key,
  title_th text not null,
  title_en text not null default '',
  category text not null default 'specialized',
  format text not null default 'PDF (A4)',
  size text not null default '',
  updated_date text not null default '',
  desc_th text not null default '',
  desc_en text not null default '',
  content_th jsonb not null default '[]'::jsonb,
  file_url text,
  file_name text,
  file_type text,
  is_published boolean not null default true,
  uploaded_by text,
  download_count integer not null default 0,
  is_custom boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists documents_category_published_idx
  on public.documents (category, is_published, display_order);

alter table public.documents enable row level security;

drop policy if exists "Anyone can view published documents" on public.documents;
create policy "Anyone can view published documents"
  on public.documents for select
  using (
    is_published
    or public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'teacher')
  );

drop policy if exists "Staff can manage documents" on public.documents;
create policy "Staff can manage documents"
  on public.documents for all to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher'))
  with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher'));

create table if not exists public.document_downloads (
  id uuid primary key default gen_random_uuid(),
  document_id text not null,
  document_title text not null default '',
  format text not null default '',
  download_type text not null default 'file',
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists document_downloads_created_idx
  on public.document_downloads (created_at desc);

alter table public.document_downloads enable row level security;

drop policy if exists "Staff can view document downloads" on public.document_downloads;
create policy "Staff can view document downloads"
  on public.document_downloads for select to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher'));

-- Public download counter/log writer.
create or replace function public.register_document_download(
  _document_id text,
  _download_type text default 'file'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_title text := '';
  v_format text := '';
begin
  if _document_id is null or length(trim(_document_id)) = 0 then
    return;
  end if;

  select title_th, format into v_title, v_format
  from public.documents
  where id = _document_id;

  update public.documents
  set download_count = download_count + 1,
      updated_at = now()
  where id = _document_id;

  insert into public.document_downloads (
    document_id, document_title, format, download_type, user_id
  ) values (
    _document_id, coalesce(v_title, ''), coalesce(v_format, ''),
    coalesce(nullif(_download_type, ''), 'file'), auth.uid()
  );
end;
$$;

revoke all on function public.register_document_download(text, text) from public;
grant execute on function public.register_document_download(text, text) to anon, authenticated;

-- Storage policies for uploaded documents
insert into storage.buckets (id, name, public)
values ('applications', 'applications', true)
on conflict (id) do nothing;

drop policy if exists "Documents are publicly readable" on storage.objects;
create policy "Documents are publicly readable"
  on storage.objects for select
  using (bucket_id = 'applications' and (storage.foldername(name))[1] = 'documents');

drop policy if exists "Staff can upload documents" on storage.objects;
create policy "Staff can upload documents"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'applications' and (storage.foldername(name))[1] = 'documents');

drop policy if exists "Staff can update documents" on storage.objects;
create policy "Staff can update documents"
  on storage.objects for update to authenticated
  using (bucket_id = 'applications' and (storage.foldername(name))[1] = 'documents')
  with check (bucket_id = 'applications' and (storage.foldername(name))[1] = 'documents');

drop policy if exists "Staff can delete documents" on storage.objects;
create policy "Staff can delete documents"
  on storage.objects for delete to authenticated
  using (bucket_id = 'applications' and (storage.foldername(name))[1] = 'documents');

-- ------------------------------------------------------------
-- 4) Subjects and grades columns expected by the UI
-- ------------------------------------------------------------
alter table public.subjects
  add column if not exists credits numeric(4,1) not null default 3,
  add column if not exists category text not null default 'basic',
  add column if not exists teacher_name text,
  add column if not exists year integer;

alter table public.subjects drop constraint if exists subjects_category_check;
alter table public.subjects
  add constraint subjects_category_check
  check (category in ('basic', 'additional', 'activity'));

alter table public.subjects drop constraint if exists subjects_year_check;
alter table public.subjects
  add constraint subjects_year_check
  check (year is null or year between 1 and 3);

alter table public.grades
  add column if not exists score numeric(5,2),
  add column if not exists max_score numeric(5,2) not null default 100,
  add column if not exists credits numeric(4,1),
  add column if not exists conduct integer,
  add column if not exists analysis integer;

alter table public.grades drop constraint if exists grades_score_check;
alter table public.grades
  add constraint grades_score_check
  check (score is null or (score >= 0 and score <= max_score));

alter table public.grades drop constraint if exists grades_conduct_check;
alter table public.grades
  add constraint grades_conduct_check
  check (conduct is null or (conduct between 0 and 3));

alter table public.grades drop constraint if exists grades_analysis_check;
alter table public.grades
  add constraint grades_analysis_check
  check (analysis is null or (analysis between 0 and 3));

update public.grades g
set credits = s.credits
from public.subjects s
where g.subject_id = s.id
  and g.credits is null;

-- ------------------------------------------------------------
-- 5) Facebook news columns
-- ------------------------------------------------------------
alter table public.news add column if not exists source text not null default 'manual';
alter table public.news add column if not exists facebook_post_id text;
alter table public.news add column if not exists facebook_post_url text;

create unique index if not exists news_facebook_post_id_unique
  on public.news (facebook_post_id)
  where facebook_post_id is not null;

-- ------------------------------------------------------------
-- 6) Remove retired teacher reviews table
-- ------------------------------------------------------------
drop table if exists public.teacher_reviews cascade;

-- ------------------------------------------------------------
-- 7) Student columns used by the portal / admin UI
-- ------------------------------------------------------------
alter table public.students add column if not exists education_level text;
