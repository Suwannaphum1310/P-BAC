-- Hero carousel slides for the public homepage.
-- Slides can be images, direct videos, GIFs, or YouTube links.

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
    using (true) with check (true);

-- The applications bucket is already used by news, documents, and avatar uploads.
insert into storage.buckets (id, name, public)
values ('applications', 'applications', true)
on conflict (id) do nothing;

drop policy if exists "Hero media is publicly accessible" on storage.objects;
create policy "Hero media is publicly accessible"
    on storage.objects for select
    using (bucket_id = 'applications' and (storage.foldername(name))[1] = 'hero');

drop policy if exists "Authenticated users can upload hero media" on storage.objects;
create policy "Authenticated users can upload hero media"
    on storage.objects for insert to authenticated
    with check (bucket_id = 'applications' and (storage.foldername(name))[1] = 'hero');

drop policy if exists "Authenticated users can update hero media" on storage.objects;
create policy "Authenticated users can update hero media"
    on storage.objects for update to authenticated
    using (bucket_id = 'applications' and (storage.foldername(name))[1] = 'hero')
    with check (bucket_id = 'applications' and (storage.foldername(name))[1] = 'hero');

drop policy if exists "Authenticated users can delete hero media" on storage.objects;
create policy "Authenticated users can delete hero media"
    on storage.objects for delete to authenticated
    using (bucket_id = 'applications' and (storage.foldername(name))[1] = 'hero');

-- Seed three real slides using the college's existing public images.
insert into public.hero_slides (
    id, title_th, title_en, subtitle_th, subtitle_en,
    media_url, button_label_th, button_label_en, button_url,
    display_order, is_published, duration_ms, transition
) values
    (
        '11111111-1111-4111-8111-111111111111',
        'เปิดรับสมัครนักเรียนใหม่',
        'Admission is open',
        'ปีการศึกษา 2569 · หลักสูตร ปวช. และ ปวส.',
        'Academic year 2026 · Vocational Certificate and Diploma',
        '/hero1.jpg',
        'สมัครเรียนออนไลน์',
        'Apply online',
        '/register',
        1, true, 6500, 'fade'
    ),
    (
        '22222222-2222-4222-8222-222222222222',
        'หลักสูตรที่เปิดสอน',
        'Offered programs',
        'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต · ภูเวียง ขอนแก่น',
        'Phuwiang Bundit Technology College · Phuwiang, Khon Kaen',
        '/hero2.jpg',
        'ดูหลักสูตรที่เปิดสอน',
        'View programs',
        '/courses',
        2, true, 6500, 'slide'
    ),
    (
        '33333333-3333-4333-8333-333333333333',
        'ข่าวสารและกิจกรรมของวิทยาลัย',
        'College news and activities',
        'ติดต่อสอบถาม 089-552-6658',
        'Call 089-552-6658 for more information',
        '/hero3.jpg',
        'อ่านข่าวสาร',
        'Read news',
        '/news',
        3, true, 6500, 'fade'
    )
on conflict (id) do nothing;
