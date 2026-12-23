import React from 'react';
import { Link } from 'react-router-dom';
import { useSEO } from '@/hooks/useSEO';
import { useLanguage } from '@/hooks/useLanguage';
import LegalDraftLayout from '@/components/LegalDraftLayout';
import {
  ArrowRight,
  CalendarDays,
  FileDown,
  FileText,
  GraduationCap,
  Home,
  Info,
  Lock,
  LogIn,
  Map,
  Newspaper,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';

interface SitemapItem {
  to: string;
  label: string;
  labelEn: string;
  description: string;
  descriptionEn: string;
  tag?: string;
  tagEn?: string;
  icon: React.ReactNode;
}

interface SitemapGroup {
  key: string;
  title: string;
  titleEn: string;
  items: SitemapItem[];
}

const iconClass = 'text-[#8b0000] dark:text-[#FFD166] shrink-0 mt-0.5';

const groups: SitemapGroup[] = [
  {
    key: 'public',
    title: 'หน้าสาธารณะทั่วไป',
    titleEn: 'Public Pages',
    items: [
      {
        to: '/',
        label: 'หน้าแรก',
        labelEn: 'Home',
        description: 'ภาพรวมวิทยาลัย ข่าวสาร ประชาสัมพันธ์ หลักสูตร และทางลัดสำคัญ',
        descriptionEn: 'College overview, news, programs, and key shortcuts.',
        icon: <Home size={17} className={iconClass} />,
      },
      {
        to: '/about',
        label: 'เกี่ยวกับวิทยาลัย',
        labelEn: 'About College',
        description: 'ประวัติ วิสัยทัศน์ พันธกิจ และข้อมูลวิทยาลัย',
        descriptionEn: 'History, vision, mission, and college information.',
        icon: <Info size={17} className={iconClass} />,
      },
      {
        to: '/courses',
        label: 'หลักสูตรที่เปิดสอน',
        labelEn: 'Courses',
        description: 'หลักสูตรระดับ ปวช. และ ปวส. ที่วิทยาลัยเปิดสอน',
        descriptionEn: 'Vocational certificate and diploma programs offered.',
        icon: <GraduationCap size={17} className={iconClass} />,
      },
      {
        to: '/news',
        label: 'ข่าวสารและกิจกรรม',
        labelEn: 'News & Activities',
        description: 'ข่าวประชาสัมพันธ์ กิจกรรม และความเคลื่อนไหวของวิทยาลัย',
        descriptionEn: 'College news, announcements, and activities.',
        icon: <Newspaper size={17} className={iconClass} />,
      },
      {
        to: '/calendar',
        label: 'ปฏิทินการศึกษา',
        labelEn: 'Academic Calendar',
        description: 'วันสำคัญและกำหนดการทางการศึกษาประจำปี',
        descriptionEn: 'Key academic dates and annual schedule.',
        icon: <CalendarDays size={17} className={iconClass} />,
      },
      {
        to: '/activities-calendar',
        label: 'ปฏิทินกิจกรรม',
        labelEn: 'Activities Calendar',
        description: 'กำหนดการกิจกรรมและโครงการของวิทยาลัย',
        descriptionEn: 'College activity and event schedule.',
        icon: <CalendarDays size={17} className={iconClass} />,
      },
      {
        to: '/downloads',
        label: 'ดาวน์โหลดเอกสารและคู่มือ',
        labelEn: 'Downloads',
        description: 'แบบฟอร์มใบสมัคร คู่มือนักศึกษา ปฏิทิน และเอกสารทางการ',
        descriptionEn: 'Application forms, student handbook, calendar, and official documents.',
        icon: <FileDown size={17} className={iconClass} />,
      },
      {
        to: '/teachers',
        label: 'คณะกรรมการและคณาจารย์',
        labelEn: 'Committees & Faculty',
        description: 'ข้อมูลคณะกรรมการและบุคลากร (มีข้อมูลตัวอย่าง DEMO ในบางส่วน)',
        descriptionEn: 'Committee and personnel directory (includes DEMO data).',
        tag: 'DEMO',
        tagEn: 'DEMO',
        icon: <Users size={17} className={iconClass} />,
      },
    ],
  },
  {
    key: 'admissions',
    title: 'การสมัครเรียนและบริการนักศึกษา',
    titleEn: 'Admissions & Student Services',
    items: [
      {
        to: '/register',
        label: 'สมัครเรียนออนไลน์',
        labelEn: 'Online Application',
        description: 'กรอกใบสมัครและแนบเอกสารประกอบการสมัคร',
        descriptionEn: 'Submit an application and required documents online.',
        icon: <FileText size={17} className={iconClass} />,
      },
      {
        to: '/check-status',
        label: 'ตรวจสอบสถานะการสมัคร',
        labelEn: 'Check Application Status',
        description: 'ตรวจสอบสถานะใบสมัครด้วยเลขบัตรประชาชน 13 หลัก (มี alias /application-status)',
        descriptionEn: 'Check application status with a 13-digit national ID (alias /application-status).',
        icon: <Search size={17} className={iconClass} />,
      },
      {
        to: '/student-login',
        label: 'เข้าสู่ระบบ Student Portal',
        labelEn: 'Student Portal Login',
        description: 'สำหรับนักศึกษา: ตารางเรียน เวลาเรียน ผลการเรียน และเอกสาร',
        descriptionEn: 'For students: schedule, attendance, grades, and documents.',
        tag: 'นักศึกษา',
        tagEn: 'Student',
        icon: <GraduationCap size={17} className={iconClass} />,
      },
      {
        to: '/login',
        label: 'เข้าสู่ระบบอาจารย์/ผู้ดูแลระบบ',
        labelEn: 'Staff / Admin Login',
        description: 'สำหรับอาจารย์ บุคลากร และผู้ดูแลระบบของวิทยาลัย',
        descriptionEn: 'For teachers, staff, and system administrators.',
        tag: 'อาจารย์/ผู้ดูแล',
        tagEn: 'Staff / Admin',
        icon: <LogIn size={17} className={iconClass} />,
      },
    ],
  },
  {
    key: 'legal',
    title: 'เอกสารและประกาศ',
    titleEn: 'Documents & Notices',
    items: [
      {
        to: '/privacy-policy',
        label: 'นโยบายความเป็นส่วนตัว (PDPA)',
        labelEn: 'Privacy Policy (PDPA)',
        description: 'ฉบับร่างตัวอย่างเพื่อรอการตรวจสอบและอนุมัติ',
        descriptionEn: 'Draft preview pending review and approval.',
        tag: 'ฉบับร่าง',
        tagEn: 'Draft',
        icon: <ShieldCheck size={17} className={iconClass} />,
      },
      {
        to: '/terms-of-use',
        label: 'ข้อกำหนดการใช้งาน',
        labelEn: 'Terms of Use',
        description: 'ฉบับร่างตัวอย่างเพื่อรอการตรวจสอบและอนุมัติ',
        descriptionEn: 'Draft preview pending review and approval.',
        tag: 'ฉบับร่าง',
        tagEn: 'Draft',
        icon: <FileText size={17} className={iconClass} />,
      },
      {
        to: '/sitemap',
        label: 'แผนที่เว็บไซต์',
        labelEn: 'Sitemap',
        description: 'รายการเส้นทางสาธารณะของเว็บไซต์ P-BAC',
        descriptionEn: 'List of public routes of the P-BAC website.',
        icon: <Map size={17} className={iconClass} />,
      },
    ],
  },
  {
    key: 'protected',
    title: 'พื้นที่สำหรับผู้ใช้งาน (ต้องเข้าสู่ระบบ)',
    titleEn: 'Authenticated Areas (Login Required)',
    items: [
      {
        to: '/student',
        label: 'แดชบอร์ดนักศึกษา',
        labelEn: 'Student Dashboard',
        description: 'ภาพรวมข้อมูลนักศึกษา ตารางเรียน และผลการเรียน',
        descriptionEn: 'Student overview, schedule, and grades.',
        tag: 'นักศึกษา',
        tagEn: 'Student',
        icon: <Lock size={17} className={iconClass} />,
      },
      {
        to: '/student/schedule',
        label: 'ตารางเรียนนักศึกษา',
        labelEn: 'Student Schedule',
        description: 'ตารางเรียนรายสัปดาห์ของนักศึกษา',
        descriptionEn: 'Weekly student class schedule.',
        tag: 'นักศึกษา',
        tagEn: 'Student',
        icon: <Lock size={17} className={iconClass} />,
      },
      {
        to: '/student/attendance',
        label: 'เวลาเรียนและการเช็คชื่อ',
        labelEn: 'Attendance',
        description: 'ข้อมูลการเข้าเรียนและการเช็คชื่อของนักศึกษา',
        descriptionEn: 'Student attendance records.',
        tag: 'นักศึกษา',
        tagEn: 'Student',
        icon: <Lock size={17} className={iconClass} />,
      },
      {
        to: '/student/grades',
        label: 'ผลการเรียนนักศึกษา',
        labelEn: 'Student Grades',
        description: 'ผลการเรียนและเกรดเฉลี่ยของนักศึกษา',
        descriptionEn: 'Student grades and GPA.',
        tag: 'นักศึกษา',
        tagEn: 'Student',
        icon: <Lock size={17} className={iconClass} />,
      },
      {
        to: '/student/documents',
        label: 'เอกสารนักศึกษา',
        labelEn: 'Student Documents',
        description: 'เอกสารและประกาศที่เกี่ยวข้องกับนักศึกษา',
        descriptionEn: 'Documents and notices for students.',
        tag: 'นักศึกษา',
        tagEn: 'Student',
        icon: <Lock size={17} className={iconClass} />,
      },
      {
        to: '/dashboard',
        label: 'ภาพรวมระบบจัดการ',
        labelEn: 'Management Dashboard',
        description: 'แดชบอร์ดสำหรับอาจารย์และผู้ดูแลระบบ',
        descriptionEn: 'Dashboard for teachers and administrators.',
        tag: 'อาจารย์/ผู้ดูแล',
        tagEn: 'Staff / Admin',
        icon: <Lock size={17} className={iconClass} />,
      },
      {
        to: '/dashboard/user-roles',
        label: 'จัดการสิทธิ์ผู้ใช้งาน',
        labelEn: 'User Roles',
        description: 'จัดการบทบาทและสิทธิ์การเข้าถึงระบบ',
        descriptionEn: 'Manage system roles and access permissions.',
        tag: 'ผู้ดูแลระบบเท่านั้น',
        tagEn: 'Admin only',
        icon: <Lock size={17} className={iconClass} />,
      },
    ],
  },
];

const SitemapPage: React.FC = () => {
  const { lang } = useLanguage();

  useSEO({
    title: lang === 'th' ? 'แผนที่เว็บไซต์ | P-BAC' : 'Sitemap | P-BAC',
    description:
      lang === 'th'
        ? 'แผนที่เว็บไซต์ P-BAC รวบรวมเส้นทางสาธารณะและเส้นทางสำหรับผู้ใช้งานจากระบบจริง ณ วันที่ 23 ธันวาคม 2569'
        : 'P-BAC website sitemap listing public and authenticated routes from the actual application as of 23 December 2026.',
  });

  return (
    <LegalDraftLayout
      active="sitemap"
      badge={lang === 'th' ? 'Static Sitemap • อัปเดต 23 ธันวาคม 2569' : 'Static Sitemap • Updated 23 December 2026'}
      title="แผนที่เว็บไซต์ (Sitemap)"
      titleEn="Sitemap"
      subtitle={
        lang === 'th'
          ? 'รวบรวมเส้นทางใช้งานจริงของเว็บไซต์ P-BAC แบ่งตามกลุ่มหน้าเว็บและสิทธิ์การเข้าถึง'
          : 'A structured list of actual P-BAC routes grouped by page type and access level.'
      }
      notice={
        <>
          <p className="font-extrabold">
            {lang === 'th' ? 'แผนที่เว็บไซต์แบบ Static' : 'Static Sitemap'}
          </p>
          <p>
            {lang === 'th'
              ? 'หน้านี้สร้างจากเส้นทางจริงใน src/App.tsx ณ วันที่ 23 ธันวาคม 2569 และไม่ดึงข้อมูลจาก Supabase จึงเปิดใช้งานได้แม้ระบบฐานข้อมูลขัดข้อง'
              : 'This page is generated from actual routes in src/App.tsx as of 23 December 2026 and does not query Supabase, so it remains available even if the database is unavailable.'}
          </p>
          <p className="text-[11px] sm:text-xs text-amber-800 dark:text-amber-200">
            {lang === 'th'
              ? 'ไม่แสดงเส้นทางเปลี่ยนทาง (Redirect) และรายการเมนูย่อยทั้งหมดของระบบจัดการ'
              : 'Redirect-only routes and the full list of management sub-menus are intentionally omitted.'}
          </p>
        </>
      }
    >
      <div className="space-y-8">
        {groups.map((group) => (
          <section key={group.key} className="space-y-3">
            <div className="flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#F29F24]/15 text-[#8b0000] dark:text-[#FFD166] border border-[#8b0000]/20">
                {group.key === 'protected' ? <Lock size={15} /> : <Map size={15} />}
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                {lang === 'th' ? group.title : group.titleEn}
              </h2>
              <span className="ml-auto text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {group.items.length} {lang === 'th' ? 'เส้นทาง' : 'routes'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {group.items.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-4 hover:border-[#8b0000]/50 dark:hover:border-[#F29F24]/50 hover:bg-white dark:hover:bg-slate-800/60 transition-colors"
                >
                  {item.icon}
                  <div className="min-w-0 flex-1 text-left">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-[#8b0000] dark:group-hover:text-[#FFD166] transition-colors">
                        {lang === 'th' ? item.label : item.labelEn}
                      </span>
                      {item.tag && (
                        <span className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                          {lang === 'th' ? item.tag : item.tagEn}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 font-mono text-[11px] sm:text-xs text-[#8b0000] dark:text-[#FFD166] break-all">
                      {item.to}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {lang === 'th' ? item.description : item.descriptionEn}
                    </p>
                  </div>
                  <ArrowRight
                    size={15}
                    className="shrink-0 mt-1 text-slate-300 dark:text-slate-600 group-hover:text-[#8b0000] dark:group-hover:text-[#FFD166] transition-colors"
                  />
                </Link>
              ))}
            </div>

            {group.key === 'public' && (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed pt-1">
                {lang === 'th'
                  ? 'เส้นทางแบบไดนามิก: /teacher/:id สำหรับหน้ารายละเอียดบุคลากรแต่ละท่าน'
                  : 'Dynamic route: /teacher/:id for individual personnel detail pages.'}
              </p>
            )}
          </section>
        ))}

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 px-4 py-3.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          <p>
            {lang === 'th'
              ? 'หมายเหตุ: เส้นทางในกลุ่ม “พื้นที่สำหรับผู้ใช้งาน” ต้องเข้าสู่ระบบด้วยบัญชีที่มีสิทธิ์ตามบทบาท หากยังไม่ได้เข้าสู่ระบบ ระบบจะพาไปยังหน้าเข้าสู่ระบบหรือแสดงข้อความแจ้งสิทธิ์การเข้าถึง'
              : 'Note: routes in the “Authenticated Areas” group require a signed-in account with the appropriate role. Unauthenticated visitors are redirected to login or shown an access notice.'}
          </p>
        </div>
      </div>
    </LegalDraftLayout>
  );
};

export default SitemapPage;
