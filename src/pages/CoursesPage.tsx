import React, { useEffect, useState } from 'react';
import PortalPageBar from '@/components/PortalPageBar';
import Footer from '@/components/Footer';
import { useLanguage } from '@/hooks/useLanguage';
import { useSEO } from '@/hooks/useSEO';
import { 
  GraduationCap, BookOpen, Wrench, Cpu, Laptop, HeartPulse, 
  CheckCircle2, ArrowRight, Download, Sparkles, 
  Briefcase, Award, ChevronRight, ChevronDown, Loader2
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { listPrograms, type ProgramRecord } from '@/services/programService';
import automotive from '@/assets/programs/automotive.jpg';
import electronics from '@/assets/programs/electronics.jpg';
import digitalBusiness from '@/assets/programs/digital-business.jpg';
import hospitalService from '@/assets/programs/hospital-service.jpg';

const programImages: Record<string, string> = {
  automotive, electronics, 'digital-business': digitalBusiness, 'hospital-service': hospitalService,
};

interface CourseDetail {
  id: string;
  icon: any;
  nameTh: string;
  nameEn: string;
  levels: ('ปวช.' | 'ปวส.')[];
  taglineTh: string;
  taglineEn: string;
  descTh: string;
  descEn: string;
  highlightSkillsTh: string[];
  highlightSkillsEn: string[];
  careersTh: string[];
  careersEn: string[];
  badgeColor: string;
  accentBg: string;
}

const COURSES_DATA: CourseDetail[] = [
  {
    id: 'automotive',
    icon: Wrench,
    nameTh: 'สาขาวิชาช่างยนต์ (ยานยนต์และเครื่องกล)',
    nameEn: 'Automotive & Mechanical Technology',
    levels: ['ปวช.', 'ปวส.'],
    taglineTh: 'มุ่งเน้นทักษะช่างยนต์สมัยใหม่ เทคโนโลยียานยนต์ไฟฟ้า (EV) และระบบส่งกำลังอัจฉริยะ',
    taglineEn: 'Focusing on modern automotive skills, Electric Vehicles (EV), and smart power transmission systems.',
    descTh: 'หลักสูตรที่สร้างช่างเทคนิคยานยนต์มืออาชีพ มีความเชี่ยวชาญทั้งเครื่องยนต์สันดาปภายใน เครื่องยนต์ดีเซล-เบนซิน ระบบหัวฉีดอิเล็กทรอนิกส์ ระบบปรับอากาศรถยนต์ รวมถึงเทคโนโลยียานยนต์ไฟฟ้าและไฮบริด ปฏิบัติจริงในโรงประลองมาตรฐาน',
    descEn: 'A curriculum that molds professional automotive technicians proficient in internal combustion engines, electronic fuel injection, automotive AC systems, and emerging EV/Hybrid technology with hands-on practice in standard workshops.',
    highlightSkillsTh: [
      'การตรวจวิเคราะห์เครื่องยนต์ด้วยเครื่องมือสแกนคอมพิวเตอร์ OBD-II',
      'ระบบควบคุมอิเล็กทรอนิกส์ยานยนต์และเซนเซอร์',
      'เทคโนโลยีและการบำรุงรักษายานยนต์ไฟฟ้า (EV & Hybrid)',
      'การซ่อมบำรุงระบบส่งกำลัง ช่วงล่าง และเบรก ABS/ESP',
      'งานตัวถังและเทคนิคการพ่นสีรถยนต์มาตรฐานอุตสาหกรรม'
    ],
    highlightSkillsEn: [
      'Engine computerized diagnostics with OBD-II tools',
      'Automotive electronic control systems and sensors',
      'Electric vehicle (EV & Hybrid) maintenance technology',
      'Transmission, suspension, and ABS/ESP brake servicing',
      'Body repair and industrial automotive spray painting'
    ],
    careersTh: [
      'ช่างเทคนิคศูนย์บริการรถยนต์แบรนด์ชั้นนำ (Toyota, Honda, Isuzu ฯลฯ)',
      'เจ้าหน้าที่ตรวจสอบสภาพรถยนต์และฝ่ายเทคนิคประกันภัย',
      'ผู้เชี่ยวชาญติดตั้งและปรับแต่งระบบเครื่องกลยานยนต์',
      'เจ้าของกิจการอู่ซ่อมรถยนต์และศูนย์บริการคาร์แคร์ครบวงจร'
    ],
    careersEn: [
      'Dealership Automotive Technician (Toyota, Honda, Isuzu, etc.)',
      'Vehicle Inspection Specialist & Insurance Technical Assessor',
      'Mechanical & Tuning System Specialist',
      'Automotive Repair Workshop & Car Care Business Owner'
    ],
    badgeColor: 'bg-[#8b0000] text-white dark:text-slate-950 dark:bg-[#EAB308]',
    accentBg: 'from-[#F29F24]/10 to-[#8b0000]/5'
  },
  {
    id: 'electronics',
    icon: Cpu,
    nameTh: 'สาขาวิชาช่างอิเล็กทรอนิกส์ (ระบบอัตโนมัติและ IoT)',
    nameEn: 'Electronics & Automation Technology (IoT)',
    levels: ['ปวช.', 'ปวส.'],
    taglineTh: 'สร้างสรรค์นวัตกรรมดิจิทัล ระบบสมองกลฝังตัว หุ่นยนต์ และ Internet of Things (IoT)',
    taglineEn: 'Innovating digital hardware, embedded microcontrollers, robotics, and Internet of Things (IoT).',
    descTh: 'เรียนรู้ทฤษฎีและปฏิบัติการออกแบบวงจรอิเล็กทรอนิกส์ อุปกรณ์สมาร์ทดีไวซ์ การเขียนโปรแกรมควบคุมไมโครคอนโทรลเลอร์ (Arduino, ESP32, PLC) ระบบควบคุมอัตโนมัติในโรงงานอุตสาหกรรม และการสื่อสารไร้สายเพื่อรองรับยุคอุตสาหกรรม 4.0',
    descEn: 'Study circuit design, smart devices, microcontroller programming (Arduino, ESP32, PLC), industrial automation control, and wireless telecommunications tailored for the Industry 4.0 revolution.',
    highlightSkillsTh: [
      'การออกแบบและสร้างแผ่นวงจรพิมพ์ (PCB Design & Fabrication)',
      'การเขียนโปรแกรมควบคุม Microcontroller & IoT Sensors',
      'ระบบอัตโนมัติทางอุตสาหกรรมและการควบคุมด้วย PLC',
      'การติดตั้งและบำรุงรักษาระบบพลังงานแสงอาทิตย์ (Solar Rooftop)',
      'การซ่อมบำรุงเครื่องมืออิเล็กทรอนิกส์การแพทย์และสื่อสาร'
    ],
    highlightSkillsEn: [
      'PCB Design and prototyping with CAD tools',
      'Microcontroller programming with IoT sensors',
      'Industrial automation and PLC ladder logic control',
      'Solar energy (Solar Rooftop) installation and maintenance',
      'Biomedical and telecommunications equipment maintenance'
    ],
    careersTh: [
      'ช่างเทคนิคระบบอัตโนมัติและหุ่นยนต์ในโรงงานอุตสาหกรรม',
      'ผู้เชี่ยวชาญติดตั้งระบบ Smart Home และอุปกรณ์ IoT',
      'ช่างซ่อมบำรุงอุปกรณ์อิเล็กทรอนิกส์และเครื่องมือวัดทางวิทยาศาสตร์',
      'เจ้าหน้าที่เทคนิคระบบสื่อสารโทรคมนาคมและเสาสัญญาณ'
    ],
    careersEn: [
      'Automation & Robotics Technician in manufacturing plants',
      'Smart Home & IoT System Installation Specialist',
      'Electronic Hardware Maintenance & Instrument Technician',
      'Telecommunications and Network Systems Field Engineer'
    ],
    badgeColor: 'bg-blue-700 text-white dark:bg-blue-600',
    accentBg: 'from-blue-600/10 to-indigo-600/5'
  },
  {
    id: 'digital-business',
    icon: Laptop,
    nameTh: 'สาขาวิชาเทคโนโลยีธุรกิจดิจิทัล (คอมพิวเตอร์ธุรกิจ)',
    nameEn: 'Digital Business Technology & Computing',
    levels: ['ปวช.', 'ปวส.'],
    taglineTh: 'ผสานทักษะไอทีสมัยใหม่ พาณิชย์อิเล็กทรอนิกส์ (E-Commerce) กราฟิก และการตลาดออนไลน์',
    taglineEn: 'Blending modern IT skills, E-Commerce, graphics design, and online digital marketing.',
    descTh: 'พัฒนาผู้เรียนให้มีความเชี่ยวชาญทั้งด้านเทคโนโลยีคอมพิวเตอร์และการบริหารธุรกิจยุคดิจิทัล เรียนรู้การสร้างและดูแลเว็บไซต์ การใช้ระบบสารสนเทศองค์กร (ERP/CRM) การตลาดบนโซเชียลมีเดีย การผลิตสื่อดิจิทัลคอนเทนต์ และการจัดการข้อมูลเบื้องต้น',
    descEn: 'Equipping students with both digital tech and modern enterprise skills: website development, enterprise information systems (ERP/CRM), social media marketing, digital content production, and business data analytics.',
    highlightSkillsTh: [
      'การสร้างเว็บไซต์และการจัดการแพลตฟอร์ม E-Commerce สมัยใหม่',
      'การตลาดดิจิทัลและการยิงแอดโฆษณา (Digital Marketing & Ads)',
      'การผลิตสื่อกราฟิกและตัดต่อวิดีโอเพื่อคอนเทนต์ครีเอเตอร์',
      'การใช้โปรแกรมสำนักงานขั้นสูงและระบบฐานข้อมูลธุรกิจ',
      'ความปลอดภัยทางไซเบอร์และกฎหมายคุ้มครองข้อมูลส่วนบุคคล (PDPA)'
    ],
    highlightSkillsEn: [
      'Modern web design and e-commerce platform management',
      'Digital marketing, SEO, and multi-channel advertising',
      'Graphic design and video editing for social content',
      'Advanced business office applications and database management',
      'Cybersecurity hygiene and data privacy (PDPA) compliance'
    ],
    careersTh: [
      'นักการตลาดออนไลน์และผู้จัดการเนื้อหาโซเชียลมีเดีย (Content Creator)',
      'เจ้าหน้าที่สนับสนุนเทคโนโลยีสารสนเทศ (IT Support) ประจำองค์กร',
      'ผู้ดูแลระบบหน้าร้านออนไลน์และคลังสินค้าดิจิทัล (E-Commerce Admin)',
      'เจ้าของธุรกิจออนไลน์และผู้ประกอบการรุ่นใหม่ (Startup/Freelance)'
    ],
    careersEn: [
      'Digital Marketer & Social Media Content Specialist',
      'Enterprise IT Support & System Administrator',
      'E-Commerce & Digital Storefront Administrator',
      'E-Business Entrepreneur & Freelance Digital Creator'
    ],
    badgeColor: 'bg-emerald-700 text-white',
    accentBg: 'from-emerald-600/10 to-teal-600/5'
  },
  {
    id: 'hospital-service',
    icon: HeartPulse,
    nameTh: 'สาขาวิชาการจัดการงานบริการสถานพยาบาล',
    nameEn: 'Hospital Service Management',
    levels: ['ปวช.', 'ปวส.'],
    taglineTh: 'ก้าวสู่อาชีพสายบริการสุขภาพชั้นนำ เวชระเบียน และการประสานงานการแพทย์อย่างมืออาชีพ',
    taglineEn: 'Stepping into leading healthcare service, medical records, and professional patient coordination careers.',
    descTh: 'หลักสูตรเฉพาะทางที่ตอบโจทย์ความต้องการของโรงพยาบาล คลินิก และศูนย์สุขภาพชั้นนำ เน้นการจัดการงานเวชระเบียน การประสานงานสิทธิการรักษาพยาบาล จิตวิทยาการบริการผู้ป่วย การสื่อสารภาษาอังกฤษสำหรับงานบริการ และจรรยาบรรณวิชาชีพ',
    descEn: 'A specialized program answering soaring healthcare industry demands: electronic medical records management, insurance coordination, patient service psychology, medical English, and healthcare professional ethics.',
    highlightSkillsTh: [
      'ระบบเวชระเบียนอิเล็กทรอนิกส์และการจัดหมวดหมู่โรค (ICD-10)',
      'การประสานงานสิทธิประกันสุขภาพ ประกันสังคม และ พ.ร.บ.',
      'จิตวิทยาการบริการและการสื่อสารในสถานพยาบาล',
      'การปฐมพยาบาลเบื้องต้นและการช่วยฟื้นคืนชีพขั้นพื้นฐาน (CPR & AED)',
      'ภาษาอังกฤษสำหรับการต้อนรับและบริการทางการแพทย์'
    ],
    highlightSkillsEn: [
      'Electronic medical records and disease coding (ICD-10)',
      'Health insurance, social security, and medical claim coordination',
      'Healthcare customer service psychology and communication',
      'First aid and cardiopulmonary resuscitation (CPR & AED)',
      'English for medical reception and healthcare hospitality'
    ],
    careersTh: [
      'เจ้าหน้าที่เวชระเบียนและประสานงานผู้ป่วยในโรงพยาบาลรัฐและเอกชน',
      'พนักงานต้อนรับฝ่ายบริการการแพทย์และคลินิกเวชกรรม/ความงาม',
      'เจ้าหน้าที่ประสานงานสิทธิประกันภัยประจำศูนย์การแพทย์',
      'ผู้ประสานงานและดูแลลูกค้าฝ่ายบริการสุขภาพระดับนานาชาติ'
    ],
    careersEn: [
      'Medical Records & Patient Coordinator in public/private hospitals',
      'Healthcare & Aesthetic Clinic Front Office Specialist',
      'Medical Insurance & Claims Liaison Officer',
      'International Patient Healthcare Service Coordinator'
    ],
    badgeColor: 'bg-purple-700 text-white dark:bg-purple-600',
    accentBg: 'from-purple-600/10 to-pink-600/5'
  }
];

const PROGRAM_ICON_MAP: Record<string, CourseDetail['icon']> = {
  wrench: Wrench,
  cpu: Cpu,
  laptop: Laptop,
  'heart-pulse': HeartPulse,
  'book-open': BookOpen,
  'graduation-cap': GraduationCap,
};

const PROGRAM_THEME_MAP: Record<string, Pick<CourseDetail, 'badgeColor' | 'accentBg'>> = {
  gold: {
    badgeColor: 'bg-[#8b0000] text-white dark:text-slate-950 dark:bg-[#EAB308]',
    accentBg: 'from-[#F29F24]/10 to-[#8b0000]/5',
  },
  blue: {
    badgeColor: 'bg-blue-700 text-white dark:bg-blue-600',
    accentBg: 'from-blue-600/10 to-indigo-600/5',
  },
  emerald: {
    badgeColor: 'bg-emerald-700 text-white',
    accentBg: 'from-emerald-600/10 to-teal-600/5',
  },
  purple: {
    badgeColor: 'bg-purple-700 text-white dark:bg-purple-600',
    accentBg: 'from-purple-600/10 to-pink-600/5',
  },
};

const mapProgramToCourse = (program: ProgramRecord): CourseDetail => {
  const theme = PROGRAM_THEME_MAP[program.theme] || PROGRAM_THEME_MAP.gold;
  return {
    id: program.slug,
    icon: PROGRAM_ICON_MAP[program.icon] || Wrench,
    nameTh: program.name_th,
    nameEn: program.name_en || program.name_th,
    levels: program.levels,
    taglineTh: program.tagline_th || '',
    taglineEn: program.tagline_en || program.tagline_th || '',
    descTh: program.description_th || '',
    descEn: program.description_en || program.description_th || '',
    highlightSkillsTh: program.skills_th || [],
    highlightSkillsEn: program.skills_en || [],
    careersTh: program.careers_th || [],
    careersEn: program.careers_en || [],
    badgeColor: theme.badgeColor,
    accentBg: theme.accentBg,
  };
};

export const CoursesPage: React.FC = () => {
  const { lang } = useLanguage();
  const location = useLocation();
  const [selectedLevel, setSelectedLevel] = useState<'all' | 'ปวช.' | 'ปวส.'>('all');
  const [showLevels, setShowLevels] = useState(false);
  const [expandedCourseIds, setExpandedCourseIds] = useState<Record<string, boolean>>({});
  const toggleCourseDetails = (id: string) =>
    setExpandedCourseIds((prev) => ({ ...prev, [id]: !prev[id] }));
  const [selectedCourseId] = useState<string>('all');
  const [courses, setCourses] = useState<CourseDetail[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);

  useEffect(() => {
    let active = true;
    listPrograms(true)
      .then((rows) => {
        if (active) setCourses(rows.map(mapProgramToCourse));
      })
      .catch((error) => {
        console.error('Error loading programs:', error);
        if (active) setCourses(COURSES_DATA);
      })
      .finally(() => {
        if (active) setCoursesLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // When arriving from a course card on the home page (e.g. /courses#automotive),
  // scroll the matching program into view below the fixed header.
  useEffect(() => {
    if (!location.hash || coursesLoading) return;
    const id = decodeURIComponent(location.hash.slice(1));
    if (window.matchMedia('(max-width: 767px)').matches && courses.some(course => course.id === id)) {
      setExpandedCourseIds((prev) => ({ ...prev, [id]: true }));
    }
    const timer = window.setTimeout(() => {
      const el = document.getElementById(id);
      if (!el) return;
      const offset = window.innerWidth >= 1024 ? 160 : 132;
      window.scrollTo({
        top: el.getBoundingClientRect().top + window.scrollY - offset,
        behavior: 'smooth',
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [location.hash, coursesLoading, courses]);

  useSEO({
    title: lang === 'th' ? 'หลักสูตรที่เปิดสอน (ปวช./ปวส.) | วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)' : 'Programs of Study (Vocational Cert. & Diploma) | P-BAC',
    description: lang === 'th' 
      ? 'รายละเอียดหลักสูตร ปวช. และ ปวส. สาขาวิชาช่างยนต์ อิเล็กทรอนิกส์ ธุรกิจดิจิทัล และการจัดการงานบริการสถานพยาบาล วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต' 
      : 'Explore accredited Vocational Certificate and High Diploma programs in Automotive, Electronics, Digital Business, and Hospital Service Management at P-BAC.'
  });

  const filteredCourses = courses.filter((course) => {
    const matchLevel = selectedLevel === 'all' || course.levels.includes(selectedLevel);
    const matchCourse = selectedCourseId === 'all' || course.id === selectedCourseId;
    return matchLevel && matchCourse;
  });

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-300">
      <PortalPageBar withChat />

      <main className="flex-grow min-w-0 max-md:[overflow-wrap:anywhere] pt-0 pb-16 relative z-10">
        {/* HERO SECTION */}
        <div className="hidden md:block relative overflow-hidden -mt-[72px] lg:-mt-[132px] bg-gradient-to-b from-[#F29F24]/10 via-transparent to-transparent dark:from-[#F29F24]/10 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-[96px] sm:pt-[104px] lg:pt-[172px] pb-12 md:pb-16 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F29F24]/10 dark:bg-[#F29F24]/10 text-[#8b0000] dark:text-[#FFD166] text-xs sm:text-sm font-bold mb-4 border border-[#8b0000]/30">
              <Sparkles size={16} />
              <span>{lang === 'th' ? 'หลักสูตรอาชีวศึกษามาตรฐาน สอศ. กระทรวงศึกษาธิการ' : 'Standard Vocational Curriculum Accredited by MOE'}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight font-display mb-4">
              {lang === 'th' ? 'หลักสูตรที่เปิดสอน (ปวช. / ปวส.)' : 'Vocational Study Programs'}
            </h1>
            <p className="max-w-3xl mx-auto text-sm sm:text-base md:text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
              {lang === 'th'
                ? 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิตสอนทักษะวิชาชีพและฝึกปฏิบัติจริง รองรับการกู้ยืม กยศ. ตามระเบียบของกองทุน และมีโครงการทวิภาคีระหว่างเรียน'
                : 'P-BAC offers vocational certificate and diploma programs with hands-on training, student loans under the fund regulations, and dual vocational training.'}
            </p>

            {/* Quick action buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mt-8">
              <Link to="/register">
                <Button className="bg-red-600 hover:bg-red-700 text-white font-bold px-6 py-2.5 rounded-xl shadow-lg shadow-red-900/25 flex items-center gap-2 text-sm sm:text-base">
                  <GraduationCap size={18} />
                  <span>{lang === 'th' ? 'สมัครเรียนออนไลน์รอบโควตา 2569' : 'Apply Online 2026'}</span>
                </Button>
              </Link>
              <Link to="/downloads">
                <Button variant="outline" className="border-slate-300 dark:border-slate-700 hover:border-[#8b0000] text-slate-700 dark:text-slate-200 font-bold px-5 py-2.5 rounded-xl flex items-center gap-2 text-sm sm:text-base">
                  <Download size={18} />
                  <span>{lang === 'th' ? 'ดาวน์โหลดเล่มหลักสูตร' : 'Download Curriculum Guide'}</span>
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* DEGREE LEVEL OVERVIEW PILLS */}
        <div className="max-w-6xl mx-auto px-4 md:px-6 pt-3 pb-6 md:py-8 rounded-3xl bg-gradient-to-b from-[#F29F24]/[0.06] via-[#F29F24]/[0.03] to-transparent">
          <div className="md:hidden">
            <div className="flex items-center gap-2 text-sm font-bold text-[#8b0000] dark:text-[#FFD166]">
              <GraduationCap size={19} /> {lang === 'th' ? 'ปวช. และ ปวส.' : 'Certificate & Diploma'}
            </div>
            <h1 className="mt-1 text-2xl font-extrabold leading-snug">{lang === 'th' ? 'หลักสูตรที่เปิดสอน' : 'Study programs'}</h1>
            <div className="mt-4 grid grid-cols-2 gap-2 text-sm font-bold">
              <Link to="/register" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#8b0000] px-2 py-2 text-center text-white">
                {lang === 'th' ? 'สมัครเรียน' : 'Apply online'} <ArrowRight size={16} />
              </Link>
              <Link to="/downloads" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-2 py-2 text-center dark:border-white/15 dark:bg-slate-900">
                <Download size={16} /> {lang === 'th' ? 'เล่มหลักสูตร' : 'Guide'}
              </Link>
            </div>
            <button type="button" onClick={() => setShowLevels(!showLevels)} aria-expanded={showLevels} aria-controls="course-levels"
              className="my-2 flex min-h-11 w-full items-center justify-between gap-2 text-left text-sm font-bold text-slate-700 dark:text-slate-200">
              {lang === 'th' ? 'เปรียบเทียบ ปวช. กับ ปวส.' : 'Compare study levels'}
              <ChevronDown size={18} className={showLevels ? 'rotate-180' : ''} />
            </button>
          </div>
          <div id="course-levels" className={`${showLevels ? 'grid' : 'hidden'} md:grid md:grid-cols-2 gap-3 md:gap-6 mb-5 md:mb-12`}>
            {/* Level 1: ปวช. */}
            <div className="bg-white/75 dark:bg-slate-900/70 backdrop-blur-[8px]  border border-slate-200 dark:border-slate-800 rounded-2xl p-4 pl-5 md:p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden text-left">
              <div className="w-2 h-full absolute left-0 top-0 bg-[#8b0000]" />
              <div className="flex flex-wrap items-center gap-1 justify-between mb-3">
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#F29F24]/10 dark:bg-[#F29F24]/10 text-[#8b0000] dark:text-[#FFD166]">
                  {lang === 'th' ? 'ระดับประกาศนียบัตรวิชาชีพ' : 'Vocational Certificate'}
                </span>
                <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300">หลักสูตร 3 ปี</span>
              </div>
              <h3 className="text-base md:text-xl font-extrabold text-slate-900 dark:text-white mb-2">
                {lang === 'th' ? 'ระดับ ปวช. (รับผู้จบ ม.3 หรือเทียบเท่า)' : 'Vocational Certificate (After Grade 9)'}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                {lang === 'th' 
                  ? 'ปูพื้นฐานวิชาชีพภาคทฤษฎีและปฏิบัติอย่างเข้มข้น มีช็อปฝึกงานจริง เน้นฝึกทักษะเฉพาะทางควบคู่ระเบียบวินัย พร้อมก้าวสู่การทำงานหรือศึกษาต่อ ปวส. และระดับปริญญาตรี'
                  : 'Rigorous foundational vocational training with hands-on workshop practice, building industry readiness or pathway to higher diploma and bachelor degrees.'}
              </p>
              <div className="flex flex-wrap gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md">
                  <CheckCircle2 size={13} className="text-green-600" /> กู้ กยศ. ตามระเบียบ
                </span>
                <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md">
                  <CheckCircle2 size={13} className="text-green-600" /> ฝึกงานสถานประกอบการ
                </span>
                <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md">
                  <CheckCircle2 size={13} className="text-green-600" /> ทุนเรียนดี/กิจกรรม
                </span>
              </div>
            </div>

            {/* Level 2: ปวส. */}
            <div className="bg-white/75 dark:bg-slate-900/70 backdrop-blur-[8px]  border border-slate-200 dark:border-slate-800 rounded-2xl p-4 pl-5 md:p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden text-left">
              <div className="w-2 h-full absolute left-0 top-0 bg-[#8b0000]" />
              <div className="flex flex-wrap items-center gap-1 justify-between mb-3">
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950/50 text-amber-900 dark:text-amber-400">
                  {lang === 'th' ? 'ระดับประกาศนียบัตรวิชาชีพชั้นสูง' : 'High Vocational Diploma'}
                </span>
                <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300">หลักสูตร 2 ปี</span>
              </div>
              <h3 className="text-base md:text-xl font-extrabold text-slate-900 dark:text-white mb-2">
                {lang === 'th' ? 'ระดับ ปวส. (รับผู้จบ ปวช. / ม.6 หรือเทียบเท่า)' : 'High Diploma (After Voc. Cert. or Grade 12)'}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                {lang === 'th' 
                  ? 'ยกระดับทักษะช่างเทคนิคและผู้จัดการระดับปฏิบัติการ มีโครงการทวิภาคีร่วมกับองค์กรธุรกิจชั้นนำ ฝึกงานมีเบี้ยเลี้ยง จบแล้วสามารถเทียบโอนเข้าศึกษาต่อปริญญาตรีได้ต่อเนื่อง'
                  : 'Advanced technical competencies and supervisory management with paid dual vocational education apprenticeships, with direct transfer options to Bachelor programs.'}
              </p>
              <div className="flex flex-wrap gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md">
                  <CheckCircle2 size={13} className="text-green-600" /> มีรายได้ระหว่างเรียน
                </span>
                <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md">
                  <CheckCircle2 size={13} className="text-green-600" /> โอกาสต่อปริญญาตรี 2 ปี
                </span>
                <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md">
                  <CheckCircle2 size={13} className="text-green-600" /> ตลาดแรงงานต้องการสูง
                </span>
              </div>
            </div>
          </div>

          {/* FILTER CONTROLS */}
          <div className="flex flex-wrap items-center justify-between gap-2 md:gap-4 md:border-b border-slate-200 dark:border-slate-800 md:pb-5 mb-3 md:mb-8">
            <div className="hidden md:flex items-center gap-2">
              <BookOpen size={20} className="text-[#8b0000] dark:text-[#FFD166]" />
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {lang === 'th' ? 'สาขาวิชาที่เปิดรับสมัคร' : 'Available Departments'}
              </h2>
            </div>

            <div className="grid grid-cols-3 w-full gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-white/5 md:flex md:w-auto md:flex-wrap md:gap-2 md:bg-transparent md:p-0 md:dark:bg-transparent">
              <button
                type="button"
                aria-pressed={selectedLevel === 'all'}
                onClick={() => setSelectedLevel('all')}
                className={`min-h-11 px-1 md:min-h-0 md:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all ${
                  selectedLevel === 'all'
                    ? 'bg-[#8b0000] md:bg-red-600 text-white shadow-sm'
                    : 'bg-white/80 dark:bg-slate-900/75 backdrop-blur-md text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-red-500'
                }`}
              >
                <span className="md:hidden">{lang === 'th' ? 'ทั้งหมด' : 'All'}</span>
                <span className="hidden md:inline">{lang === 'th' ? 'ทุกระดับชั้น' : 'All Levels'}</span>
              </button>
              <button
                type="button"
                aria-pressed={selectedLevel === 'ปวช.'}
                onClick={() => setSelectedLevel('ปวช.')}
                className={`min-h-11 px-1 md:min-h-0 md:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all ${
                  selectedLevel === 'ปวช.'
                    ? 'bg-[#8b0000] md:bg-red-600 text-white shadow-sm'
                    : 'bg-white/80 dark:bg-slate-900/75 backdrop-blur-md text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-red-500'
                }`}
              >
                <span className="md:hidden">{lang === 'th' ? 'ปวช.' : 'Certificate'}</span>
                <span className="hidden md:inline">{lang === 'th' ? 'ระดับ ปวช.' : 'Vocational (ปวช.)'}</span>
              </button>
              <button
                type="button"
                aria-pressed={selectedLevel === 'ปวส.'}
                onClick={() => setSelectedLevel('ปวส.')}
                className={`min-h-11 px-1 md:min-h-0 md:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all ${
                  selectedLevel === 'ปวส.'
                    ? 'bg-[#8b0000] md:bg-red-600 text-white shadow-sm'
                    : 'bg-white/80 dark:bg-slate-900/75 backdrop-blur-md text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-red-500'
                }`}
              >
                <span className="md:hidden">{lang === 'th' ? 'ปวส.' : 'Diploma'}</span>
                <span className="hidden md:inline">{lang === 'th' ? 'ระดับ ปวส.' : 'Diploma (ปวส.)'}</span>
              </button>
            </div>
          </div>

          {/* COURSE CARDS LIST */}
          <div className="space-y-3 md:space-y-8">
            {coursesLoading ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/50 py-16 text-slate-600 dark:text-slate-400">
                <Loader2 className="h-8 w-8 animate-spin text-[#8b0000] dark:text-[#FFD166]" />
                <p className="text-sm font-semibold">
                  {lang === 'th' ? 'กำลังโหลดหลักสูตร...' : 'Loading programs...'}
                </p>
              </div>
            ) : filteredCourses.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/50 py-16 text-center text-slate-600 dark:text-slate-400">
                <BookOpen className="mx-auto mb-3 h-10 w-10 opacity-40" />
                <p className="text-sm font-semibold">
                  {lang === 'th' ? 'ยังไม่มีหลักสูตรที่เผยแพร่ในขณะนี้' : 'No published programs yet.'}
                </p>
                <p className="mt-1 text-xs">
                  {lang === 'th'
                    ? 'กรุณาติดต่อวิทยาลัยหรือกลับมาใหม่อีกครั้ง'
                    : 'Please contact the college or check back later.'}
                </p>
              </div>
            ) : (
              filteredCourses.map((course) => {
                const IconComp = course.icon;
                const expanded = Boolean(expandedCourseIds[course.id]);
                const image = programImages[course.id];
                const title = lang === 'th' ? course.nameTh : course.nameEn;
                return (
                <div
                  key={course.id}
                  id={course.id}
                  className="bg-white/75 dark:bg-slate-900/70 backdrop-blur-[8px]  rounded-2xl md:rounded-3xl border border-slate-200 dark:border-slate-800/80 shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden text-left"
                >
                  <h3 className="md:hidden">
                    <button type="button" aria-expanded={expanded} aria-controls={`details-${course.id}`}
                      onClick={() => toggleCourseDetails(course.id)}
                      className="flex w-full items-center gap-3 p-3 text-left active:bg-slate-500/10">
                      {image ? (
                        <img src={image} alt="" loading="lazy" className="size-[clamp(4rem,20vw,6rem)] shrink-0 rounded-xl object-cover" />
                      ) : (
                        <span className="grid size-16 shrink-0 place-items-center rounded-xl bg-amber-500/10 text-[#8b0000] dark:text-amber-300"><IconComp size={28} /></span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="mb-1 block text-xs font-bold text-[#8b0000] dark:text-[#FFD166]">{course.levels.join('  /  ')}</span>
                        <span className="block text-base font-bold leading-snug">{title}</span>
                      </span>
                      <ChevronDown size={19} className={`shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                    </button>
                  </h3>
                  <div className={`hidden md:flex md:p-8 bg-gradient-to-r ${course.accentBg} border-b border-slate-100 dark:border-slate-800/80 flex-col md:flex-row md:items-center justify-between gap-4`}>
                    <div className="flex items-start gap-4">
                      <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white dark:bg-slate-800 shadow-md flex items-center justify-center text-[#8b0000] dark:text-[#FFD166] shrink-0">
                        <IconComp size={32} />
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {course.levels.map((lvl) => (
                            <span key={lvl} className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900">
                              {lvl}
                            </span>
                          ))}
                        </div>
                        <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-tight">
                          {lang === 'th' ? course.nameTh : course.nameEn}
                        </h3>
                        <p className="text-xs sm:text-sm font-semibold text-[#8b0000] dark:text-[#FFD166]">
                          {lang === 'th' ? course.taglineTh : course.taglineEn}
                        </p>
                      </div>
                    </div>

                    <Link to="/register" className="shrink-0">
                      <Button className="bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl px-5 py-2 text-sm shadow-md flex items-center gap-1.5 w-full sm:w-auto">
                        <span>{lang === 'th' ? 'สมัครสาขานี้' : 'Apply Now'}</span>
                        <ArrowRight size={15} />
                      </Button>
                    </Link>
                  </div>

                  {/* Body Content */}
                  <div id={`details-${course.id}`} className={`${expanded ? 'block' : 'hidden'} md:block px-4 pb-4 md:p-8 space-y-4`}>
                    <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-700 md:hidden">
                      <p className="text-sm font-semibold text-[#8b0000] dark:text-[#FFD166]">{lang === 'th' ? course.taglineTh : course.taglineEn}</p>
                      <Link to="/register" className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#8b0000] text-sm font-bold text-white">
                        {lang === 'th' ? 'สมัครสาขานี้' : 'Apply now'} <ArrowRight size={16} />
                      </Link>
                    </div>
                    <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                      {lang === 'th' ? course.descTh : course.descEn}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                      {/* Highlight Skills */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
                          <Award size={18} className="text-[#8b0000] dark:text-[#FFD166]" />
                          <span>{lang === 'th' ? 'ทักษะเด่นที่คุณจะได้รับ' : 'Core Skills Acquired'}</span>
                        </div>
                        <ul className="space-y-2">
                          {(lang === 'th' ? course.highlightSkillsTh : course.highlightSkillsEn).map((skill, idx) => (
                            <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                              <CheckCircle2 size={15} className="text-green-600 shrink-0 mt-0.5" />
                              <span>{skill}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Career Opportunities */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
                          <Briefcase size={18} className="text-[#8b0000] dark:text-[#FFD166]" />
                          <span>{lang === 'th' ? 'เส้นทางอาชีพและโอกาสงาน' : 'Career Opportunities'}</span>
                        </div>
                        <ul className="space-y-2">
                          {(lang === 'th' ? course.careersTh : course.careersEn).map((career, idx) => (
                            <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                              <ChevronRight size={15} className="text-primary shrink-0 mt-0.5" />
                              <span>{career}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              );
              })
            )}
          </div>

          {/* APPLICATION REQUIREMENTS BANNER */}
          <div className="mt-6 md:mt-14 bg-gradient-to-br from-slate-900 to-slate-950 text-white rounded-3xl p-4 md:p-10 border border-slate-800 shadow-xl relative overflow-hidden text-left">
            <div className="max-w-3xl space-y-4 relative z-10">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                {lang === 'th' ? 'คุณสมบัติและการรับสมัคร' : 'Admissions Criteria'}
              </span>
              <h3 className="text-xl md:text-3xl font-black leading-snug text-white">
                {lang === 'th' ? 'เปิดรับสมัครนักเรียนใหม่ ระดับ ปวช. และ ปวส.' : 'Open admission for Cert. and Diploma programs'}
              </h3>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                {lang === 'th'
                  ? 'รับสมัครทุกแผนกวิชา ทั้งรอบโควตาและรอบปกติ สามารถกู้ยืมเงินกองทุน กยศ. ค่าเล่าเรียนได้ตามระเบียบของกองทุน และมีหอพักให้บริการ'
                  : 'Admission is open for all programs in quota and regular rounds. Student loans (กยศ.) are available under the fund regulations, and dormitory accommodation is provided.'}
              </p>
              <div className="pt-2 flex flex-wrap gap-2 md:gap-4 max-md:[&_a]:w-full max-md:[&_button]:w-full max-md:[&_button]:min-h-11 max-md:[&_button]:h-auto max-md:[&_button]:whitespace-normal max-md:[&_button]:px-2">
                <Link to="/register">
                  <Button className="bg-[#8b0000] md:bg-red-600 hover:bg-red-700 text-white font-bold px-6 py-2.5 rounded-xl shadow-lg">
                    {lang === 'th' ? 'กรอกใบสมัครเรียนออนไลน์' : 'Fill Online Application'}
                  </Button>
                </Link>
                <Link to="/downloads">
                  <Button variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20 font-bold px-5 py-2.5 rounded-xl">
                    {lang === 'th' ? 'ดาวน์โหลดเอกสารระเบียบการ' : 'Download Prospectus'}
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default CoursesPage;

