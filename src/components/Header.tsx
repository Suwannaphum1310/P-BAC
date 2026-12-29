import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import {
  Menu,
  X,
  Sun,
  Moon,
  ChevronDown,
  Globe,
  Search,
  Home,
  GraduationCap,
  Calendar,
  CalendarDays,
  Clock,
  FileDown,
  FileText,
  ClipboardCheck,
  Building2,
  Users,
  Newspaper,
  UserCheck,
  ShieldCheck,
  Phone,
  Mail,
  Sparkles,
  ArrowRight,
  LayoutGrid,
  Award,
  Headphones
} from 'lucide-react';
import logo from '../assets/logo.png';
import { withBase } from '@/utils/basePath';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useLanguage } from '@/hooks/useLanguage';
import { useTheme } from '@/contexts/ThemeContext';
import InstallAppButton from '@/components/InstallAppButton';

// ข้อมูลสำหรับระบบค้นหา
const searchData = {
  th: [
    { type: 'หน้าหลัก', title: 'หน้าแรก', url: '/' },
    { type: 'หลักสูตร', title: 'ช่างยนต์ (ปวช./ปวส.)', url: '/courses#automotive' },
    { type: 'หลักสูตร', title: 'อิเล็กทรอนิกส์ (ปวช./ปวส.)', url: '/courses#electronics' },
    { type: 'หลักสูตร', title: 'ธุรกิจดิจิทัล (ปวช./ปวส.)', url: '/courses#digital-business' },
    { type: 'หลักสูตร', title: 'งานบริการสถานพยาบาล (ปวช./ปวส.)', url: '/courses#hospital-service' },
    { type: 'ข้อมูลวิทยาลัย', title: 'เกี่ยวกับวิทยาลัย', url: '/about' },
    { type: 'ข้อมูลวิทยาลัย', title: 'คณะกรรมการและคณาจารย์', url: '/teachers' },
    { type: 'วิชาการ', title: 'ปฏิทินการศึกษา 2569', url: '/calendar' },
    { type: 'กิจกรรม', title: 'ปฏิทินกิจกรรม', url: '/activities-calendar' },
    { type: 'ดาวน์โหลด', title: 'ดาวน์โหลดเอกสาร', url: '/downloads' },
    { type: 'ข่าวสาร', title: 'ข่าวสาร', url: '/news' },
    { type: 'ระบบสารสนเทศ', title: 'ตรวจผลการเรียน', url: '/grades' },
    { type: 'ระบบสารสนเทศ', title: 'สมัครเรียนออนไลน์', url: '/register' },
    { type: 'ระบบสารสนเทศ', title: 'ตรวจสถานะใบสมัคร', url: '/check-status' },
    { type: 'ระบบสารสนเทศ', title: 'พอร์ทัลนักศึกษา', url: '/student-login' },
    { type: 'ระบบสารสนเทศ', title: 'พอร์ทัลอาจารย์', url: '/login' },
  ],
  en: [
    { type: 'Home', title: 'Home', url: '/' },
    { type: 'Courses', title: 'Automotive (Cert. / Diploma)', url: '/courses#automotive' },
    { type: 'Courses', title: 'Electronics (Cert. / Diploma)', url: '/courses#electronics' },
    { type: 'Courses', title: 'Digital Business (Cert. / Diploma)', url: '/courses#digital-business' },
    { type: 'Courses', title: 'Hospital Services (Cert. / Diploma)', url: '/courses#hospital-service' },
    { type: 'About', title: 'About College', url: '/about' },
    { type: 'About', title: 'Committees & Faculty', url: '/teachers' },
    { type: 'Academics', title: 'Academic Calendar 2026', url: '/calendar' },
    { type: 'Activities', title: 'Activities Calendar', url: '/activities-calendar' },
    { type: 'Downloads', title: 'Downloads', url: '/downloads' },
    { type: 'News', title: 'News', url: '/news' },
    { type: 'Portal', title: 'Check Grades', url: '/grades' },
    { type: 'Portal', title: 'Apply Online', url: '/register' },
    { type: 'Portal', title: 'Check Application Status', url: '/check-status' },
    { type: 'Portal', title: 'Student Portal', url: '/student-login' },
    { type: 'Portal', title: 'P-BAC Staff Portal', url: '/login' },
  ]
};

// แสดงวัน เดือน ปี และเวลาแบบเรียลไทม์บน Top Bar
const LiveDateTime = ({ lang }: { lang: 'th' | 'en' }) => {
  const [currentDateTime, setCurrentDateTime] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatDate = (date: Date, l: 'th' | 'en') => {
    if (l === 'th') {
      const days = ['วันอาทิตย์', 'วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัสบดี', 'วันศุกร์', 'วันเสาร์'];
      const months = [
        'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
        'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
      ];
      return `${days[date.getDay()]}ที่ ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear() + 543}`;
    }
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  };

  const formatTime = (date: Date, l: 'th' | 'en') => {
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    const s = String(date.getSeconds()).padStart(2, '0');
    return l === 'th' ? `${h}:${m}:${s} น.` : `${h}:${m}:${s}`;
  };

  return (
    <div className="flex items-center gap-1.5 text-slate-300 font-medium">
      <Calendar size={13} className="text-gold-300 shrink-0" />
      <span className="text-xs text-slate-200">{formatDate(currentDateTime, lang)}</span>
      <span className="text-slate-600 mx-0.5">•</span>
      <Clock size={12} className="text-emerald-400 shrink-0" />
      <span className="font-mono text-xs font-semibold text-slate-100">{formatTime(currentDateTime, lang)}</span>
    </div>
  );
};

const Header = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isPortalOpen, setIsPortalOpen] = useState(false);
  const [isNewsDropdownOpen, setIsNewsDropdownOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { lang, toggleLanguage } = useLanguage();
  const location = useLocation();

  // Lock body scroll when mobile menu drawer is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  // Auto close mobile menu & dropdowns on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsNewsDropdownOpen(false);
    setIsPortalOpen(false);
  }, [location.pathname]);

  // Close the mobile drawer with the Escape key
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMobileMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isMobileMenuOpen]);

  // Dark mode support from unified ThemeContext
  const { setTheme, actualTheme } = useTheme();

  const navLinks = lang === 'th' ? [
    { href: '/', label: 'หน้าแรก' },
    { href: '/about', label: 'เกี่ยวกับวิทยาลัย' },
    { href: '/teachers', label: 'คณะกรรมการ' },
    { href: '/courses', label: 'หลักสูตรที่เปิดสอน' },
    { 
      href: '/news', 
      label: 'ข่าวสาร',
      subItems: [
        { href: '/news', label: 'ข่าวสารและกิจกรรมทั้งหมด', desc: 'ติดตามข่าวประชาสัมพันธ์และประกาศทางการ', icon: Newspaper },
        { href: '/activities-calendar', label: 'ปฏิทินกิจกรรม', desc: 'กำหนดการกิจกรรมและอีเวนต์วิทยาลัย (ซิงค์กับระบบอาจารย์)', icon: CalendarDays, badge: 'ใหม่' },
        { href: '/calendar', label: 'ปฏิทินการศึกษา 2569', desc: 'กำหนดการเปิด-ปิดภาคเรียน และการสอบ', icon: Calendar },
      ]
    },
    { href: '/grades', label: 'ตรวจผลการเรียน' },
  ] : [
    { href: '/', label: 'Home' },
    { href: '/about', label: 'About College' },
    { href: '/teachers', label: 'Committees' },
    { href: '/courses', label: 'Programs' },
    { 
      href: '/news', 
      label: 'News',
      subItems: [
        { href: '/news', label: 'All News & Announcements', desc: 'Official updates and press releases', icon: Newspaper },
        { href: '/activities-calendar', label: 'Activities Calendar', desc: 'College events and schedule (Synced with admin)', icon: CalendarDays, badge: 'NEW' },
        { href: '/calendar', label: 'Academic Calendar', desc: 'Semester schedule and exam dates', icon: Calendar },
      ]
    },
    { href: '/grades', label: 'Check Grades' },
  ];

  // Mobile Drawer Categorized Navigation
  const mobileNavGroups = lang === 'th' ? [
    {
      title: 'ข้อมูลทั่วไปและวิทยาลัย',
      items: [
        { href: '/', label: 'หน้าแรก', icon: Home, desc: 'ข้อมูลและข่าวสารของวิทยาลัย' },
        { href: '/about', label: 'เกี่ยวกับวิทยาลัย', icon: Building2, desc: 'ประวัติ วิสัยทัศน์ พันธกิจ โครงสร้าง' },
        { href: '/teachers', label: 'คณะกรรมการและคณาจารย์', icon: Users, desc: 'ทำเนียบผู้บริหารและอาจารย์' },
      ]
    },
    {
      title: 'วิชาการและการรับสมัคร',
      items: [
        { href: '/courses', label: 'หลักสูตรที่เปิดสอน', icon: GraduationCap, desc: 'ช่างยนต์ อิเล็กทรอนิกส์ ธุรกิจดิจิทัล การบัญชี งานบริการสถานพยาบาล' },
        { href: '/calendar', label: 'ปฏิทินการศึกษา 2569', icon: CalendarDays, desc: 'กำหนดการเปิด-ปิดภาคเรียน และกิจกรรม' },
        { href: '/downloads', label: 'ดาวน์โหลดเอกสาร', icon: FileDown, desc: 'คู่มือนักศึกษาและแบบฟอร์ม' },
      ]
    },
    {
      title: 'ข่าวสารและกิจกรรมวิทยาลัย',
      items: [
        { href: '/news', label: 'ข่าวสาร', icon: Newspaper, desc: 'ข่าวสารและกิจกรรมของวิทยาลัย' },
        { href: '/activities-calendar', label: 'ปฏิทินกิจกรรม', icon: CalendarDays, desc: 'กำหนดการกิจกรรมและอีเวนต์ (ซิงค์ระบบอาจารย์)' },
      ]
    },
    {
      title: 'ระบบบริการสารสนเทศ',
      items: [
        { href: '/grades', label: 'ตรวจผลการเรียน', icon: ClipboardCheck, desc: 'ดูผลการเรียนของนักศึกษา' },
        { href: '/student-login', label: 'เข้าสู่ระบบนักศึกษา', icon: UserCheck, desc: 'พอร์ทัลสำหรับนักศึกษา' },
        { href: '/login', label: 'เข้าสู่ระบบอาจารย์ / บุคลากร', icon: ShieldCheck, desc: 'ระบบจัดการการสอนและเช็คชื่อ' },
      ]
    }
  ] : [
    {
      title: 'College & Overview',
      items: [
        { href: '/', label: 'Home', icon: Home, desc: 'College news and information' },
        { href: '/about', label: 'About College', icon: Building2, desc: 'History, vision and mission' },
        { href: '/teachers', label: 'Committees & Faculty', icon: Users, desc: 'College board and faculty' },
      ]
    },
    {
      title: 'Academics & Admissions',
      items: [
        { href: '/courses', label: 'Programs', icon: GraduationCap, desc: 'Certificate and diploma programs' },
        { href: '/calendar', label: 'Academic Calendar', icon: CalendarDays, desc: 'Semester schedule and events' },
        { href: '/downloads', label: 'Downloads', icon: FileDown, desc: 'Student handbook and forms' },
      ]
    },
    {
      title: 'News & Activities',
      items: [
        { href: '/news', label: 'News', icon: Newspaper, desc: 'College news and activities' },
        { href: '/activities-calendar', label: 'Activities Calendar', icon: CalendarDays, desc: 'Official student activities and events' },
      ]
    },
    {
      title: 'Information Systems',
      items: [
        { href: '/grades', label: 'Check Grades', icon: ClipboardCheck, desc: 'View student grades' },
        { href: '/student-login', label: 'Student Portal', icon: UserCheck, desc: 'Portal for current students' },
        { href: '/login', label: 'P-BAC Staff Portal', icon: ShieldCheck, desc: 'Faculty management system' },
      ]
    }
  ];

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path.split('#')[0]);
  };

  // Close portal & dropdowns on click outside
  useEffect(() => {
    if (!isPortalOpen && !isNewsDropdownOpen) return;
    const close = () => {
      setIsPortalOpen(false);
      setIsNewsDropdownOpen(false);
    };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [isPortalOpen, isNewsDropdownOpen]);

  // ค้นหาข้อมูล
  const searchResults = searchData[lang] || searchData.th;
  const filteredResults = searchQuery.trim() === '' 
    ? searchResults.slice(0, 6) 
    : searchResults.filter(item => 
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
        item.type.toLowerCase().includes(searchQuery.toLowerCase())
      );

  const isHomePage = location.pathname === '/';

  return (
    <>
      <header className="sticky top-0 z-50 w-full font-sans">
        {/* 1. TOP BAR (แถบสีเทาเข้มบนสุด แสดงเฉพาะจอ Desktop เพื่อไม่ให้ดัน Navbar บนมือถือ) */}
        <div className="hidden lg:block bg-slate-900/95 border-x-0 border-t-0 text-white text-xs sm:text-sm w-full">
          <div className="w-full max-w-[1512px] mx-auto px-3 sm:px-4 md:px-6 h-9 sm:h-11 flex items-center justify-between gap-2">
            {/* Left: Live Real-Time Date & Clock / Quick Links */}
            <div className="flex items-center gap-2 sm:gap-4 font-semibold text-slate-350 min-w-0">
              <span className="text-xs font-bold text-gold-300/90 sm:hidden tracking-wider shrink-0">
                P-BAC PORTAL
              </span>
              <div className="hidden sm:flex items-center gap-3 md:gap-4 font-semibold text-slate-350 text-xs md:text-sm overflow-hidden truncate">
                <LiveDateTime lang={lang as 'th' | 'en'} />
                <span className="text-slate-650 shrink-0">|</span>
                <Link to="/check-status" className="hover:text-gold-300 transition-colors shrink-0 flex items-center gap-1.5 font-bold text-gold-300">
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  {lang === 'th' ? 'เช็คผลการสมัคร' : 'Check Status'}
                </Link>
              </div>
            </div>

            {/* Right: Search & Language Switcher & Theme & Install App */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <InstallAppButton variant="topbar" label={lang === 'th' ? 'ติดตั้งแอป' : 'Install App'} />
              {/* Search Bar clickable (Desktop) */}
              <div 
                className="relative hidden md:block cursor-pointer"
                onClick={() => setIsSearchOpen(true)}
              >
                <input
                  type="text"
                  placeholder={lang === 'th' ? "ค้นหาข้อมูลในเว็บ..." : "Search..."}
                  readOnly
                  className="bg-white/10 text-white placeholder-slate-300 text-xs px-3 py-1.5 pr-8 rounded-full focus:outline-none w-44 lg:w-52 transition-all"
                />
                <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300" />
              </div>

              {/* Language Switcher Button */}
              <button 
                onClick={toggleLanguage}
                className="flex items-center gap-1.5 font-bold cursor-pointer transition-all bg-gold-400 hover:bg-gold-300 backdrop-blur-sm text-[#2A1A00] ring-1 ring-gold-500/30 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md text-xs sm:text-sm"
                title="สลับภาษา / Toggle Language"
              >
                <Globe size={14} />
                <span className="flex items-center gap-1">
                  <span className={lang === 'th' ? 'font-black' : 'opacity-90'}>TH</span>
                  <span className="opacity-35">/</span>
                  <span className={lang === 'en' ? 'font-black' : 'opacity-90'}>EN</span>
                </span>
              </button>
              
              {/* Dark Mode toggle inside top bar */}
              <button
                onClick={() => setTheme(actualTheme === 'dark' ? 'light' : 'dark')}
                className="p-1 sm:p-1.5 rounded-md text-slate-400 hover:text-gold-300 hover:bg-white/10 transition-colors"
                aria-label="Toggle dark mode"
              >
                {actualTheme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
              </button>
            </div>
          </div>
        </div>

        {/* 2. FLOATING MAIN NAVIGATION BAR (การ์ดลอยตัว อยู่นิ่งถาวร ไม่กระตุก ไม่เปลี่ยนขนาด) */}
        <div className="w-full py-1.5 sm:py-2.5 transition-all">
          <div className="w-full max-w-[1512px] mx-auto px-3 sm:px-4 md:px-6">
            <div className="relative rounded-2xl md:rounded-3xl shadow-lg">
              {/* Frosted glass layer — kept as a sibling (not an ancestor) of the dropdowns,
                  otherwise nested backdrop-filter cancels their blur. */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-2xl md:rounded-3xl bg-white dark:bg-[#0b132b] border border-slate-200/70 dark:border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.22)] lg:bg-white/95 lg:dark:bg-[#0b132b]/95 lg:backdrop-blur-md"
              />
              <div className="relative px-3 sm:px-4 lg:px-3.5 xl:px-6 2xl:px-8 py-2 sm:py-2.5 lg:py-3 flex items-center justify-between gap-1.5 xl:gap-3">
              {/* Logo area */}
              <Link to="/" className="flex items-center gap-2 sm:gap-2.5 xl:gap-3 group flex-shrink-0 min-w-0 lg:mr-1.5 xl:mr-4 2xl:mr-8">
                <img
                  src={logo}
                  alt="P-BAC Logo"
                  className="h-9 sm:h-11 lg:h-12 xl:h-14 w-auto shrink-0 transition-transform duration-300 group-hover:scale-105"
                  onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = withBase('/logo.png'); }}
                />
                <div className="flex flex-col leading-tight text-left min-w-0">
                  <span className="font-extrabold text-base sm:text-xl lg:text-xl xl:text-2xl text-[#854c08] dark:text-gold-400 tracking-tight font-display">
                    P-BAC
                  </span>
                  <span className="text-[10px] sm:text-[11px] lg:text-[11px] xl:text-xs font-bold text-slate-550 dark:text-slate-400 tracking-wide mt-0.5 truncate max-w-[170px] xs:max-w-[220px] sm:max-w-none">
                    {lang === 'th' ? 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต' : 'Phuwiang Bundit Tech College'}
                  </span>
                </div>
              </Link>

              {/* Desktop Navigation Links */}
              <nav className="hidden lg:flex items-center lg:gap-1 xl:gap-2.5 2xl:gap-6">
                {navLinks.map((link: any) => {
                  const isHashLink = link.href.includes('#');
                  const hasSub = 'subItems' in link && Array.isArray((link as any).subItems);
                  const subItems: any[] = hasSub ? (link as any).subItems : [];
                  const active = isActive(link.href) || subItems.some(sub => location.pathname === sub.href);
                  const cls = `text-[13px] xl:text-[14px] 2xl:text-base font-extrabold transition-all relative py-1.5 px-1 xl:px-1.5 whitespace-nowrap flex-shrink-0 ${
                    active
                      ? 'text-[#854c08] dark:text-gold-400'
                      : 'text-slate-750 dark:text-slate-200 hover:text-[#854c08] dark:hover:text-gold-400'
                  }`;

                  const labelContent = link.label;

                  if (hasSub) {
                    return (
                      <div 
                        key={link.href}
                        className="relative"
                      >
                        <button
                          type="button"
                          aria-expanded={isNewsDropdownOpen}
                          aria-haspopup="true"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsNewsDropdownOpen((open) => !open);
                          }}
                          className={`${cls} flex items-center gap-1 cursor-pointer`}
                        >
                          <span>{labelContent}</span>
                          <ChevronDown size={14} className={`transition-transform duration-200 ${isNewsDropdownOpen ? 'rotate-180' : ''}`} />
                          {active && <span className="absolute bottom-0 left-0 w-full h-[2.5px] bg-[#8b0000] dark:bg-gold-400 rounded-full" />}
                        </button>

                        {isNewsDropdownOpen && (
                          <div
                            className="absolute left-1/2 -translate-x-1/2 top-full pt-2 z-50"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="w-72 rounded-2xl p-2 flex flex-col gap-1 text-left glass-surface glass-readable animate-in fade-in slide-in-from-top-4 duration-200">
                              {subItems.map((sub: any) => {
                                const isSubActive = location.pathname === sub.href;
                                const SubIcon = sub.icon || Newspaper;
                                return (
                                  <Link
                                    key={sub.href}
                                    to={sub.href}
                                    onClick={() => setIsNewsDropdownOpen(false)}
                                    className={`p-2.5 rounded-xl transition-all flex items-start gap-3 group/sub ${
                                      isSubActive
                                        ? 'bg-[#8b0000]/10 dark:bg-[#8b0000]/15 text-[#8b0000] dark:text-gold-400 font-extrabold'
                                        : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200'
                                    }`}
                                  >
                                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                                      isSubActive
                                        ? 'bg-[#8b0000] text-white'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover/sub:bg-gold-100 group-hover/sub:text-[#8b0000]'
                                    }`}>
                                      <SubIcon size={16} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-1.5">
                                        <p className="text-xs sm:text-sm font-extrabold leading-tight">{sub.label}</p>
                                        {sub.badge && (
                                          <span className="text-[9px] font-black bg-gold-500 text-[#2A1A00] px-1.5 py-0.2 rounded-full uppercase">
                                            {sub.badge}
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug mt-0.5 truncate">
                                        {sub.desc}
                                      </p>
                                    </div>
                                  </Link>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  }

                  if (isHashLink) {
                    return (
                      <a key={link.href} href={withBase(link.href)} className={cls}>
                        {labelContent}
                        {active && <span className="absolute bottom-0 left-0 w-full h-[2.5px] bg-[#8b0000] dark:bg-gold-400 rounded-full" />}
                      </a>
                    );
                  }
                  return (
                    <Link key={link.href} to={link.href} className={cls}>
                      {labelContent}
                      {active && <span className="absolute bottom-0 left-0 w-full h-[2.5px] bg-[#8b0000] dark:bg-gold-400 rounded-full" />}
                    </Link>
                  );
                })}
              </nav>

              {/* Right: Apply Button & Portals */}
              <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                {/* Login dropdown */}
                <div className="relative hidden sm:block">
                  <button
                    onClick={(e) => { e.stopPropagation(); setIsPortalOpen(!isPortalOpen); }}
                    className="flex items-center gap-1 text-xs xl:text-sm font-extrabold text-slate-750 dark:text-slate-200 hover:text-[#854c08] dark:hover:text-gold-400 px-2.5 xl:px-3.5 py-2 xl:py-2.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                  >
                    {lang === 'th' ? 'เข้าสู่ระบบ' : 'Login Portal'}
                    <ChevronDown size={14} className={`transition-transform duration-300 ${isPortalOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isPortalOpen && (
                    <div className="absolute right-0 top-full mt-2 w-52 rounded-xl p-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-200 text-left flex flex-col gap-1 glass-surface glass-readable">
                      <Link to="/student-login" className="block px-4 py-2.5 text-sm font-bold leading-normal rounded-lg text-slate-700 dark:text-slate-200 hover:bg-white/15 transition-colors" onClick={() => setIsPortalOpen(false)}>
                        {lang === 'th' ? 'เข้าสู่ระบบนักศึกษา' : 'Student Login'}
                      </Link>
                      <Link to="/login" className="block px-4 py-2.5 text-sm font-bold leading-normal rounded-lg text-slate-700 dark:text-slate-200 hover:bg-white/15 transition-colors" onClick={() => setIsPortalOpen(false)}>
                        {lang === 'th' ? 'สำหรับอาจารย์' : 'For Teachers/Staff'}
                      </Link>
                    </div>
                  )}
                </div>

                {/* Online Registration Button — hidden on mobile (< md) since Bottom Bar already has it */}
                <Link
                  to="/register"
                  className="hidden md:inline-flex bg-[#8b0000] hover:bg-[#6b0000] text-white font-extrabold text-xs sm:text-sm lg:text-xs xl:text-sm 2xl:text-base px-3 sm:px-4 lg:px-3.5 xl:px-4 2xl:px-6 py-2 sm:py-2.5 lg:py-2 xl:py-2.5 2xl:py-3 rounded-full shadow-md shadow-[#8b0000]/20 hover:shadow-[#8b0000]/30 transition-all duration-300 hover:scale-102 active:scale-98 whitespace-nowrap shrink-0 items-center justify-center"
                >
                  <span className="hidden 2xl:inline">{lang === 'th' ? 'สมัครเรียนออนไลน์' : 'Apply Online'}</span>
                  <span className="2xl:hidden">{lang === 'th' ? 'สมัครเรียน' : 'Apply'}</span>
                </Link>

                {/* Mobile and tablet menu */}
                <button
                  className="flex max-md:size-11 lg:hidden p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shrink-0 items-center justify-center border border-slate-200 dark:border-slate-700"
                  onClick={() => setIsMobileMenuOpen(true)}
                  aria-label={lang === 'th' ? 'เปิดเมนูหลัก' : 'Open mobile menu'}
                  aria-haspopup="dialog"
                  aria-expanded={isMobileMenuOpen}
                >
                  <Menu size={22} />
                </button>
              </div>
            </div>
          </div>
        </div>
        </div>
      </header>

      {/* 3. MODERN FULL-FEATURED MOBILE NAVIGATION DRAWER & 4. BOTTOM DOCK (Portaled to document.body เพื่อป้องกัน Containing Block จาก page-transition) */}
      {typeof document !== 'undefined' && createPortal(
        <>
          {/* Mobile Backdrop */}
          {isMobileMenuOpen && (
            <div 
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[100] lg:hidden animate-in fade-in duration-200"
              onClick={() => setIsMobileMenuOpen(false)}
            />
          )}

          {/* Mobile Drawer (app-style sheet, frosted glass surface) */}
          <div 
            role="dialog"
            aria-modal="true"
            aria-label={lang === 'th' ? 'เมนูหลัก' : 'Main menu'}
            className={`fixed inset-y-0 right-0 z-[101] w-[92vw] max-w-[400px] h-[100dvh] max-h-[100dvh] flex flex-col overflow-hidden glass-surface glass-readable border-y-0 border-r-0 transition-transform duration-300 ease-out lg:hidden ${
              isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
            }`}
            style={{ touchAction: 'pan-y' }}
          >
            {/* Drawer Header */}
            <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#8b0000] via-[#7a0000] to-[#4d0000] px-4 pb-5 pt-[calc(1rem+env(safe-area-inset-top))] text-white">
              <div className="pointer-events-none absolute -right-12 -top-14 h-44 w-44 rounded-full bg-gold-400/25 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-20 -left-12 h-44 w-44 rounded-full bg-white/10 blur-3xl" />

              <div className="relative flex items-center justify-between gap-2">
                <Link to="/" onClick={() => setIsMobileMenuOpen(false)} className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
                    <img src={logo} alt="P-BAC" className="h-7 w-7 object-contain" />
                  </span>
                  <span className="min-w-0 text-left leading-tight">
                    <span className="block text-[15px] font-extrabold tracking-wide text-gold-300">P-BAC</span>
                    <span className="block truncate text-[11px] font-medium text-white/80">
                      {lang === 'th' ? 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต' : 'Phuwiang Bundit Tech College'}
                    </span>
                  </span>
                </Link>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button 
                    onClick={toggleLanguage}
                    className="flex h-8 items-center gap-1 rounded-lg bg-white/15 px-2 text-[11px] font-bold text-white ring-1 ring-white/20 transition-colors hover:bg-white/25"
                    title="Toggle language"
                  >
                    <Globe size={12} />
                    <span>{lang.toUpperCase()}</span>
                  </button>

                  <button
                    onClick={() => setTheme(actualTheme === 'dark' ? 'light' : 'dark')}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white ring-1 ring-white/20 transition-colors hover:bg-white/25"
                    aria-label="Toggle dark mode"
                  >
                    {actualTheme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                  </button>

                  <button
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white ring-1 ring-white/20 transition-colors hover:bg-white/25"
                    aria-label="Close menu"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Mobile search trigger */}
              <button
                type="button"
                onClick={() => { setIsMobileMenuOpen(false); setIsSearchOpen(true); }}
                className="relative mt-4 flex w-full items-center gap-2 rounded-xl bg-white px-3 py-2.5 text-left shadow-sm ring-1 ring-black/5 transition-transform active:scale-[0.99] dark:bg-white/10 dark:ring-white/10"
              >
                <Search size={15} className="shrink-0 text-slate-600 dark:text-white/90" />
                <span className="flex-1 truncate text-xs font-medium text-slate-600 dark:text-white/90">
                  {lang === 'th' ? 'ค้นหาข้อมูล เมนู หรือหลักสูตร...' : 'Search menu or programs...'}
                </span>
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-white/10 dark:text-white">
                  {lang === 'th' ? 'ค้นหา' : 'Search'}
                </span>
              </button>
            </div>

            {/* Drawer Body (Scrollable Menu Items - overscroll contain ensures clean stop at end) */}
            <div 
              className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-4 py-4 space-y-5 text-left no-scrollbar"
              style={{ touchAction: 'pan-y' }}
            >
              {/* Primary Quick Actions */}
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/register"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="group relative overflow-hidden rounded-2xl bg-[#8b0000] p-3 text-white shadow-sm shadow-[#8b0000]/20 transition-transform active:scale-[0.98]"
                >
                  <div className="flex items-start justify-between">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
                      <FileText size={16} />
                    </span>
                    <span className="rounded-full bg-gold-400 px-1.5 py-0.5 text-[9px] font-extrabold text-[#3b1500]">
                      {lang === 'th' ? 'เปิดรับ' : 'Open'}
                    </span>
                  </div>
                  <span className="mt-2 block text-xs font-extrabold leading-tight">
                    {lang === 'th' ? 'สมัครเรียนออนไลน์' : 'Apply Online'}
                  </span>
                  <span className="mt-0.5 block text-[10px] font-medium text-white/70">
                    {lang === 'th' ? 'ปวช. และ ปวส. ปี 2569' : 'Certificate & Diploma 2026'}
                  </span>
                </Link>

                <Link
                  to="/check-status"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="group rounded-2xl bg-emerald-50 p-3 text-emerald-900 ring-1 ring-emerald-500/20 transition-transform active:scale-[0.98] dark:bg-emerald-500/10 dark:text-emerald-200 dark:ring-emerald-400/20"
                >
                  <div className="flex items-start justify-between">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                      <ClipboardCheck size={16} />
                    </span>
                    <span className="mt-1 h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                  </div>
                  <span className="mt-2 block text-xs font-extrabold leading-tight">
                    {lang === 'th' ? 'เช็คสถานะสมัคร' : 'Check Status'}
                  </span>
                  <span className="mt-0.5 block text-[10px] font-medium text-emerald-800 dark:text-emerald-200">
                    {lang === 'th' ? 'ตรวจสอบและพิมพ์ใบสมัคร' : 'Track and print form'}
                  </span>
                </Link>

                <Link
                  to="/grades"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="group rounded-2xl bg-sky-50 p-3 text-sky-900 ring-1 ring-sky-500/20 transition-transform active:scale-[0.98] dark:bg-sky-500/10 dark:text-sky-200 dark:ring-sky-400/20"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-300">
                    <Award size={16} />
                  </span>
                  <span className="mt-2 block text-xs font-extrabold leading-tight">
                    {lang === 'th' ? 'ตรวจผลการเรียน' : 'Check Grades'}
                  </span>
                  <span className="mt-0.5 block text-[10px] font-medium text-sky-800 dark:text-sky-200">
                    {lang === 'th' ? 'ผลการเรียนของนักศึกษา' : 'Student grade results'}
                  </span>
                </Link>

                <a
                  href="tel:0895526658"
                  className="group rounded-2xl bg-amber-50 p-3 text-amber-900 ring-1 ring-amber-500/20 transition-transform active:scale-[0.98] dark:bg-amber-500/10 dark:text-amber-200 dark:ring-amber-400/20"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-300">
                    <Headphones size={16} />
                  </span>
                  <span className="mt-2 block text-xs font-extrabold leading-tight">
                    {lang === 'th' ? 'ติดต่อวิทยาลัย' : 'Contact Us'}
                  </span>
                  <span className="mt-0.5 block text-[10px] font-medium text-amber-800 dark:text-amber-200">
                    089-552-6658
                  </span>
                </a>
              </div>

              {/* Categorized Menu Groups */}
              <div className="space-y-4">
                {mobileNavGroups.map((group, groupIdx) => (
                  <div key={groupIdx} className="space-y-1.5">
                    <div className="flex items-center gap-2 px-1">
                      <span className="h-3 w-1 rounded-full bg-[#8b0000] dark:bg-gold-400" />
                      <span className="text-[11px] font-extrabold text-slate-600 dark:text-slate-300 tracking-wide">
                        {group.title}
                      </span>
                    </div>
                    <div className="overflow-hidden rounded-2xl glass-surface-subtle p-1">
                      {group.items.map((item, itemIdx) => {
                        const active = isActive(item.href);
                        const IconComp = item.icon;
                        return (
                          <Link
                            key={itemIdx}
                            to={item.href}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className={`flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition-colors group ${
                              active
                                ? 'bg-[#8b0000]/10 dark:bg-gold-400/10'
                                : 'hover:bg-white dark:hover:bg-white/10'
                            }`}
                          >
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              active
                                ? 'bg-[#8b0000] text-white dark:bg-gold-400 dark:text-[#2A1A00]'
                                : 'bg-white dark:bg-white/10 text-slate-600 dark:text-slate-300 shadow-2xs'
                            }`}>
                              <IconComp size={16} />
                            </div>
                            <div className="flex-1 min-w-0 text-left">
                              <p className={`text-[13px] leading-snug truncate ${active ? 'font-extrabold text-[#8b0000] dark:text-gold-300' : 'font-semibold text-slate-800 dark:text-slate-100'}`}>
                                {item.label}
                              </p>
                              <p className="text-[10px] text-slate-600 dark:text-slate-300 truncate mt-0.5">
                                {item.desc}
                              </p>
                            </div>
                            <ArrowRight size={14} className={`shrink-0 transition-transform group-hover:translate-x-0.5 ${active ? 'text-[#8b0000] dark:text-gold-400' : 'text-slate-500 dark:text-slate-400'}`} />
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Quick Contact Information */}
              <div className="rounded-2xl glass-surface-subtle p-3.5">
                <span className="mb-2 block text-[11px] font-extrabold tracking-wide text-slate-600 dark:text-slate-300">
                  {lang === 'th' ? 'ติดต่อวิทยาลัย' : 'Contact Us'}
                </span>
                <div className="grid gap-1.5 text-xs">
                  <a href="tel:0895526658" className="flex items-center gap-2.5 rounded-lg py-1 font-semibold text-slate-700 transition-colors hover:text-[#8b0000] dark:text-slate-200 dark:hover:text-gold-400">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#8b0000]/10 text-[#8b0000] dark:bg-gold-400/10 dark:text-gold-400">
                      <Phone size={13} />
                    </span>
                    <span>089-552-6658</span>
                  </a>
                  <a href="mailto:pbac.college@gmail.com" className="flex items-center gap-2.5 rounded-lg py-1 font-medium text-slate-700 transition-colors hover:text-[#8b0000] dark:text-slate-200 dark:hover:text-gold-400">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#8b0000]/10 text-[#8b0000] dark:bg-gold-400/10 dark:text-gold-400">
                      <Mail size={13} />
                    </span>
                    <span className="truncate">pbac.college@gmail.com</span>
                  </a>
                </div>
              </div>

              {/* PWA Install Button in Drawer */}
              <div className="pb-[calc(1rem+env(safe-area-inset-bottom))]">
                <InstallAppButton
                  variant="menu"
                  label={lang === 'th' ? 'ติดตั้งแอป P-BAC (Android / PC)' : 'Install P-BAC App'}
                  description={lang === 'th' ? 'เปิดใช้งานเต็มหน้าจอและอัปเดตอัตโนมัติ' : 'Full-screen app with automatic updates'}
                  onAction={() => setIsMobileMenuOpen(false)}
                />
              </div>
            </div>
          </div>

          {/* 4. PERSISTENT MOBILE BOTTOM DOCK (แถบนำทางด่วนด้านล่างบนมือถือ) */}
          <nav 
            className="lg:hidden fixed bottom-0 left-0 right-0 z-[60] select-none px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))]"
            aria-label="Mobile Navigation Dock"
          >
            <div className="mx-auto flex max-w-md items-center justify-around gap-1 rounded-2xl glass-surface glass-readable px-1.5 py-1.5">
              {/* Tab 1: Home */}
              <Link 
                to="/"
                className={`relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 transition-colors ${
                  location.pathname === '/' 
                    ? 'bg-[#8b0000]/10 text-[#8b0000] dark:bg-gold-400/10 dark:text-gold-400' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-slate-200'
                }`}
              >
                <Home size={20} className={location.pathname === '/' ? 'stroke-[2.4]' : ''} />
                <span className="text-[10px] leading-none font-bold tracking-tight">{lang === 'th' ? 'หน้าแรก' : 'Home'}</span>
              </Link>

              {/* Tab 2: Courses */}
              <Link 
                to="/courses"
                className={`relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 transition-colors ${
                  location.pathname.startsWith('/courses') 
                    ? 'bg-[#8b0000]/10 text-[#8b0000] dark:bg-gold-400/10 dark:text-gold-400' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-slate-200'
                }`}
              >
                <GraduationCap size={20} className={location.pathname.startsWith('/courses') ? 'stroke-[2.4]' : ''} />
                <span className="text-[10px] leading-none font-bold tracking-tight">{lang === 'th' ? 'หลักสูตร' : 'Courses'}</span>
              </Link>

              {/* Tab 3: Register / Apply */}
              <Link 
                to="/register"
                className={`relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 transition-colors ${
                  location.pathname.startsWith('/register') 
                    ? 'bg-[#8b0000]/10 text-[#8b0000] dark:bg-gold-400/10 dark:text-gold-400' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-slate-200'
                }`}
                title={lang === 'th' ? 'สมัครเรียนออนไลน์' : 'Apply Online'}
              >
                <FileText size={20} className={location.pathname.startsWith('/register') ? 'stroke-[2.4]' : ''} />
                <span className="text-[10px] leading-none font-bold tracking-tight">{lang === 'th' ? 'สมัครเรียน' : 'Apply'}</span>
              </Link>

              {/* Tab 4: News */}
              <Link 
                to="/news"
                className={`relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 transition-colors ${
                  location.pathname.startsWith('/news') 
                    ? 'bg-[#8b0000]/10 text-[#8b0000] dark:bg-gold-400/10 dark:text-gold-400' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-slate-200'
                }`}
              >
                <Newspaper size={20} className={location.pathname.startsWith('/news') ? 'stroke-[2.4]' : ''} />
                <span className="text-[10px] leading-none font-bold tracking-tight">{lang === 'th' ? 'ข่าวสาร' : 'News'}</span>
              </Link>

              {/* Tablet shortcut */}
              <button 
                onClick={() => setIsMobileMenuOpen(true)}
                className={`relative hidden md:flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 transition-colors ${
                  isMobileMenuOpen 
                    ? 'bg-[#8b0000]/10 text-[#8b0000] dark:bg-gold-400/10 dark:text-gold-400' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-slate-200'
                }`}
                aria-label="Open full site menu"
              >
                <LayoutGrid size={20} className={isMobileMenuOpen ? 'stroke-[2.4]' : ''} />
                <span className="text-[10px] leading-none font-bold tracking-tight">{lang === 'th' ? 'เมนู' : 'Menu'}</span>
              </button>
            </div>
          </nav>
        </>,
        document.body
      )}

      {/* 5. SEARCH COMMAND DIALOG */}
      <Dialog open={isSearchOpen} onOpenChange={setIsSearchOpen}>
        <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto font-sans">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold flex items-center gap-2 text-slate-900 dark:text-white">
              <Search size={18} className="text-[#854c08] dark:text-gold-400" />
              {lang === 'th' ? 'ค้นหาเมนูและข้อมูลในระบบ' : 'Search P-BAC Info'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="relative">
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === 'th' ? 'พิมพ์คำค้นหา (เช่น ช่างยนต์, สมัครเรียน, ข่าว, grades)...' : 'Type to search (e.g., Automotive, Register, News)...'}
                className="w-full rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#8b0000] text-slate-855 dark:text-white"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground hover:text-foreground"
                >
                  {lang === 'th' ? 'ล้าง' : 'Clear'}
                </button>
              )}
            </div>

            <div className="space-y-1.5 max-h-[45vh] overflow-y-auto pr-1">
              <span className="text-[10px] font-bold text-muted-foreground block mb-1 px-1.5">
                {searchQuery.trim() === '' 
                  ? (lang === 'th' ? 'รายการแนะนำ / เมนูด่วน' : 'Suggested / Quick Links') 
                  : (lang === 'th' ? `ผลลัพธ์การค้นหา (${filteredResults.length})` : `Search Results (${filteredResults.length})`)}
              </span>

              {filteredResults.length > 0 ? (
                filteredResults.map((item, idx) => {
                  const isExternal = item.url.startsWith('http');
                  return isExternal ? (
                    <a
                      key={idx}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex justify-between items-center p-3 rounded-xl hover:bg-[#8b0000]/5 dark:hover:bg-[#8b0000]/10 hover:border-slate-200 dark:hover:border-slate-700 border border-transparent transition-all text-left group"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-800 dark:text-slate-100 group-hover:text-[#854c08] dark:group-hover:text-gold-400">{item.title}</p>
                        <span className="text-[10px] text-primary font-extrabold uppercase bg-[#8b0000]/10 px-1.5 py-0.5 rounded">{item.type}</span>
                      </div>
                      <Globe size={15} className="text-slate-400 group-hover:text-[#8b0000] transition-colors" />
                    </a>
                  ) : (
                    <Link
                      key={idx}
                      to={item.url}
                      onClick={() => {
                        setIsSearchOpen(false);
                        setSearchQuery('');
                        if (item.url.includes('#')) {
                          setTimeout(() => {
                            const hash = item.url.split('#')[1];
                            const element = document.getElementById(hash);
                            if (element) element.scrollIntoView({ behavior: 'smooth' });
                          }, 100);
                        }
                      }}
                      className="flex justify-between items-center p-3 rounded-xl hover:bg-[#8b0000]/5 dark:hover:bg-[#8b0000]/10 hover:border-slate-200 dark:hover:border-slate-700 border border-transparent transition-all text-left group"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-800 dark:text-slate-100 group-hover:text-[#854c08] dark:group-hover:text-gold-400">{item.title}</p>
                        <span className="text-[10px] text-slate-600 dark:text-slate-300 font-extrabold uppercase bg-slate-100 dark:bg-slate-750 px-1.5 py-0.5 rounded">{item.type}</span>
                      </div>
                      <ChevronDown size={15} className="-rotate-90 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  );
                })
              ) : (
                <div className="text-center py-8 text-sm text-muted-foreground font-medium">
                  {lang === 'th' ? 'ไม่พบข้อมูลที่ตรงกับคำค้นหาของคุณ' : 'No results matching your query'}
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default Header;
