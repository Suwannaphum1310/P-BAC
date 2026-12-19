import { useState, useEffect, useRef } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BackToTop from '@/components/BackToTop';
import { Link } from 'react-router-dom';
import aboutImg from '@/assets/about-college.jpg';
import logo from '@/assets/logo.png';
import { useSEO } from '@/hooks/useSEO';
import { useLanguage } from '@/hooks/useLanguage';
import { supabase } from '@/integrations/supabase/client';
import {
  Building2,
  GraduationCap,
  Award,
  Users,
  BookOpen,
  ChevronRight,
  ShieldCheck,
  Target,
  Compass,
  Lightbulb,
  HeartHandshake,
  MapPin,
  Phone,
  Mail,
  Clock,
  ScrollText,
  Quote
} from 'lucide-react';

interface StatsConfig {
  mode: 'database' | 'manual';
  manualDepartments?: number;
  manualTeachers?: number;
  manualStudents?: number;
  manualExperience?: number;
  teachersSuffix?: string;
  studentsSuffix?: string;
}

const DEFAULT_CONFIG: StatsConfig = {
  mode: 'database',
  teachersSuffix: '+',
  studentsSuffix: '+',
};

const AboutPage = () => {
  const { lang } = useLanguage();

  // Active section tracking for table of contents
  const [activeTab, setActiveTab] = useState<'profile' | 'philosophy' | 'director' | 'history' | 'structure' | 'curriculum'>('profile');

  // Live database counts
  const [dbCounts, setDbCounts] = useState({
    departments: 5,
    teachers: 10,
    students: 6,
    experience: Math.max(10, new Date().getFullYear() - 2014)
  });

  const [config] = useState<StatsConfig>(DEFAULT_CONFIG);

  useSEO({
    title: lang === 'th' ? 'ข้อมูลทั่วไปและประวัติวิทยาลัย | วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)' : 'About Us & College Profile | Phuwiang Bundit Technological College (P-BAC)',
    description: lang === 'th'
      ? 'ข้อมูลทั่วไป ประวัติความเป็นมา ปรัชญา วิสัยทัศน์ พันธกิจ และโครงสร้างการบริหารงาน วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC) สถาบันการศึกษาสายวิชาชีพชั้นนำในจังหวัดขอนแก่น'
      : 'Institutional background, philosophy, vision, mission, and administrative structure of Phuwiang Bundit Technological College (P-BAC), a premier vocational institute in Khon Kaen.',
  });

  // Fetch real statistics from Supabase database
  const fetchRealStats = async () => {
    try {
      const { data } = await supabase.rpc('public_college_stats');
      const stats = (data || {}) as { departments?: number; teachers?: number; students?: number };

      const currentYear = new Date().getFullYear();
      const experienceYears = Math.max(10, currentYear - 2014); // ก่อตั้ง 2557 (2014)

      setDbCounts({
        departments: stats.departments ?? 0,
        teachers: stats.teachers ?? 0,
        students: stats.students ?? 0,
        experience: experienceYears
      });
    } catch (err) {
      console.error('Error fetching real stats for About page:', err);
    }
  };

  useEffect(() => {
    fetchRealStats();

    const channel = supabase
      .channel('about-stats-live-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'teachers' }, () => fetchRealStats())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'departments' }, () => fetchRealStats())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const effectiveCounts = {
    departments: config.mode === 'manual' && config.manualDepartments !== undefined ? config.manualDepartments : dbCounts.departments,
    teachers: config.mode === 'manual' && config.manualTeachers !== undefined ? config.manualTeachers : dbCounts.teachers,
    students: config.mode === 'manual' && config.manualStudents !== undefined ? config.manualStudents : dbCounts.students,
    experience: config.mode === 'manual' && config.manualExperience !== undefined ? config.manualExperience : dbCounts.experience,
  };

  // Smooth count-up animation
  const statsSectionRef = useRef<HTMLDivElement>(null);
  const [displayCounts, setDisplayCounts] = useState({
    departments: 0,
    teachers: 0,
    students: 0,
    experience: 0
  });
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated) {
          setHasAnimated(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    if (statsSectionRef.current) {
      observer.observe(statsSectionRef.current);
    }
    return () => observer.disconnect();
  }, [hasAnimated]);

  useEffect(() => {
    if (!hasAnimated) return;

    const duration = 1200;
    const steps = 30;
    const interval = duration / steps;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      const progress = step / steps;
      const ease = 1 - Math.pow(1 - progress, 3);

      setDisplayCounts({
        departments: Math.round(effectiveCounts.departments * ease),
        teachers: Math.round(effectiveCounts.teachers * ease),
        students: Math.round(effectiveCounts.students * ease),
        experience: Math.round(effectiveCounts.experience * ease)
      });

      if (step >= steps) {
        clearInterval(timer);
        setDisplayCounts(effectiveCounts);
      }
    }, interval);

    return () => clearInterval(timer);
  }, [hasAnimated, effectiveCounts.departments, effectiveCounts.teachers, effectiveCounts.students, effectiveCounts.experience]);

  const currentDeptVal = hasAnimated ? displayCounts.departments : effectiveCounts.departments;
  const currentTeachVal = hasAnimated ? displayCounts.teachers : effectiveCounts.teachers;
  const currentStudVal = hasAnimated ? displayCounts.students : effectiveCounts.students;
  const currentExpVal = hasAnimated ? displayCounts.experience : effectiveCounts.experience;

  const teachSuffix = config.mode === 'manual' ? (config.teachersSuffix || '') : (effectiveCounts.teachers >= 10 ? '+' : '');
  const studSuffix = config.mode === 'manual' ? (config.studentsSuffix || '') : (effectiveCounts.students >= 10 ? '+' : '');

  const statsList = lang === 'th' ? [
    { 
      value: String(currentDeptVal), 
      label: 'สาขาวิชาที่เปิดสอน', 
      icon: BookOpen,
      sublabel: 'หลักสูตรมาตรฐาน ปวช. และ ปวส.'
    },
    { 
      value: `${currentTeachVal}${teachSuffix}`, 
      label: 'คณาจารย์และบุคลากร', 
      icon: GraduationCap,
      sublabel: 'คณาจารย์ผู้ทรงคุณวุฒิและเชี่ยวชาญ'
    },
    { 
      value: `${currentStudVal}${studSuffix}`, 
      label: 'นักศึกษาในระบบ', 
      icon: Users,
      sublabel: 'กำลังศึกษาในภาคเรียนปัจจุบัน'
    },
    { 
      value: `${currentExpVal}+`, 
      label: 'ปีแห่งการก่อตั้ง', 
      icon: Award,
      sublabel: 'มุ่งมั่นพัฒนาการศึกษาสายวิชาชีพ'
    },
  ] : [
    { 
      value: String(currentDeptVal), 
      label: 'Academic Programs', 
      icon: BookOpen,
      sublabel: 'Vocational Cert. & Diploma Levels'
    },
    { 
      value: `${currentTeachVal}${teachSuffix}`, 
      label: 'Faculty & Instructors', 
      icon: GraduationCap,
      sublabel: 'Qualified Teaching Specialists'
    },
    { 
      value: `${currentStudVal}${studSuffix}`, 
      label: 'Enrolled Students', 
      icon: Users,
      sublabel: 'Active Registered Learners'
    },
    { 
      value: `${currentExpVal}+`, 
      label: 'Years of Excellence', 
      icon: Award,
      sublabel: 'Committed to Vocational Standards'
    },
  ];

  // Core missions
  const missions = lang === 'th' ? [
    {
      no: '01',
      title: 'จัดการเรียนการสอนเน้นสมรรถนะวิชาชีพ (Competency-Based)',
      desc: 'มุ่งเน้นการฝึกปฏิบัติจริงกับอุปกรณ์ที่ทันสมัย เพื่อให้ผู้เรียนมีความรู้ ทักษะ และความเชี่ยวชาญที่ตรงกับความต้องการของสถานประกอบการ'
    },
    {
      no: '02',
      title: 'ยกระดับศักยภาพคณาจารย์และบุคลากรทางการศึกษา',
      desc: 'ส่งเสริมการพัฒนาองค์ความรู้ทางเทคโนโลยี นวัตกรรมการสอน และงานวิจัยสิ่งประดิษฐ์คนรุ่นใหม่อย่างสม่ำเสมอ'
    },
    {
      no: '03',
      title: 'สร้างเครือข่ายความร่วมมือแบบทวิภาคี (Dual Vocational Training)',
      desc: 'ประสานความร่วมมือกับสถานประกอบการทั้งภาครัฐและเอกชน เพื่อส่งเสริมการฝึกงานและการมีงานทำหลังจบการศึกษา'
    },
    {
      no: '04',
      title: 'ปลูกฝังคุณธรรม จริยธรรม และจิตสำนึกแห่งวิชาชีพ',
      desc: 'พัฒนาผู้เรียนให้มีวินัย ความรับผิดชอบต่อตนเอง สังคม สิ่งแวดล้อม และยึดมั่นในจรรยาบรรณวิชาชีพ'
    }
  ] : [
    {
      no: '01',
      title: 'Competency-Based Vocational Instruction',
      desc: 'Deliver hands-on professional training with modern technology to match industrial workforce standards.'
    },
    {
      no: '02',
      title: 'Faculty & Staff Development',
      desc: 'Continually enhance technological proficiencies, innovative teaching methodologies, and vocational research.'
    },
    {
      no: '03',
      title: 'Dual Vocational Partnerships',
      desc: 'Coordinate with public and private employers to support internships and employment after graduation.'
    },
    {
      no: '04',
      title: 'Morality & Professional Ethics',
      desc: 'Nurture student discipline, social responsibility, civic consciousness, and high professional standards.'
    }
  ];

  // Administrative departments
  const administrativeDivisions = lang === 'th' ? [
    {
      name: 'ฝ่ายบริหารงานวิทยาลัยและแผนงาน',
      position: 'รองผู้อำนวยการวิทยาลัย',
      tasks: 'การวางแผนยุทธศาสตร์ นโยบายการเงิน งบประมาณ และบริหารงานทั่วไป',
      icon: Building2
    },
    {
      name: 'ฝ่ายวิชาการและงานทะเบียน',
      position: 'หัวหน้าฝ่ายวิชาการ',
      tasks: 'การพัฒนาหลักสูตร การจัดการเรียนการสอน งานวัดและประเมินผล และงานทะเบียนนักศึกษา',
      icon: BookOpen
    },
    {
      name: 'ฝ่ายพัฒนากิจการนักเรียนนักศึกษา',
      position: 'หัวหน้าฝ่ายพัฒนากิจการฯ',
      tasks: 'งานปกครอง วินัยนักศึกษา งานกิจกรรมลูกเสือวิสามัญ กีฬา และสวัสดิการนักศึกษา',
      icon: Users
    },
    {
      name: 'ฝ่ายความร่วมมือและส่งเสริมวิชาชีพ',
      position: 'หัวหน้าฝ่ายความร่วมมือฯ',
      tasks: 'งานทวิภาคี ความร่วมมือกับสถานประกอบการ งานแนะแนวและส่งเสริมการมีงานทำ',
      icon: HeartHandshake
    }
  ] : [
    {
      name: 'College Administration & Planning',
      position: 'Deputy Director',
      tasks: 'Strategic planning, financial administration, and general college management.',
      icon: Building2
    },
    {
      name: 'Academic Affairs & Registration',
      position: 'Head of Academic Affairs',
      tasks: 'Curriculum development, teaching assessment, grade records, and student registrar.',
      icon: BookOpen
    },
    {
      name: 'Student Affairs & Activities',
      position: 'Head of Student Affairs',
      tasks: 'Student discipline, Rover Scouts program, athletics, and student welfare.',
      icon: Users
    },
    {
      name: 'Industry Cooperation & Careers',
      position: 'Head of Cooperation',
      tasks: 'Dual-vocational training, enterprise networking, career guidance, and internships.',
      icon: HeartHandshake
    }
  ];

  // Timeline milestones
  const timelineMilestones = lang === 'th' ? [
    {
      year: '2557 (2014)',
      title: 'การจัดตั้งสถานศึกษา',
      desc: 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต ได้รับการจัดตั้งขึ้นอย่างเป็นทางการ ณ อำเภอภูเวียง จังหวัดขอนแก่น เพื่อขยายโอกาสทางการศึกษาสายวิชาชีพ'
    },
    {
      year: '2560 (2017)',
      title: 'ขยายหลักสูตรวิชาชีพช่างอุตสาหกรรมและพาณิชยกรรม',
      desc: 'เปิดการเรียนการสอนครบทั้งระดับ ปวช. และ ปวส. พร้อมสร้างอาคารปฏิบัติการเฉพาะทาง'
    },
    {
      year: '2564 (2021)',
      title: 'ยกระดับการศึกษาทวิภาคีและเทคโนโลยีดิจิทัล',
      desc: 'ลงนามความร่วมมือกับสถานประกอบการชั้นนำ เพิ่มสาขาวิชาเทคโนโลยีธุรกิจดิจิทัล และระบบการเรียนรู้ออนไลน์'
    },
    {
      year: '2569 (ปัจจุบัน)',
      title: 'พัฒนาระบบบริหารจัดการดิจิทัลเต็มรูปแบบ',
      desc: 'พัฒนาระบบ P-BAC Portal & Database Studio เพื่อเชื่อมโยงฐานข้อมูลการศึกษา ตารางเรียน และงานบริการนักศึกษาแบบเรียลไทม์'
    }
  ] : [
    {
      year: '2014',
      title: 'Foundation of the College',
      desc: 'Phuwiang Bundit Technological College was officially established in Phu Wiang District, Khon Kaen Province.'
    },
    {
      year: '2017',
      title: 'Curriculum & Facility Expansion',
      desc: 'Offered full certified programs in both Vocational Certificate and High Vocational Certificate levels.'
    },
    {
      year: '2021',
      title: 'Dual-Vocational & Digital Transformation',
      desc: 'Partnered with prominent industrial corporations and introduced Digital Business Technology courses.'
    },
    {
      year: '2026 (Present)',
      title: 'Fully Digital Integrated Campus',
      desc: 'Deployed real-time educational management systems, student digital transcripts, and modern learning infrastructures.'
    }
  ];

  return (
    <div className="min-h-screen font-sans bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors">
      <Header />

      {/* ═════════════════════════════════════════════════════════════════
          OFFICIAL INSTITUTIONAL HERO HEADER
          ═════════════════════════════════════════════════════════════════ */}
      <section className="relative pt-8 sm:pt-12 md:pt-14 pb-16 md:pb-20 overflow-hidden bg-gradient-to-b from-slate-900 via-slate-900/95 to-slate-950 text-white border-b border-white/10">
        {/* Subtle Luxury Background Grid & Watermark Emblem */}
        <div className="absolute inset-0 bg-[radial-gradient(#ffffff0a_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-[#F29F24]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="container mx-auto px-4 relative z-10 text-center max-w-5xl">
          {/* Government / Vocational Affiliation Pill */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/15 backdrop-blur-md text-xs sm:text-sm text-slate-200 mb-6 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span>
              {lang === 'th'
                ? 'สถานศึกษาอาชีวศึกษามาตรฐาน สังกัดสำนักงานคณะกรรมการการอาชีวศึกษา (สอศ.)'
                : 'Accredited Vocational College under the Office of the Vocational Education Commission'}
            </span>
          </div>

          {/* Official Emblem & Institution Names */}
          <div className="flex flex-col items-center gap-4 mb-6">
            <div className="relative p-2 rounded-3xl bg-white/10 border border-white/20 backdrop-blur-md shadow-2xl">
              <img
                src={logo}
                alt="ตราสัญลักษณ์วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต"
                className="w-20 h-20 sm:w-24 sm:h-24 object-contain drop-shadow-md"
              />
            </div>
            
            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white font-display">
                {lang === 'th' ? 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต' : 'Phuwiang Bundit Technological College'}
              </h1>
              <p className="text-base sm:text-xl font-medium text-amber-300/95 tracking-wide">
                PHUWIANG BUNDIT TECHNOLOGICAL COLLEGE (P-BAC)
              </p>
              <p className="text-xs sm:text-sm text-slate-300 max-w-2xl mx-auto pt-1">
                {lang === 'th'
                  ? 'อำเภอภูเวียง จังหวัดขอนแก่น • สถาบันการศึกษาสายวิชาชีพชั้นนำ มุ่งมั่นผลิตบัณฑิตคุณภาพสู่มาตรฐานสากล'
                  : 'Phu Wiang District, Khon Kaen Province • Premier Institute Fostering Professional Competence & Ethics'}
              </p>
            </div>
          </div>

          {/* Formal Breadcrumbs */}
          <div className="flex items-center justify-center gap-2 text-xs sm:text-sm text-slate-400">
            <Link to="/" className="hover:text-white transition-colors">{lang === 'th' ? 'หน้าหลัก' : 'Home'}</Link>
            <ChevronRight size={14} className="text-slate-500" />
            <span className="text-amber-400 font-semibold">{lang === 'th' ? 'ข้อมูลทั่วไปและประวัติวิทยาลัย' : 'College Profile'}</span>
          </div>

          {/* Quick Jump Tab Bar */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-2 pt-6 border-t border-white/10 text-xs sm:text-sm">
            {[
              { id: 'profile', labelTh: 'ข้อมูลทั่วไป', labelEn: 'Overview' },
              { id: 'director', labelTh: 'สารจากผู้อำนวยการ', labelEn: "Director's Address" },
              { id: 'philosophy', labelTh: 'ปรัชญา & วิสัยทัศน์', labelEn: 'Philosophy & Vision' },
              { id: 'history', labelTh: 'ประวัติความเป็นมา', labelEn: 'History' },
              { id: 'structure', labelTh: 'โครงสร้างการบริหาร', labelEn: 'Administration' },
              { id: 'curriculum', labelTh: 'หลักสูตรที่เปิดสอน', labelEn: 'Curriculum' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id as any);
                  const el = document.getElementById(tab.id);
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className={`px-3.5 py-1.5 rounded-full font-medium transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
                    : 'bg-white/5 hover:bg-white/15 text-slate-200 border border-white/10'
                }`}
              >
                {lang === 'th' ? tab.labelTh : tab.labelEn}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════════
          SECTION 1: OVERVIEW & GENERAL INFORMATION (ข้อมูลทั่วไป)
          ═════════════════════════════════════════════════════════════════ */}
      <section id="profile" className="py-16 scroll-mt-24">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            {/* College Campus Photo Card */}
            <div className="lg:col-span-5 relative group">
              <div className="relative rounded-3xl overflow-hidden border border-slate-200 dark:border-white/10 shadow-2xl bg-white dark:bg-slate-900 ">
                <img
                  src={aboutImg}
                  alt="อาคารและบรรยากาศวิทยาลัยเทคโนโลยีภูเวียงบัณฑิต"
                  className="w-full h-80 sm:h-96 object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-4 left-4 right-4 text-white text-left">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-black/60 backdrop-blur-md text-[11px] font-semibold text-amber-300 border border-white/10 mb-1">
                    <Building2 size={12} />
                    <span>อาคารเรียนและศูนย์ฝึกปฏิบัติการ P-BAC</span>
                  </div>
                  <p className="text-xs text-slate-200 font-light leading-relaxed">
                    วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต อำเภอภูเวียง จังหวัดขอนแก่น
                  </p>
                </div>
              </div>
            </div>

            {/* Institutional Information & Facts */}
            <div className="lg:col-span-7 text-left space-y-5">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  {lang === 'th' ? 'ข้อมูลสถานศึกษา' : 'INSTITUTIONAL PROFILE'}
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
                  {lang === 'th'
                    ? 'สถาบันการศึกษาสายอาชีพเพื่อการพัฒนาชุมชนและสังคม'
                    : 'A Leading Technical College for Community & Social Development'}
                </h2>
              </div>

              <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-sm sm:text-base">
                {lang === 'th'
                  ? 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC) เป็นสถานศึกษาเอกชนประเภทอาชีวศึกษา จัดตั้งขึ้นอย่างเป็นทางการเพื่อรองรับการศึกษาต่อสายวิชาชีพของนักเรียนในเขตอำเภอภูเวียง จังหวัดขอนแก่น และพื้นที่ใกล้เคียง โดยมุ่งเน้นการจัดการเรียนการสอนตามมาตรฐานคุณวุฒิวิชาชีพแห่งชาติ ทั้งในระดับประกาศนียบัตรวิชาชีพ (ปวช.) และระดับประกาศนียบัตรวิชาชีพชั้นสูง (ปวส.)'
                  : 'Phuwiang Bundit Technological College (P-BAC) is an accredited private vocational institution established to provide high-standard vocational qualifications in both Vocational Certificate (Voc. Cert) and High Vocational Certificate (Diploma) levels.'}
              </p>

              {/* Official Credentials Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-white/10 shadow-sm flex items-start gap-3 ">
                  <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      {lang === 'th' ? 'สังกัดและมาตรฐานการศึกษา' : 'Accreditation'}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {lang === 'th' ? 'สำนักงานคณะกรรมการการอาชีวศึกษา' : 'Vocational Education Commission'}
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-white/10 shadow-sm flex items-start gap-3 ">
                  <div className="p-2 rounded-xl bg-[#F29F24]/10 text-[#EAB308] dark:text-[#FFD166] shrink-0">
                    <GraduationCap size={20} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      {lang === 'th' ? 'ระดับที่เปิดการสอน' : 'Programs Offered'}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {lang === 'th' ? 'ระดับ ปวช. และ ปวส. 5 สาขาวิชา' : 'Voc. Cert. & Diploma (5 Major Fields)'}
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-white/10 shadow-sm flex items-start gap-3 ">
                  <div className="p-2 rounded-xl bg-blue-600/10 text-blue-600 dark:text-blue-400 shrink-0">
                    <MapPin size={20} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      {lang === 'th' ? 'ที่ตั้งสถานศึกษา' : 'College Location'}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {lang === 'th' ? 'อ.ภูเวียง จ.ขอนแก่น 40150' : 'Phu Wiang, Khon Kaen 40150'}
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-white/10 shadow-sm flex items-start gap-3 ">
                  <div className="p-2 rounded-xl bg-emerald-600/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                    <HeartHandshake size={20} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      {lang === 'th' ? 'ระบบทวิภาคีและการมีงานทำ' : 'Industry Linkages'}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {lang === 'th' ? 'ร่วมมือกับสถานประกอบการชั้นนำ' : 'Cooperative Dual Vocational Education'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════════
          SECTION 2: DIRECTOR'S OFFICIAL ADDRESS (สารจากผู้อำนวยการ)
          ═════════════════════════════════════════════════════════════════ */}
      <section id="director" className="py-16 bg-white/70 dark:bg-slate-900/40 border-y border-slate-200 dark:border-white/10 scroll-mt-24">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="relative rounded-3xl p-8 sm:p-12 bg-gradient-to-br from-slate-900 to-slate-950  text-slate-900 dark:text-white border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden text-left">
            {/* Background Seal Watermark */}
            <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 w-80 h-80 opacity-10 pointer-events-none">
              <img src={logo} alt="ตราสัญลักษณ์" className="w-full h-full object-contain" />
            </div>

            <div className="relative z-10 space-y-6">
              <div className="flex items-center gap-2.5 text-amber-400">
                <Quote size={28} className="rotate-180" />
                <span className="text-xs font-bold tracking-widest uppercase">
                  {lang === 'th' ? 'สารจากผู้อำนวยการวิทยาลัย' : "DIRECTOR'S STATEMENT"}
                </span>
              </div>

              <h3 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white leading-snug">
                {lang === 'th'
                  ? '"เราสอนทักษะวิชาชีพ ฝึกปฏิบัติจริง และดูแลนักเรียนระหว่างเรียน"'
                  : '"We teach vocational skills, provide hands-on training, and support students during their studies."'}
              </h3>

              <div className="space-y-4 text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed font-light">
                <p>
                  {lang === 'th'
                    ? 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิตเปิดสอนหลักสูตร ปวช. และ ปวส. ทุกแผนกวิชา คณาจารย์จัดการเรียนการสอนภาคทฤษฎีควบคู่กับการฝึกปฏิบัติในช็อปฝึกงานและห้องปฏิบัติการ'
                    : 'Phuwiang Bundit Technological College offers Certificate and Diploma programs. Teachers provide classroom lessons alongside hands-on practice in workshops and laboratories.'}
                </p>
                <p>
                  {lang === 'th'
                    ? 'วิทยาลัยมีช่องทางให้นักเรียนตรวจผลการเรียน ดาวน์โหลดเอกสาร และติดต่อสอบถามข้อมูลผ่านเว็บไซต์และโทรศัพท์ของวิทยาลัย'
                    : 'Students can check grades, download documents, and contact the college through the channels listed on this website.'}
                </p>
              </div>

              {/* Director Signature & Profile */}
              <div className="pt-6 border-t border-slate-200 dark:border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h4 className="text-lg font-bold text-slate-900 dark:text-white">{lang === 'th' ? 'ผู้อำนวยการวิทยาลัย' : 'College Director'}</h4>
                  <p className="text-xs text-amber-300 font-medium">{lang === 'th' ? 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต' : 'Phuwiang Bundit Technological College'}</p>
                  <p className="text-xs text-slate-400">Phuwiang Bundit Technological College (P-BAC)</p>
                </div>

                <Link
                  to="/teachers"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-900 dark:text-white text-xs font-bold border border-slate-300 dark:border-white/20 transition-all cursor-pointer"
                >
                  <Users size={14} />
                  <span>{lang === 'th' ? 'ดูทำเนียบคณะผู้บริหารและคณาจารย์' : 'Executive & Faculty Directory'}</span>
                  <ChevronRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════════
          SECTION 3: PHILOSOPHY, VISION, MISSION, IDENTITY (ปรัชญา วิสัยทัศน์ พันธกิจ)
          ═════════════════════════════════════════════════════════════════ */}
      <section id="philosophy" className="py-20 scroll-mt-24">
        <div className="container mx-auto px-4 max-w-6xl text-left space-y-12">
          <div className="text-center max-w-3xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              {lang === 'th' ? 'ปรัชญาและวิสัยทัศน์' : 'Philosophy & Vision'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {lang === 'th' ? 'ปรัชญาและวิสัยทัศน์' : 'Philosophy & Vision'}
            </h2>
            <div className="w-16 h-1 bg-amber-500 rounded-full mx-auto mt-2" />
          </div>

          {/* Philosophy, Vision, Identity Bento Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Philosophy Card */}
            <div className="p-8 rounded-3xl bg-white/75 dark:bg-slate-900/70 backdrop-blur-[8px]  border border-slate-200 dark:border-white/10 shadow-lg relative overflow-hidden group hover:border-amber-400/50 transition-all duration-300">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-6">
                <Lightbulb size={24} />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 block mb-1">
                {lang === 'th' ? 'ปรัชญาของวิทยาลัย' : 'COLLEGE PHILOSOPHY'}
              </span>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-3">
                {lang === 'th' ? '"ความรู้คู่คุณธรรม นำเทคโนโลยี พัฒนาวิชาชีพ"' : '"Knowledge, Ethics, Technology & Professionalism"'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {lang === 'th'
                  ? 'มุ่งเน้นการจัดการศึกษาที่ให้ผู้เรียนมีความรู้ทางวิชาการและทักษะปฏิบัติจริง ควบคู่กับการมีคุณธรรม จริยธรรม และก้าวทันเทคโนโลยีสมัยใหม่'
                  : 'Fostering competent learners equipped with practical capabilities, moral integrity, and technological readiness.'}
              </p>
            </div>

            {/* Vision Card */}
            <div className="p-8 rounded-3xl bg-white/75 dark:bg-slate-900/70 backdrop-blur-[8px]  border border-slate-200 dark:border-white/10 shadow-lg relative overflow-hidden group hover:border-[#8b0000]/50 transition-all duration-300">
              <div className="w-12 h-12 rounded-2xl bg-[#F29F24]/10 text-[#EAB308] dark:text-[#FFD166] flex items-center justify-center mb-6">
                <Compass size={24} />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#8b0000] dark:text-[#FFD166] block mb-1">
                {lang === 'th' ? 'วิสัยทัศน์' : 'COLLEGE VISION'}
              </span>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-3">
                {lang === 'th'
                  ? 'สถาบันอาชีวศึกษาชั้นนำ มุ่งสู่มาตรฐานสากล'
                  : 'Leading Vocational Institute towards Global Standards'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {lang === 'th'
                  ? 'เป็นสถาบันการศึกษาสายวิชาชีพชั้นนำ ที่มุ่งมั่นผลิตบุคลากรคุณภาพ มีทักษะเทคโนโลยีล้ำสมัย เปี่ยมด้วยคุณธรรม จริยธรรม สู่ตลาดแรงงานทั้งในและต่างประเทศ'
                  : 'A premier vocational institution dedicated to producing high-caliber workforce with modern technological proficiencies.'}
              </p>
            </div>

            {/* Identity & Uniqueness Card */}
            <div className="p-8 rounded-3xl bg-white/75 dark:bg-slate-900/70 backdrop-blur-[8px]  border border-slate-200 dark:border-white/10 shadow-lg relative overflow-hidden group hover:border-blue-400/50 transition-all duration-300">
              <div className="w-12 h-12 rounded-2xl bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-6">
                <Target size={24} />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 block mb-1">
                {lang === 'th' ? 'อัตลักษณ์และเอกลักษณ์' : 'IDENTITY & UNIQUENESS'}
              </span>
              <div className="space-y-3">
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wide">
                    {lang === 'th' ? 'อัตลักษณ์ผู้เรียน (Identity)' : 'Student Identity'}
                  </h4>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                    {lang === 'th' ? '"ทักษะเด่น เน้นคุณธรรม พร้อมทำงาน"' : '"Skilled, Ethical, Work-Ready"'}
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wide">
                    {lang === 'th' ? 'เอกลักษณ์สถานศึกษา (Uniqueness)' : 'College Uniqueness'}
                  </h4>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                    {lang === 'th' ? '"สถาบันการเรียนรู้คู่เทคโนโลยีอาชีวศึกษา"' : '"Tech-Driven Vocational Academy"'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Missions List */}
          <div className="p-8 sm:p-10 rounded-3xl bg-white/75 dark:bg-slate-900/70 backdrop-blur-[8px]  border border-slate-200 dark:border-white/10 shadow-xl space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <ScrollText size={22} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {lang === 'th' ? 'พันธกิจของวิทยาลัย (Missions)' : 'Institutional Missions'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'th' ? 'แนวทางหลักในการขับเคลื่อนและพัฒนาการจัดการศึกษา 4 ด้าน' : 'Four Core Strategic Drivers'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
              {missions.map((m) => (
                <div key={m.no} className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-white/5 space-y-1.5 text-left">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 font-mono">
                      {m.no}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {m.title}
                    </h4>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pl-8">
                    {m.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════════
          SECTION 4: INSTITUTIONAL STATISTICS (สถิติทางการ)
          ═════════════════════════════════════════════════════════════════ */}
      <section ref={statsSectionRef} className="py-16 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 text-white border-y border-white/10">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center mb-10 space-y-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
              {lang === 'th' ? 'ข้อมูลสถิติและการดำเนินงาน' : 'ACADEMIC STATISTICS'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              {lang === 'th' ? 'สถิติและตัวชี้วัดความพร้อมของสถานศึกษา' : 'Key Institutional Metrics'}
            </h2>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {statsList.map((stat, i) => {
              const IconComp = stat.icon;
              return (
                <div
                  key={i}
                  className="p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md shadow-xl flex flex-col items-center text-center space-y-2 hover:bg-white/10 transition-colors"
                >
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20 mb-1">
                    <IconComp size={22} />
                  </div>
                  <div className="text-3xl sm:text-4xl font-extrabold text-white font-mono tracking-tight">
                    {stat.value}
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-slate-200">
                    {stat.label}
                  </div>
                  <div className="text-[11px] text-slate-400 font-light">
                    {stat.sublabel}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════════
          SECTION 5: HISTORY & MILESTONES (ประวัติความเป็นมา)
          ═════════════════════════════════════════════════════════════════ */}
      <section id="history" className="py-20 scroll-mt-24">
        <div className="container mx-auto px-4 max-w-5xl text-left space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              {lang === 'th' ? 'ประวัติวิทยาลัย' : 'College History'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {lang === 'th' ? 'ประวัติวิทยาลัย' : 'College History'}
            </h2>
            <div className="w-16 h-1 bg-amber-500 rounded-full mx-auto mt-2" />
          </div>

          <div className="relative border-l-2 border-slate-200 dark:border-slate-800 ml-4 sm:ml-8 pl-6 sm:pl-10 space-y-8">
            {timelineMilestones.map((item, idx) => (
              <div key={idx} className="relative group">
                {/* Timeline Dot */}
                <div className="absolute -left-[33px] sm:-left-[49px] top-1.5 w-5 h-5 rounded-full bg-amber-500 border-4 border-slate-50 dark:border-slate-950 shadow-md group-hover:scale-125 transition-transform" />
                
                <div className="p-6 rounded-2xl bg-white/75 dark:bg-slate-900/70 backdrop-blur-[8px]  border border-slate-200 dark:border-white/10 shadow-sm space-y-1.5 hover:shadow-md transition-shadow">
                  <span className="text-xs font-bold text-amber-600 dark:text-amber-400 font-mono tracking-wider">
                    {item.year}
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-light">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════════
          SECTION 6: EMBLEMS & COLLEGE COLORS (ตราสัญลักษณ์และสีประจำ)
          ═════════════════════════════════════════════════════════════════ */}
      <section className="py-16 bg-white/70 dark:bg-slate-900/40 border-y border-slate-200 dark:border-white/10">
        <div className="container mx-auto px-4 max-w-5xl text-left space-y-10">
          <div className="text-center space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              {lang === 'th' ? 'สัญลักษณ์ประจำสถาบัน' : 'INSTITUTIONAL SYMBOLS'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {lang === 'th' ? 'ตราสัญลักษณ์และความหมาย' : 'College Seal & Official Colors'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            {/* College Seal Details */}
            <div className="p-6 sm:p-8 rounded-3xl bg-white/75 dark:bg-slate-900/70 backdrop-blur-[8px]  border border-slate-200 dark:border-white/10 shadow-md flex flex-col sm:flex-row items-center gap-6">
              <img
                src={logo}
                alt="ตราสัญลักษณ์ P-BAC"
                className="w-28 h-28 object-contain shrink-0 drop-shadow-md"
              />
              <div className="space-y-2 text-left">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {lang === 'th' ? 'ตราสัญลักษณ์วิทยาลัย (College Seal)' : 'Official College Seal'}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-light">
                  {lang === 'th'
                    ? 'ตราสัญลักษณ์รูปดอกบัวโผล่พ้นน้ำ บ่งบอกถึงปัญญาอันบริสุทธิ์ การเบ่งบานแห่งความรู้ ล้อมรอบด้วยวงล้อเทคโนโลยี แสดงถึงความก้าวหน้าและการพัฒนางานอาชีวศึกษาอย่างไม่หยุดยั้ง'
                    : 'The lotus emblem symbolizes pure wisdom and enlightenment, encapsulated within a technological gear representing progressive vocational excellence.'}
                </p>
              </div>
            </div>

            {/* Official Colors */}
            <div className="p-6 sm:p-8 rounded-3xl bg-white/75 dark:bg-slate-900/70 backdrop-blur-[8px]  border border-slate-200 dark:border-white/10 shadow-md space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {lang === 'th' ? 'สีประจำวิทยาลัย (Official Colors)' : 'Official Colors'}
              </h3>
              
              <div className="space-y-3">
                <div className="flex items-center gap-4 p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-[#8b0000] shadow-md shrink-0 border border-white/20" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      {lang === 'th' ? 'สีแดงเลือดหมู (Crimson)' : 'Crimson Red'}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {lang === 'th' ? 'หมายถึง ความเสียสละ ความเข้มแข็ง และความมุ่งมั่นในสายวิชาชีพ' : 'Symbolizes sacrifice, courage, and professional determination.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-[#8b0000] shadow-md shrink-0 border border-white/20" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      {lang === 'th' ? 'สีทอง (Gold)' : 'Golden Yellow'}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {lang === 'th' ? 'หมายถึง ความเจริญรุ่งเรือง ปัญญาอันล้ำค่า และความสำเร็จอันทรงเกียรติ' : 'Represents prosperity, valuable intellect, and dignified achievement.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════════
          SECTION 7: ADMINISTRATIVE DIVISIONS (โครงสร้างการบริหาร)
          ═════════════════════════════════════════════════════════════════ */}
      <section id="structure" className="py-20 scroll-mt-24">
        <div className="container mx-auto px-4 max-w-6xl text-left space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              {lang === 'th' ? 'โครงสร้างองค์กร' : 'ORGANIZATION'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {lang === 'th' ? 'โครงสร้างการบริหารและฝ่ายงานวิทยาลัย' : 'Administrative Divisions & Leadership'}
            </h2>
            <div className="w-16 h-1 bg-amber-500 rounded-full mx-auto mt-2" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {administrativeDivisions.map((div, idx) => {
              const DivIcon = div.icon;
              return (
                <div
                  key={idx}
                  className="p-6 rounded-3xl bg-white/75 dark:bg-slate-900/70 backdrop-blur-[8px]  border border-slate-200 dark:border-white/10 shadow-sm hover:shadow-md transition-shadow space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                      <DivIcon size={20} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                        {div.name}
                      </h3>
                      <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold mt-1">
                        {div.position}
                      </p>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-light pt-1 border-t border-slate-100 dark:border-slate-800">
                      {div.tasks}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Link to Full Teachers & Committees page */}
          <div className="text-center pt-4">
            <Link
              to="/teachers"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
            >
              <Users size={16} />
              <span>{lang === 'th' ? 'ดูทำเนียบคณาจารย์และบุคลากรทางการศึกษาทั้งหมด' : 'View Full Faculty & Committee Directory'}</span>
              <ChevronRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════════
          SECTION 8: ACCREDITED CURRICULUM (หลักสูตรมาตรฐาน)
          ═════════════════════════════════════════════════════════════════ */}
      <section id="curriculum" className="py-20 bg-slate-100/70 dark:bg-slate-900/40 border-t border-slate-200 dark:border-white/10 scroll-mt-24">
        <div className="container mx-auto px-4 max-w-5xl text-left space-y-10">
          <div className="text-center space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              {lang === 'th' ? 'หลักสูตรมาตรฐาน' : 'ACADEMIC PROGRAMS'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {lang === 'th' ? 'สาขาวิชาที่เปิดสอนตามมาตรฐาน สอศ.' : 'Accredited Programs (Voc. Cert & Diploma)'}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            {[
              {
                code: 'AUTO',
                nameTh: 'สาขาวิชาช่างยนต์',
                nameEn: 'Automotive Technology',
                levels: 'ปวช. และ ปวส.'
              },
              {
                code: 'ELEC',
                nameTh: 'สาขาวิชาช่างอิเล็กทรอนิกส์',
                nameEn: 'Electronics Technology',
                levels: 'ปวช. และ ปวส.'
              },
              {
                code: 'DBIZ',
                nameTh: 'สาขาวิชาเทคโนโลยีธุรกิจดิจิทัล',
                nameEn: 'Digital Business Technology',
                levels: 'ปวช. และ ปวส.'
              },
              {
                code: 'ACCT',
                nameTh: 'สาขาวิชาการบัญชี',
                nameEn: 'Accounting',
                levels: 'ปวช. และ ปวส.'
              },
              {
                code: 'HOSP',
                nameTh: 'สาขาวิชาการจัดการงานบริการสถานพยาบาล',
                nameEn: 'Hospital Services Management',
                levels: 'ปวช. และ ปวส.'
              },
            ].map((course, idx) => (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-white/75 dark:bg-slate-900/70 backdrop-blur-[8px]  border border-slate-200 dark:border-white/10 shadow-sm space-y-2 text-left hover:border-amber-400/50 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono">
                    {course.code}
                  </span>
                  <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                    {course.levels}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {course.nameTh}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-light">
                  {course.nameEn}
                </p>
              </div>
            ))}
          </div>

          <div className="text-center pt-2">
            <Link
              to="/courses"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
            >
              <BookOpen size={16} />
              <span>{lang === 'th' ? 'ดูรายละเอียดแผนการเรียนทุกสาขาวิชา' : 'Explore Detailed Course Information'}</span>
              <ChevronRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════════
          SECTION 9: OFFICIAL CONTACT & OFFICE HOURS (ข้อมูลติดต่อราชการ)
          ═════════════════════════════════════════════════════════════════ */}
      <section className="py-16 bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-white/10">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="rounded-3xl p-8 sm:p-10 bg-slate-900  text-slate-900 dark:text-white border border-slate-200 dark:border-white/15 shadow-xl text-left">
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div className="space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  {lang === 'th' ? 'ติดต่อหน่วยงานราชการ' : 'OFFICIAL CONTACT'}
                </span>
                <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                  {lang === 'th' ? 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)' : 'Phuwiang Bundit Technological College'}
                </h3>
                <div className="space-y-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-light">
                  <div className="flex items-start gap-2.5">
                    <MapPin size={16} className="text-amber-400 shrink-0 mt-0.5" />
                    <span>บ้านหนองหญ้าปล้อง ตำบลหนองกุงธนสาร อำเภอภูเวียง จังหวัดขอนแก่น 40150</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Phone size={16} className="text-amber-400 shrink-0" />
                    <span>โทรศัพท์: 089-552-6658</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Mail size={16} className="text-amber-400 shrink-0" />
                    <span>อีเมลทางการ: pbac.college@gmail.com</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Clock size={16} className="text-amber-400 shrink-0" />
                    <span>เวลาทำการ: จันทร์ - ศุกร์ 08:30 - 16:30 น. (เว้นวันหยุดราชการ)</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-end">
                <Link
                  to="/register"
                  className="px-6 py-3 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm transition-all text-center shadow-md cursor-pointer"
                >
                  {lang === 'th' ? 'สมัครเรียนออนไลน์ (ปวช./ปวส.)' : 'Apply for Admission'}
                </Link>
                <Link
                  to="/downloads"
                  className="px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 text-slate-900 dark:text-white font-bold text-xs sm:text-sm border border-slate-300 dark:border-white/20 transition-all text-center cursor-pointer"
                >
                  {lang === 'th' ? 'ดาวน์โหลดเอกสารทางการ' : 'Official Documents'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
      <BackToTop />
    </div>
  );
};

export default AboutPage;
