import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BackToTop from '@/components/BackToTop';
import MessengerButton from '@/components/MessengerButton';
import { useLanguage } from '@/hooks/useLanguage';
import { useSEO } from '@/hooks/useSEO';
import { withBase } from '@/utils/basePath';
import { 
  Users, Trophy, BookOpen, Heart, Sparkles, Building2, 
  ShieldCheck, Coffee, Wifi, Dumbbell, Music, Flag, 
  Compass, FileText, Download, ChevronRight, Calendar,
  MapPin, Edit3, X, Image as ImageIcon
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { getActivities, onActivitiesChanged, CampusActivity } from '@/services/activityService';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

export const CampusLifePage: React.FC = () => {
  const { lang } = useLanguage();
  const { role } = useAuth();
  const isTeacherOrAdmin = role === 'teacher' || role === 'admin';

  const [activeTab, setActiveTab] = useState<'activities' | 'facilities' | 'welfare' | 'handbook'>('activities');
  const [activities, setActivities] = useState<CampusActivity[]>(() => getActivities());
  const [selectedActivity, setSelectedActivity] = useState<CampusActivity | null>(null);

  useEffect(() => {
    setActivities(getActivities());
    const unsub = onActivitiesChanged(list => setActivities(list));
    return unsub;
  }, []);

  useSEO({
    title: lang === 'th' ? 'ชีวิตในวิทยาลัย | วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)' : 'Campus Life | Phuwiang Bundit Technological College (P-BAC)',
    description: lang === 'th'
      ? 'สัมผัสประสบการณ์ชีวิตในวิทยาลัย กิจกรรมนักศึกษา สโมสรนักศึกษา สิ่งอำนวยความสะดวก และคู่มือการใช้ชีวิตในรั้ว P-BAC'
      : 'Explore student life, extracurricular activities, facilities, welfare, and student handbook at P-BAC.'
  });

  const getTagIcon = (tag: string) => {
    if (tag.includes('ประเพณี')) return Flag;
    if (tag.includes('กีฬา')) return Trophy;
    if (tag.includes('สายสัมพันธ์') || tag.includes('รับน้อง')) return Heart;
    if (tag.includes('ลูกเสือ') || tag.includes('ทักษะ')) return Compass;
    if (tag.includes('จิตอาสา')) return Sparkles;
    if (tag.includes('วิชาการ') || tag.includes('นวัตกรรม')) return BookOpen;
    return Users;
  };

  const FACILITIES = [
    {
      nameTh: 'ศูนย์ปฏิบัติการคอมพิวเตอร์และดิจิทัล',
      nameEn: 'Computer & Digital Labs',
      descTh: 'ห้องปฏิบัติการคอมพิวเตอร์ติดตั้งซอฟต์แวร์ทันสมัย อินเทอร์เน็ตไฟเบอร์ออปติกความเร็วสูง รองรับงานกราฟิก และการเรียนรู้ระบบเครือข่าย',
      descEn: 'State-of-the-art computer labs with fiber-optic connectivity for graphics and network training.',
      icon: Wifi
    },
    {
      nameTh: 'โรงประลองช่างยนต์และช็อปอิเล็กทรอนิกส์',
      nameEn: 'Automotive & Electronics Workshops',
      descTh: 'เครื่องมือและอุปกรณ์มาตรฐานอุตสาหกรรม แท่นยกรถ เครื่องตรวจเช็กคอมพิวเตอร์ OBD-II และสถานีทดลองวงจรไฟฟ้าครบครัน',
      descEn: 'Industry-standard automotive lifts, computer diagnostic systems, and electronics workbenches.',
      icon: Building2
    },
    {
      nameTh: 'ห้องปฏิบัติการจำลองการบริการโรงพยาบาล',
      nameEn: 'Simulated Hospital Care Unit',
      descTh: 'ห้องจำลองระบบเวชระเบียนและจุดบริการผู้ป่วย เพื่อฝึกปฏิบัติการต้อนรับ ประสานงานสิทธิการรักษา และฝึกปฐมพยาบาลสมจริง',
      descEn: 'Simulated hospital front-desk and patient-care simulation room for medical services practice.',
      icon: Heart
    },
    {
      nameTh: 'ศูนย์กีฬาและลานสันทนาการ',
      nameEn: 'Sports & Recreational Arena',
      descTh: 'สนามฟุตซอล สนามวอลเลย์บอล สนามเปตองมาตรฐาน และลานกิจกรรมกลางแจ้งสำหรับออกกำลังกายและจัดกิจกรรมสร้างสรรค์',
      descEn: 'Standard futsal, volleyball, and outdoor courts for health and physical activities.',
      icon: Dumbbell
    },
    {
      nameTh: 'โรงอาหารสะอาดและพื้นที่พักผ่อน (Student Lounge)',
      nameEn: 'Clean Canteen & Student Lounge',
      descTh: 'โรงอาหารได้มาตรฐานสุขอนามัย ราคาประหยัด พร้อมพื้นที่นั่งอ่านหนังสือ ทบทวนบทเรียน และทำกิจกรรมร่วมกับเพื่อนฝูง',
      descEn: 'Hygienic canteen and study spaces for reading and collaborative student sessions.',
      icon: Coffee
    },
    {
      nameTh: 'หอประชุมอเนกประสงค์ปรับอากาศ',
      nameEn: 'Air-Conditioned Multi-Purpose Auditorium',
      descTh: 'หอประชุมใหญ่พร้อมระบบแสงสีเสียงมาตรฐาน สำหรับจัดพิธีการ สัมมนาทางวิชาการ การปฐมนิเทศ และกิจกรรมนักศึกษา',
      descEn: 'Full-capacity air-conditioned hall equipped with lighting and audio for events and seminars.',
      icon: Music
    }
  ];

  const WELFARES = [
    {
      titleTh: 'กองทุนเงินให้กู้ยืมเพื่อการศึกษา (กยศ. / กรอ.)',
      titleEn: 'Student Loan Fund (กยศ.)',
      descTh: 'วิทยาลัยมีฝ่ายประสานงาน กยศ. ดูแลให้คำปรึกษาและดำเนินการยื่นกู้ยืมค่าเล่าเรียนและค่าครองชีพแก่นักศึกษาทุกคนที่ประสงค์กู้ยืม',
      descEn: 'Dedicated counseling and administrative support for student loan applications (SLF / กยศ.).',
      highlightTh: 'กู้ได้ตามระเบียบกองทุน'
    },
    {
      titleTh: 'ประกันอุบัติเหตุนักศึกษาตลอด 24 ชั่วโมง',
      titleEn: '24/7 Student Accident Insurance',
      descTh: 'นักศึกษาทุกคนได้รับความคุ้มครองอุบัติเหตุทั้งในและนอกสถานศึกษา สามารถเข้ารับการรักษาในสถานพยาบาลคู่สัญญาได้ทันที',
      descEn: 'Round-the-clock accident insurance coverage both on and off campus nationwide.',
      highlightTh: 'คุ้มครองอุบัติเหตุทุกที่ทั่วประเทศ'
    },
    {
      titleTh: 'โครงการทวิภาคีและการฝึกงานมีรายได้',
      titleEn: 'Dual Vocational Paid Internship',
      descTh: 'โอกาสเข้ารับการฝึกงานในบริษัทและสถานประกอบการพันธมิตร ได้รับเบี้ยเลี้ยงและโอกาสได้รับการบรรจุเข้าทำงานทันทีหลังสำเร็จการศึกษา',
      descEn: 'Dual-vocational internships with partner enterprises featuring stipends and direct hiring.',
      highlightTh: 'มีรายได้ระหว่างเรียน พร้อมโอกาสบรรจุงาน'
    },
    {
      titleTh: 'หอพักนักศึกษาและระบบรักษาความปลอดภัย',
      titleEn: 'Safe Campus Dormitory',
      descTh: 'บริการหอพักแยกชาย-หญิง สำหรับนักศึกษาต่างอำเภอหรือต่างจังหวัด มีระบบดูแลความปลอดภัยและกล้องวงจรปิดตลอด 24 ชั่วโมง',
      descEn: 'Separate male and female dormitories with 24/7 CCTV surveillance and security supervision.',
      highlightTh: 'ปลอดภัย อบอุ่น มีผู้ดูแลใกล้ชิด'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-300">
      <Header />

      <main className="flex-grow pt-0 pb-16 relative z-10">
        {/* HERO BANNER */}
        <div className="relative overflow-hidden bg-gradient-to-b from-[#F29F24]/10 via-transparent to-transparent dark:from-[#F29F24]/10 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 md:pt-10 pb-12 md:pb-16 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F29F24]/10 dark:bg-[#F29F24]/10 text-[#8b0000] dark:text-[#FFD166] text-xs sm:text-sm font-bold mb-4 border border-[#8b0000]/30">
              <Users size={16} />
              <span>{lang === 'th' ? 'บรรยากาศ ความอบอุ่น และมิตรภาพในรั้ววิทยาลัย' : 'Vibrant Campus Experience & Fellowship'}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight font-display mb-4">
              {lang === 'th' ? 'ชีวิตในวิทยาลัย P-BAC' : 'Life at P-BAC College'}
            </h1>
            <p className="max-w-3xl mx-auto text-sm sm:text-base md:text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
              {lang === 'th'
                ? 'มากกว่าการเรียนรู้ในตำรา คือประสบการณ์ชีวิต กิจกรรมสร้างสรรค์ กีฬา มิตรภาพ และการเตรียมความพร้อมสู่อนาคตที่มั่นคงในแบบครอบครัว P-BAC'
                : 'Beyond textbooks, discover lifelong friendships, leadership activities, modern facilities, and an encouraging community at P-BAC.'}
            </p>

            {/* Quick links to sections */}
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mt-8">
              <button
                type="button"
                onClick={() => setActiveTab('activities')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  activeTab === 'activities'
                    ? 'bg-[#8b0000] text-white shadow-md'
                    : 'bg-white/80 dark:bg-slate-900/75 backdrop-blur-md text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                }`}
              >
                {lang === 'th' ? 'กิจกรรมและประเพณี' : 'Events & Activities'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('facilities')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  activeTab === 'facilities'
                    ? 'bg-[#8b0000] text-white shadow-md'
                    : 'bg-white/80 dark:bg-slate-900/75 backdrop-blur-md text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                }`}
              >
                {lang === 'th' ? 'สิ่งอำนวยความสะดวก' : 'Campus Facilities'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('welfare')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  activeTab === 'welfare'
                    ? 'bg-[#8b0000] text-white shadow-md'
                    : 'bg-white/80 dark:bg-slate-900/75 backdrop-blur-md text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                }`}
              >
                {lang === 'th' ? 'สวัสดิการและคุณภาพชีวิต' : 'Student Welfare'}
              </button>
              <Link to="/downloads">
                <button
                  type="button"
                  className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#8b0000] text-white hover:text-slate-950 hover:bg-[#EAB308] transition-all shadow-sm flex items-center gap-1.5"
                >
                  <FileText size={15} />
                  <span>{lang === 'th' ? 'คู่มือนักศึกษา / ดาวน์โหลด' : 'Student Handbook'}</span>
                </button>
              </Link>
            </div>
          </div>
        </div>

        {/* MAIN CONTENT AREA */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
          {/* TAB 1: ACTIVITIES */}
          {activeTab === 'activities' && (
            <div className="space-y-6 text-left">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                    {lang === 'th' ? 'กิจกรรมเสริมสร้างทักษะและประเพณีวิทยาลัย' : 'Campus Activities & Traditions'}
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    {lang === 'th' ? 'กิจกรรมที่หล่อหลอมความสามัคคี ระเบียบวินัย และจิตวิญญาณนักวิชาชีพ' : 'Programs shaping teamwork, leadership, and professional vocational spirit.'}
                  </p>
                </div>
                {isTeacherOrAdmin && (
                  <Link to="/dashboard/activities">
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-[#8b0000]/40 text-[#8b0000] dark:text-[#FFD166] hover:bg-[#F29F24]/10 dark:hover:bg-[#F29F24]/10 rounded-xl font-bold flex items-center gap-2 shadow-sm"
                    >
                      <Sparkles size={16} />
                      <span>{lang === 'th' ? 'แก้ไขข้อมูลกิจกรรม (ระบบอาจารย์)' : 'Manage Activities (Teacher Portal)'}</span>
                    </Button>
                  </Link>
                )}
              </div>

              {activities.filter(a => a.isPublished !== false).length === 0 ? (
                <div className="text-center py-16 bg-white/60 dark:bg-slate-900/40 rounded-2xl  border border-dashed border-slate-300 dark:border-slate-800">
                  <p className="text-slate-500 dark:text-slate-400 font-medium">
                    {lang === 'th' ? 'ยังไม่มีข้อมูลกิจกรรมที่เผยแพร่' : 'No published activities available.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {activities.filter(a => a.isPublished !== false).map((act) => {
                    const IconComp = getTagIcon(act.tag);
                    return (
                      <div
                        key={act.id}
                        onClick={() => setSelectedActivity(act)}
                        className="group cursor-pointer bg-white/75 dark:bg-slate-900/70 backdrop-blur-[8px]  border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
                      >
                        <div>
                          {/* Image preview banner */}
                          {act.imageUrl && (
                            <div className="relative aspect-video w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                              <img
                                src={withBase(act.imageUrl)}
                                alt={lang === 'th' ? act.titleTh : act.titleEn}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                loading="lazy"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-60" />
                              <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-white text-xs">
                                {act.date && (
                                  <span className="flex items-center gap-1 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-md text-[11px] font-medium">
                                    <Calendar size={12} />
                                    <span>{act.date}</span>
                                  </span>
                                )}
                                {act.location && (
                                  <span className="flex items-center gap-1 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-md text-[11px] font-medium truncate max-w-[140px]">
                                    <MapPin size={12} />
                                    <span className="truncate">{act.location}</span>
                                  </span>
                                )}
                              </div>
                            </div>
                          )}

                          <div className="p-5 space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="w-10 h-10 rounded-xl bg-[#F29F24]/10 dark:bg-[#F29F24]/10 text-[#EAB308] dark:text-[#FFD166] flex items-center justify-center">
                                <IconComp size={20} />
                              </div>
                              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                {act.tag}
                              </span>
                            </div>
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug group-hover:text-[#8b0000] dark:group-hover:text-[#FFD166] transition-colors">
                              {lang === 'th' ? act.titleTh : act.titleEn}
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                              {lang === 'th' ? act.descTh : act.descEn}
                            </p>
                          </div>
                        </div>

                        <div className="p-5 pt-0">
                          <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-bold text-[#8b0000] dark:text-[#FFD166]">
                            <span className="flex items-center gap-1">
                              {lang === 'th' ? 'ดูรายละเอียดและภาพกิจกรรม' : 'View Details'}
                              <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                            </span>
                            {isTeacherOrAdmin && (
                              <Link
                                to={`/dashboard/activities`}
                                onClick={(e) => e.stopPropagation()}
                                className="text-slate-400 hover:text-[#EAB308] dark:hover:text-[#FFD166] text-[11px] flex items-center gap-1"
                              >
                                <Edit3 size={12} />
                                <span>{lang === 'th' ? 'แก้ไข' : 'Edit'}</span>
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: FACILITIES */}
          {activeTab === 'facilities' && (
            <div className="space-y-6 text-left">
              <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {lang === 'th' ? 'สิ่งอำนวยความสะดวกและสภาพแวดล้อมเพื่อการเรียนรู้' : 'Campus Learning Facilities'}
                </h2>
                <p className="text-sm text-slate-550 dark:text-slate-400 mt-1">
                  {lang === 'th' ? 'ห้องปฏิบัติการมาตรฐาน โรงประลอง และสิ่งอำนวยความสะดวกครบครัน' : 'Industry-standard workshops, labs, and modern learning spaces.'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {FACILITIES.map((fac, idx) => {
                  const IconComp = fac.icon;
                  return (
                    <div
                      key={idx}
                      className="bg-white/75 dark:bg-slate-900/70 backdrop-blur-[8px]  border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm hover:shadow-lg transition-all"
                    >
                      <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-[#8b0000] flex items-center justify-center mb-4">
                        <IconComp size={22} />
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                        {lang === 'th' ? fac.nameTh : fac.nameEn}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        {lang === 'th' ? fac.descTh : fac.descEn}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: WELFARE */}
          {activeTab === 'welfare' && (
            <div className="space-y-6 text-left">
              <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {lang === 'th' ? 'สวัสดิการและการดูแลนักศึกษาอย่างครอบคลุม' : 'Student Welfare & Services'}
                </h2>
                <p className="text-sm text-slate-550 dark:text-slate-400 mt-1">
                  {lang === 'th' ? 'เพราะเราใส่ใจ ดูแลเหมือนคนในครอบครัว เพื่อให้ทุกวันในวิทยาลัยเต็มไปด้วยความสุข' : 'Comprehensive care ensuring every student thrives securely and comfortably.'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {WELFARES.map((wel, idx) => (
                  <div
                    key={idx}
                    className="bg-white/75 dark:bg-slate-900/70 backdrop-blur-[8px]  border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold px-3 py-1 rounded-full bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800">
                        {wel.highlightTh}
                      </span>
                      <ShieldCheck size={18} className="text-green-600" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                      {lang === 'th' ? wel.titleTh : wel.titleEn}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {lang === 'th' ? wel.descTh : wel.descEn}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STUDENT HANDBOOK PROMINENT CALLOUT SECTION */}
          <div className="mt-14 bg-gradient-to-r from-slate-900 to-slate-950  text-slate-900 dark:text-white rounded-3xl p-6 sm:p-10 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6 text-left">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 bg-white/10 px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-sm">
                <FileText size={14} />
                <span>{lang === 'th' ? 'คู่มือนักศึกษาใหม่ ประจำปีการศึกษา 2569' : 'Student Handbook 2026'}</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black">
                {lang === 'th' ? 'เรียนรู้กฎระเบียบ การแต่งกาย และชีวิตในรั้ว P-BAC' : 'Discover P-BAC Student Handbook & Rules'}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {lang === 'th'
                  ? 'ดาวน์โหลดคู่มือนักศึกษาฉบับเต็ม แบบฟอร์มคำร้อง แบบฟอร์มใบสมัคร และเอกสารระเบียบการต่างๆ ได้ที่ศูนย์ดาวน์โหลดเอกสาร'
                  : 'Access official student handbook, admission applications, and college policy documents directly at our download center.'}
              </p>
            </div>

            <Link to="/downloads" className="shrink-0 w-full sm:w-auto">
              <Button className="w-full sm:w-auto bg-[#8b0000] hover:bg-[#EAB308] text-white hover:text-slate-950 font-bold px-6 py-3 rounded-xl shadow-lg flex items-center justify-center gap-2 text-base">
                <Download size={18} />
                <span>{lang === 'th' ? 'ไปที่ศูนย์ดาวน์โหลดเอกสาร' : 'Go to Downloads'}</span>
              </Button>
            </Link>
          </div>
        </div>
      </main>

      {/* ACTIVITY DETAIL DIALOG */}
      <Dialog open={!!selectedActivity} onOpenChange={(open) => { if (!open) setSelectedActivity(null); }}>
        <DialogContent className="max-w-2xl p-0 overflow-hidden bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-2xl">
          {selectedActivity && (
            <div className="flex flex-col">
              {/* Header Image */}
              {selectedActivity.imageUrl && (
                <div className="relative aspect-video w-full overflow-hidden bg-slate-950">
                  <img
                    src={withBase(selectedActivity.imageUrl)}
                    alt={lang === 'th' ? selectedActivity.titleTh : selectedActivity.titleEn}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white">
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#8b0000] text-white">
                      {selectedActivity.tag}
                    </span>
                    {selectedActivity.date && (
                      <span className="text-xs bg-black/60 backdrop-blur-md px-3 py-1 rounded-full flex items-center gap-1.5">
                        <Calendar size={13} />
                        <span>{selectedActivity.date}</span>
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Content Body */}
              <div className="p-6 space-y-4">
                <DialogHeader className="text-left space-y-1">
                  <DialogTitle className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-snug">
                    {lang === 'th' ? selectedActivity.titleTh : selectedActivity.titleEn}
                  </DialogTitle>
                  <DialogDescription className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    {lang === 'th' ? selectedActivity.titleEn : selectedActivity.titleTh}
                  </DialogDescription>
                </DialogHeader>

                {/* Metadata Pills */}
                <div className="flex flex-wrap gap-2 text-xs">
                  {selectedActivity.location && (
                    <span className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                      <MapPin size={13} className="text-[#F29F24]" />
                      <span>{selectedActivity.location}</span>
                    </span>
                  )}
                  {selectedActivity.time && (
                    <span className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                      <Calendar size={13} className="text-blue-500" />
                      <span>{selectedActivity.time}</span>
                    </span>
                  )}
                </div>

                {/* Full Description */}
                <div className="space-y-3 pt-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line border-t border-slate-100 dark:border-slate-800">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {lang === 'th' ? 'รายละเอียดกิจกรรม:' : 'Activity Overview:'}
                  </p>
                  <p>
                    {lang === 'th' ? selectedActivity.descTh : selectedActivity.descEn}
                  </p>
                  {lang === 'th' && selectedActivity.descEn && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 italic pt-2 border-t border-dashed border-slate-200 dark:border-slate-800">
                      {selectedActivity.descEn}
                    </p>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                  {isTeacherOrAdmin ? (
                    <Link to="/dashboard/activities">
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-[#8b0000]/40 text-[#8b0000] dark:text-[#FFD166] hover:bg-[#F29F24]/10 dark:hover:bg-[#F29F24]/10 rounded-xl font-bold flex items-center gap-2"
                      >
                        <Edit3 size={15} />
                        <span>แก้ไขในระบบอาจารย์</span>
                      </Button>
                    </Link>
                  ) : (
                    <div />
                  )}
                  <Button
                    onClick={() => setSelectedActivity(null)}
                    className="bg-[#8b0000] hover:bg-[#F29F24] text-white hover:text-slate-950 font-bold rounded-xl px-5"
                  >
                    {lang === 'th' ? 'ปิดหน้าต่าง' : 'Close'}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Footer />
      <BackToTop />
      <MessengerButton />
    </div>
  );
};

export default CampusLifePage;

