-- Programs of study shown on the public /courses page.
-- Each row is one program card; levels stores which certificates it is open for.

create table if not exists public.programs (
    id uuid primary key default gen_random_uuid(),
    slug text not null unique
        check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
    name_th text not null,
    name_en text,
    levels text[] not null default array['ปวช.']::text[]
        check (cardinality(levels) > 0 and levels <@ array['ปวช.', 'ปวส.']::text[]),
    tagline_th text,
    tagline_en text,
    description_th text,
    description_en text,
    skills_th text[] not null default '{}'::text[],
    skills_en text[] not null default '{}'::text[],
    careers_th text[] not null default '{}'::text[],
    careers_en text[] not null default '{}'::text[],
    icon text not null default 'wrench'
        check (icon in ('wrench', 'cpu', 'laptop', 'heart-pulse', 'book-open', 'graduation-cap')),
    theme text not null default 'gold'
        check (theme in ('gold', 'blue', 'emerald', 'purple')),
    display_order integer not null default 0,
    is_published boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

comment on table public.programs is
    'หลักสูตรที่เปิดสอน (ปวช./ปวส.) สำหรับหน้า /courses และระบบหลังบ้าน';

create index if not exists programs_published_order_idx
    on public.programs (display_order, created_at)
    where is_published;

alter table public.programs enable row level security;

drop policy if exists "Anyone can view published programs" on public.programs;
create policy "Anyone can view published programs"
    on public.programs for select
    using (is_published);

drop policy if exists "Staff can manage programs" on public.programs;
create policy "Staff can manage programs"
    on public.programs for all to authenticated
    using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher'))
    with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher'));

drop trigger if exists update_programs_updated_at on public.programs;
create trigger update_programs_updated_at
    before update on public.programs
    for each row execute function public.update_updated_at_column();

grant select on public.programs to anon, authenticated;
grant insert, update, delete on public.programs to authenticated;

-- Seed the four programs currently offered. Existing /courses content is preserved.
insert into public.programs (
    slug, name_th, name_en, levels,
    tagline_th, tagline_en, description_th, description_en,
    skills_th, skills_en, careers_th, careers_en,
    icon, theme, display_order, is_published
) values
    (
        'automotive',
        'สาขาวิชาช่างยนต์ (ยานยนต์และเครื่องกล)',
        'Automotive & Mechanical Technology',
        array['ปวช.', 'ปวส.'],
        'มุ่งเน้นทักษะช่างยนต์สมัยใหม่ เทคโนโลยียานยนต์ไฟฟ้า (EV) และระบบส่งกำลังอัจฉริยะ',
        'Focusing on modern automotive skills, Electric Vehicles (EV), and smart power transmission systems.',
        'หลักสูตรที่สร้างช่างเทคนิคยานยนต์มืออาชีพ มีความเชี่ยวชาญทั้งเครื่องยนต์สันดาปภายใน เครื่องยนต์ดีเซล-เบนซิน ระบบหัวฉีดอิเล็กทรอนิกส์ ระบบปรับอากาศรถยนต์ รวมถึงเทคโนโลยียานยนต์ไฟฟ้าและไฮบริด ปฏิบัติจริงในโรงประลองมาตรฐาน',
        'A curriculum that molds professional automotive technicians proficient in internal combustion engines, electronic fuel injection, automotive AC systems, and emerging EV/Hybrid technology with hands-on practice in standard workshops.',
        array[
            'การตรวจวิเคราะห์เครื่องยนต์ด้วยเครื่องมือสแกนคอมพิวเตอร์ OBD-II',
            'ระบบควบคุมอิเล็กทรอนิกส์ยานยนต์และเซนเซอร์',
            'เทคโนโลยีและการบำรุงรักษายานยนต์ไฟฟ้า (EV & Hybrid)',
            'การซ่อมบำรุงระบบส่งกำลัง ช่วงล่าง และเบรก ABS/ESP',
            'งานตัวถังและเทคนิคการพ่นสีรถยนต์มาตรฐานอุตสาหกรรม'
        ],
        array[
            'Engine computerized diagnostics with OBD-II tools',
            'Automotive electronic control systems and sensors',
            'Electric vehicle (EV & Hybrid) maintenance technology',
            'Transmission, suspension, and ABS/ESP brake servicing',
            'Body repair and industrial automotive spray painting'
        ],
        array[
            'ช่างเทคนิคศูนย์บริการรถยนต์แบรนด์ชั้นนำ (Toyota, Honda, Isuzu ฯลฯ)',
            'เจ้าหน้าที่ตรวจสอบสภาพรถยนต์และฝ่ายเทคนิคประกันภัย',
            'ผู้เชี่ยวชาญติดตั้งและปรับแต่งระบบเครื่องกลยานยนต์',
            'เจ้าของกิจการอู่ซ่อมรถยนต์และศูนย์บริการคาร์แคร์ครบวงจร'
        ],
        array[
            'Dealership Automotive Technician (Toyota, Honda, Isuzu, etc.)',
            'Vehicle Inspection Specialist & Insurance Technical Assessor',
            'Mechanical & Tuning System Specialist',
            'Automotive Repair Workshop & Car Care Business Owner'
        ],
        'wrench', 'gold', 1, true
    ),
    (
        'electronics',
        'สาขาวิชาช่างอิเล็กทรอนิกส์ (ระบบอัตโนมัติและ IoT)',
        'Electronics & Automation Technology (IoT)',
        array['ปวช.', 'ปวส.'],
        'สร้างสรรค์นวัตกรรมดิจิทัล ระบบสมองกลฝังตัว หุ่นยนต์ และ Internet of Things (IoT)',
        'Innovating digital hardware, embedded microcontrollers, robotics, and Internet of Things (IoT).',
        'เรียนรู้ทฤษฎีและปฏิบัติการออกแบบวงจรอิเล็กทรอนิกส์ อุปกรณ์สมาร์ทดีไวซ์ การเขียนโปรแกรมควบคุมไมโครคอนโทรลเลอร์ (Arduino, ESP32, PLC) ระบบควบคุมอัตโนมัติในโรงงานอุตสาหกรรม และการสื่อสารไร้สายเพื่อรองรับยุคอุตสาหกรรม 4.0',
        'Study circuit design, smart devices, microcontroller programming (Arduino, ESP32, PLC), industrial automation control, and wireless telecommunications tailored for the Industry 4.0 revolution.',
        array[
            'การออกแบบและสร้างแผ่นวงจรพิมพ์ (PCB Design & Fabrication)',
            'การเขียนโปรแกรมควบคุม Microcontroller & IoT Sensors',
            'ระบบอัตโนมัติทางอุตสาหกรรมและการควบคุมด้วย PLC',
            'การติดตั้งและบำรุงรักษาระบบพลังงานแสงอาทิตย์ (Solar Rooftop)',
            'การซ่อมบำรุงเครื่องมืออิเล็กทรอนิกส์การแพทย์และสื่อสาร'
        ],
        array[
            'PCB Design and prototyping with CAD tools',
            'Microcontroller programming with IoT sensors',
            'Industrial automation and PLC ladder logic control',
            'Solar energy (Solar Rooftop) installation and maintenance',
            'Biomedical and telecommunications equipment maintenance'
        ],
        array[
            'ช่างเทคนิคระบบอัตโนมัติและหุ่นยนต์ในโรงงานอุตสาหกรรม',
            'ผู้เชี่ยวชาญติดตั้งระบบ Smart Home และอุปกรณ์ IoT',
            'ช่างซ่อมบำรุงอุปกรณ์อิเล็กทรอนิกส์และเครื่องมือวัดทางวิทยาศาสตร์',
            'เจ้าหน้าที่เทคนิคระบบสื่อสารโทรคมนาคมและเสาสัญญาณ'
        ],
        array[
            'Automation & Robotics Technician in manufacturing plants',
            'Smart Home & IoT System Installation Specialist',
            'Electronic Hardware Maintenance & Instrument Technician',
            'Telecommunications and Network Systems Field Engineer'
        ],
        'cpu', 'blue', 2, true
    ),
    (
        'digital-business',
        'สาขาวิชาเทคโนโลยีธุรกิจดิจิทัล (คอมพิวเตอร์ธุรกิจ)',
        'Digital Business Technology & Computing',
        array['ปวช.', 'ปวส.'],
        'ผสานทักษะไอทีสมัยใหม่ พาณิชย์อิเล็กทรอนิกส์ (E-Commerce) กราฟิก และการตลาดออนไลน์',
        'Blending modern IT skills, E-Commerce, graphics design, and online digital marketing.',
        'พัฒนาผู้เรียนให้มีความเชี่ยวชาญทั้งด้านเทคโนโลยีคอมพิวเตอร์และการบริหารธุรกิจยุคดิจิทัล เรียนรู้การสร้างและดูแลเว็บไซต์ การใช้ระบบสารสนเทศองค์กร (ERP/CRM) การตลาดบนโซเชียลมีเดีย การผลิตสื่อดิจิทัลคอนเทนต์ และการจัดการข้อมูลเบื้องต้น',
        'Equipping students with both digital tech and modern enterprise skills: website development, enterprise information systems (ERP/CRM), social media marketing, digital content production, and business data analytics.',
        array[
            'การสร้างเว็บไซต์และการจัดการแพลตฟอร์ม E-Commerce สมัยใหม่',
            'การตลาดดิจิทัลและการยิงแอดโฆษณา (Digital Marketing & Ads)',
            'การผลิตสื่อกราฟิกและตัดต่อวิดีโอเพื่อคอนเทนต์ครีเอเตอร์',
            'การใช้โปรแกรมสำนักงานขั้นสูงและระบบฐานข้อมูลธุรกิจ',
            'ความปลอดภัยทางไซเบอร์และกฎหมายคุ้มครองข้อมูลส่วนบุคคล (PDPA)'
        ],
        array[
            'Modern web design and e-commerce platform management',
            'Digital marketing, SEO, and multi-channel advertising',
            'Graphic design and video editing for social content',
            'Advanced business office applications and database management',
            'Cybersecurity hygiene and data privacy (PDPA) compliance'
        ],
        array[
            'นักการตลาดออนไลน์และผู้จัดการเนื้อหาโซเชียลมีเดีย (Content Creator)',
            'เจ้าหน้าที่สนับสนุนเทคโนโลยีสารสนเทศ (IT Support) ประจำองค์กร',
            'ผู้ดูแลระบบหน้าร้านออนไลน์และคลังสินค้าดิจิทัล (E-Commerce Admin)',
            'เจ้าของธุรกิจออนไลน์และผู้ประกอบการรุ่นใหม่ (Startup/Freelance)'
        ],
        array[
            'Digital Marketer & Social Media Content Specialist',
            'Enterprise IT Support & System Administrator',
            'E-Commerce & Digital Storefront Administrator',
            'E-Business Entrepreneur & Freelance Digital Creator'
        ],
        'laptop', 'emerald', 3, true
    ),
    (
        'hospital-service',
        'สาขาวิชาการจัดการงานบริการโรงพยาบาลและบริการ',
        'Hospital Services & Hospitality Management',
        array['ปวช.', 'ปวส.'],
        'ก้าวสู่อาชีพสายบริการสุขภาพชั้นนำ เวชระเบียน และการประสานงานการแพทย์อย่างมืออาชีพ',
        'Stepping into leading healthcare service, medical records, and professional patient coordination careers.',
        'หลักสูตรเฉพาะทางที่ตอบโจทย์ความต้องการของโรงพยาบาล คลินิก และศูนย์สุขภาพชั้นนำ เน้นการจัดการงานเวชระเบียน การประสานงานสิทธิการรักษาพยาบาล จิตวิทยาการบริการผู้ป่วย การสื่อสารภาษาอังกฤษสำหรับงานบริการ และจรรยาบรรณวิชาชีพ',
        'A specialized program answering soaring healthcare industry demands: electronic medical records management, insurance coordination, patient service psychology, medical English, and healthcare professional ethics.',
        array[
            'ระบบเวชระเบียนอิเล็กทรอนิกส์และการจัดหมวดหมู่โรค (ICD-10)',
            'การประสานงานสิทธิประกันสุขภาพ ประกันสังคม และ พ.ร.บ.',
            'จิตวิทยาการบริการและการสื่อสารในสถานพยาบาล',
            'การปฐมพยาบาลเบื้องต้นและการช่วยฟื้นคืนชีพขั้นพื้นฐาน (CPR & AED)',
            'ภาษาอังกฤษสำหรับการต้อนรับและบริการทางการแพทย์'
        ],
        array[
            'Electronic medical records and disease coding (ICD-10)',
            'Health insurance, social security, and medical claim coordination',
            'Healthcare customer service psychology and communication',
            'First aid and cardiopulmonary resuscitation (CPR & AED)',
            'English for medical reception and healthcare hospitality'
        ],
        array[
            'เจ้าหน้าที่เวชระเบียนและประสานงานผู้ป่วยในโรงพยาบาลรัฐและเอกชน',
            'พนักงานต้อนรับฝ่ายบริการการแพทย์และคลินิกเวชกรรม/ความงาม',
            'เจ้าหน้าที่ประสานงานสิทธิประกันภัยประจำศูนย์การแพทย์',
            'ผู้ประสานงานและดูแลลูกค้าฝ่ายบริการสุขภาพระดับนานาชาติ'
        ],
        array[
            'Medical Records & Patient Coordinator in public/private hospitals',
            'Healthcare & Aesthetic Clinic Front Office Specialist',
            'Medical Insurance & Claims Liaison Officer',
            'International Patient Healthcare Service Coordinator'
        ],
        'heart-pulse', 'purple', 4, true
    )
on conflict (slug) do nothing;
