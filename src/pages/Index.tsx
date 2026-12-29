import { Link, useLocation } from 'react-router-dom';
import { useEffect, useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
  ArrowUpRight,
  Calendar,
  FileText,
  ClipboardCheck,
  BookOpen,
  Phone,
  Mail,
  MapPin,
  ChevronRight,
  ChevronDown,
  Facebook,
  ExternalLink,
  Film,
  Pin,
  Images,
  Download,
  Printer,
  GraduationCap,
  Award,
  CalendarDays,
  FileDown,
  Building2,
  Users,
  Newspaper,
  UserCheck,
  ShieldCheck,
  Sparkles,
  LayoutGrid
} from 'lucide-react';
import PortalPageBar from '@/components/PortalPageBar';
import Footer from '@/components/Footer';
import logo from '@/assets/logo.png';
import automotiveImg from '@/assets/programs/automotive.jpg';
import electronicsImg from '@/assets/programs/electronics.jpg';
import digitalBusinessImg from '@/assets/programs/digital-business.jpg';
import hospitalServiceImg from '@/assets/programs/hospital-service.jpg';
import HeroCarousel from '@/components/HeroCarousel';
import CampusMapFrame from '@/components/CampusMapFrame';
import { useLanguage } from '@/hooks/useLanguage';
import { useVideoAutoplay } from '@/hooks/useVideoAutoplay';
import { fetchPublishedNews } from '@/services/publicNewsService';
import MediaDisplay from '@/components/MediaDisplay';
import { parseNewsMedia, detectMediaType } from '@/utils/mediaUtils';
import { parseNewsCategory, getCategoryDisplayMeta } from '@/utils/categoryUtils';
import { calendarService, CalendarEvent } from '@/services/calendarService';
import { committeeService } from '@/services/committeeService';
import { documentService } from '@/services/documentService';
import { downloadRemoteOrLocalFile } from '@/utils/fileDownload';
import { withBase } from '@/utils/basePath';
import { printOrSavePdf, exportAsWordDoc } from '@/utils/documentGenerators';

// Canvas Gold Dust / Stardust Particle Component
const GoldStardustCanvas = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    // Disable canvas loop on mobile/touch to guarantee 120fps on mobile chips like Helio G100
    if (typeof window !== 'undefined' && (window.innerWidth < 1024 || 'ontouchstart' in window)) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let isVisible = true;
    let animationFrameId: number = 0;

    const observer = new IntersectionObserver((entries) => {
      isVisible = entries[0].isIntersecting;
      if (isVisible && !animationFrameId) {
        draw();
      }
    }, { threshold: 0.05 });
    observer.observe(canvas);

    let width = canvas.width = canvas.offsetWidth;
    let height = canvas.height = canvas.offsetHeight;

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    };
    window.addEventListener('resize', handleResize);

    const particles: Array<{
      x: number;
      y: number;
      size: number;
      speedX: number;
      speedY: number;
      opacity: number;
    }> = [];

    // Lightweight 18 particles for ultra-smooth 60fps rendering
    for (let i = 0; i < 18; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 1.5 + 0.6,
        speedX: (Math.random() - 0.5) * 0.25,
        speedY: -Math.random() * 0.3 - 0.1,
        opacity: Math.random() * 0.4 + 0.1
      });
    }

    const draw = () => {
      if (!isVisible) {
        animationFrameId = 0;
        return;
      }
      ctx.clearRect(0, 0, width, height);

      particles.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(204, 164, 59, ${p.opacity})`;
        ctx.fill();

        p.x += p.speedX;
        p.y += p.speedY;

        if (p.y < -10) p.y = height + 10;
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
      });

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      observer.disconnect();
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  if (typeof window !== 'undefined' && (window.innerWidth < 1024 || 'ontouchstart' in window)) {
    return null;
  }

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none opacity-40 z-10" />;
};

const CAMPUS_MAP_URL = 'https://maps.app.goo.gl/cfBwohpAYjK9XQUn7';

const Index = () => {
  const { lang } = useLanguage();
  const { autoPlay, toggleAutoPlay } = useVideoAutoplay();
  const location = useLocation();

  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [isDownloadOpen, setIsDownloadOpen] = useState(false);
  const [dbNews, setDbNews] = useState<any[]>([]);
  const [newsLoading, setNewsLoading] = useState(true);
  const [newsUnavailable, setNewsUnavailable] = useState(false);
  const [selectedHomeNews, setSelectedHomeNews] = useState<any | null>(null);
  const [isMobileServicesOpen, setIsMobileServicesOpen] = useState(false);

  // Check whether device is touch/mobile to prevent jittery parallax or hover zooming on touch
  const isTouchDevice = () => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  };

  // Spotlight Glow effect mouse tracker (direct style updates, no state)
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement | HTMLButtonElement | HTMLAnchorElement>) => {
    if (isTouchDevice()) return;
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    card.style.setProperty('--mouse-x', `${x}px`);
    card.style.setProperty('--mouse-y', `${y}px`);
  };

  // Sync hash routing, smooth scroll and open modals for hash links
  useEffect(() => {
    if (location.hash) {
      const id = location.hash.substring(1);
      if (id === 'calendar') {
        setIsCalendarOpen(true);
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } else if (id === 'download') {
        setIsDownloadOpen(true);
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } else {
        setTimeout(() => {
          const element = document.getElementById(id);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth' });
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }
        }, 150);
      }
    }
  }, [location.hash]);

  // Fetch news from Supabase news table
  useEffect(() => {
    const fetchHomeNews = async () => {
      try {
        const { data, error } = await fetchPublishedNews();
        if (error) throw error;
        if (data) {
          setDbNews(data);
          setNewsUnavailable(false);
        }
      } catch (e) {
        setNewsUnavailable(true);
        console.error('Error fetching news for homepage:', e);
      } finally {
        setNewsLoading(false);
      }
    };
    fetchHomeNews();
  }, []);

  // Fetch real calendar events from database when modal opens
  useEffect(() => {
    if (isCalendarOpen && calendarEvents.length === 0) {
      setCalendarLoading(true);
      calendarService.getEvents()
        .then(data => setCalendarEvents(data.filter(e => e.is_published !== false)))
        .catch(console.error)
        .finally(() => setCalendarLoading(false));
    }
  }, [isCalendarOpen, calendarEvents.length]);

  const miniSocials = [
    { href: 'https://www.facebook.com/profile.php?id=61552255512101', icon: 'fa-facebook-f' },
    { href: 'https://www.youtube.com/@pbacphuwiang', icon: 'fa-youtube' }
  ];

  const coursesList = lang === 'th' ? [
    { id: 'automotive', image: automotiveImg, level: 'ปวช. / ปวส.', title: 'ช่างยนต์', desc: 'ปฏิบัติงานเครื่องยนต์ดีเซลและเบนซิน เทคโนโลยียานยนต์ทันสมัยและการบำรุงรักษา' },
    { id: 'electronics', image: electronicsImg, level: 'ปวช. / ปวส.', title: 'ช่างอิเล็กทรอนิกส์', desc: 'ระบบวงจรอิเล็กทรอนิกส์ คอมพิวเตอร์ สมาร์ทดีไวซ์ และเทคโนโลยี IoT' },
    { id: 'digital-business', image: digitalBusinessImg, level: 'ปวช. / ปวส.', title: 'เทคโนโลยีธุรกิจดิจิทัล', desc: 'ธุรกิจออนไลน์ อีคอมเมิร์ซ กราฟิกดีไซน์ มัลติมีเดีย และงานสารสนเทศ' },
    { id: 'hospital-service', image: hospitalServiceImg, level: 'ปวช. / ปวส.', title: 'การจัดการงานบริการสถานพยาบาล', desc: 'งานสารบรรณโรงพยาบาล บริการเวชระเบียน และการจัดการบริการทางสุขภาพ' }
  ] : [
    { id: 'automotive', image: automotiveImg, level: 'Voc. Cert / Diploma', title: 'Automotive Technology', desc: 'Diesel and gasoline engines, modern automotive systems, and maintenance.' },
    { id: 'electronics', image: electronicsImg, level: 'Voc. Cert / Diploma', title: 'Electronics Technology', desc: 'Electronic circuits, smart devices, and IoT (Internet of Things) systems.' },
    { id: 'digital-business', image: digitalBusinessImg, level: 'Voc. Cert / Diploma', title: 'Digital Business Technology', desc: 'Online business, e-commerce, graphic design, and IT management.' },
    { id: 'hospital-service', image: hospitalServiceImg, level: 'Voc. Cert / Diploma', title: 'Hospital Service Management', desc: 'Hospital administration, medical records, and healthcare service operations.' }
  ];

  // ศูนย์รวมบริการและเมนูทุกหน้าในเว็บไซต์เฉพาะมุมมองมือถือ (Mobile All-Pages Directory Hub)
  const mobileServicesHub = lang === 'th' ? [
    { to: '/courses', title: 'หลักสูตรที่เปิดสอน', sub: 'ปวช./ปวส. 4 สาขา', icon: GraduationCap, color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
    { to: '/register', title: 'สมัครเรียนออนไลน์', sub: 'เปิดรับปี 2569', icon: FileText, color: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/30', badge: 'เปิดรับ' },
    { to: '/check-status', title: 'เช็คผลการสมัคร', sub: 'ตรวจสอบสถานะ', icon: ClipboardCheck, color: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20', isLive: true },
    { to: '/grades', title: 'ตรวจผลการเรียน', sub: 'เกรด & ทรานสคริปต์', icon: Award, color: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20' },
    { to: '/calendar', title: 'ปฏิทินการศึกษา', sub: 'กำหนดการปี 2569', icon: CalendarDays, color: 'text-[#F29F24] dark:text-[#FFD166] bg-[#F29F24]/10 border-[#F29F24]/30' },
    { to: '/activities-calendar', title: 'ปฏิทินกิจกรรม', sub: 'กิจกรรมวิทยาลัย', icon: Calendar, color: 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20' },
    { to: '/downloads', title: 'ดาวน์โหลดเอกสาร', sub: 'คู่มือ & แบบฟอร์ม', icon: FileDown, color: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/20' },
    { to: '/about', title: 'เกี่ยวกับวิทยาลัย', sub: 'วิสัยทัศน์ & พันธกิจ', icon: Building2, color: 'text-[#8b0000] dark:text-[#FFD166] bg-[#F29F24]/10 border-[#8b0000]/30' },
    { to: '/teachers', title: 'คณะกรรมการ/ครู', sub: 'ทำเนียบบุคลากร', icon: Users, color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/20' },
    { to: '/news', title: 'ข่าวสาร & กิจกรรม', sub: 'อัปเดตล่าสุด', icon: Newspaper, color: 'text-[#8b0000] dark:text-[#FFD166] bg-[#F29F24]/10 border-[#8b0000]/30' },
    { to: '/student-login', title: 'ระบบนักศึกษา', sub: 'พอร์ทัลนักศึกษา', icon: UserCheck, color: 'text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/20' },
    { to: '/login', title: 'ระบบอาจารย์', sub: 'P-BAC Staff Portal', icon: ShieldCheck, color: 'text-slate-600 dark:text-slate-300 bg-slate-500/10 border-slate-500/20' },
  ] : [
    { to: '/courses', title: 'All Programs', sub: '4 Voc. Majors', icon: GraduationCap, color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
    { to: '/register', title: 'Apply Online', sub: 'Enrollment 2026', icon: FileText, color: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/30', badge: 'Open' },
    { to: '/check-status', title: 'Check Status', sub: 'Application Track', icon: ClipboardCheck, color: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20', isLive: true },
    { to: '/grades', title: 'Grade Check', sub: 'Transcripts & GPA', icon: Award, color: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20' },
    { to: '/calendar', title: 'Calendar', sub: 'Academic 2026', icon: CalendarDays, color: 'text-[#F29F24] dark:text-[#FFD166] bg-[#F29F24]/10 border-[#F29F24]/30' },
    { to: '/activities-calendar', title: 'Activities', sub: 'College Events', icon: Calendar, color: 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20' },
    { to: '/downloads', title: 'Downloads', sub: 'Handbook & Forms', icon: FileDown, color: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/20' },
    { to: '/about', title: 'About P-BAC', sub: 'Vision & Mission', icon: Building2, color: 'text-[#8b0000] dark:text-[#FFD166] bg-[#F29F24]/10 border-[#8b0000]/30' },
    { to: '/teachers', title: 'Faculty Board', sub: 'Staff Directory', icon: Users, color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/20' },
    { to: '/news', title: 'News', sub: 'Latest Releases', icon: Newspaper, color: 'text-[#8b0000] dark:text-[#FFD166] bg-[#F29F24]/10 border-[#8b0000]/30' },
    { to: '/student-login', title: 'Student Portal', sub: 'Student Account', icon: UserCheck, color: 'text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/20' },
    { to: '/login', title: 'P-BAC Staff Portal', sub: 'Staff & Teachers', icon: ShieldCheck, color: 'text-slate-600 dark:text-slate-300 bg-slate-500/10 border-slate-500/20' },
  ];

  // Format news lists strictly from live database records (never show fake/stock fallback news)
  const getNewsLists = () => {
    if (!dbNews || dbNews.length === 0) {
      return {
        main: [] as any[],
        sidebar: [] as any[],
      };
    }

    // Format news items from db
    const formattedDbNews = dbNews.map(item => {
      const isFb = item.source === 'facebook' || item.category === 'Facebook' || item.content?.includes('facebook.com');
      const parsedMedia = parseNewsMedia(item.image_url, item.facebook_embed);
      return {
        id: item.id,
        image: item.image_url || '',
        coverUrl: parsedMedia.coverUrl || '',
        gallery: parsedMedia.gallery,
        date: new Date(item.created_at).toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-US', {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        }),
        category: item.category || (isFb ? 'Facebook' : (lang === 'th' ? 'ทั่วไป' : 'General')),
        title: item.title,
        excerpt: item.content,
        desc: item.content,
        facebook_embed: item.facebook_embed,
        source: isFb ? 'facebook' : item.source,
        facebook_post_url: item.facebook_post_url || (isFb ? 'https://www.facebook.com/profile.php?id=61552255512101' : undefined),
      };
    });

    // Sort pinned items to the very front!
    const sortedDbNews = [...formattedDbNews].sort((a, b) => {
      const aPinned = a.category?.includes('📌') || a.category?.startsWith('ปักหมุด');
      const bPinned = b.category?.includes('📌') || b.category?.startsWith('ปักหมุด');
      if (aPinned && !bPinned) return -1;
      if (!aPinned && bPinned) return 1;
      return 0;
    });

    // For main news grid (up to 6 items)
    const main = sortedDbNews.slice(0, 6);

    // For sidebar (up to 3 items)
    const sidebar = sortedDbNews.slice(0, 3);

    return { main, sidebar };
  };

  const { main: currentNewsList, sidebar: currentSidebarNewsList } = getNewsLists();

  const renderNewsCard = (news: any, isMobileCarousel: boolean = false) => {
    const parsed = parseNewsMedia(news.image, news.facebook_embed);
    const hasMedia = Boolean(parsed.coverUrl) || parsed.gallery.length > 0;
    const parsedCat = parseNewsCategory(news.category, news.title, news.excerpt);
    const catMeta = getCategoryDisplayMeta(parsedCat.mainCategory);

    return (
      <div
        key={news.id || news.title}
        onClick={() => setSelectedHomeNews(news)}
        className={`glass-surface-subtle hover:border-white/30 hover:shadow-md group relative cursor-pointer rounded-2xl overflow-hidden transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-1 text-left flex flex-col justify-between ${
          isMobileCarousel ? 'w-[90%] max-w-[360px] [overflow-wrap:anywhere] shrink-0 snap-center' : 'h-full'
        }`}
      >
        {/* Media Header */}
        {hasMedia ? (
          <div className="relative overflow-hidden max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-y-3">
            <MediaDisplay
              src={parsed.coverUrl}
              alt={news.title}
              mode="card"
              gallery={parsed.gallery}
              aspectRatioClass={isMobileCarousel ? 'aspect-[3/2] max-md:[&_img]:object-contain max-md:[&_img]:!scale-100' : 'h-44'}
              facebookEmbed={parsed.facebookEmbed}
            />
            <div className="md:absolute max-md:mx-4 top-3 left-3 z-20 flex items-center gap-1.5 flex-wrap md:max-w-[85%]">
              {parsedCat.isPinned && (
                <span className="bg-amber-500 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded shadow-sm flex items-center gap-1">
                  <Pin size={10} className="fill-current rotate-45" /> ปักหมุด
                </span>
              )}
              <span className={`text-[10px] sm:text-[11px] font-bold px-2.5 py-0.5 rounded shadow-sm ${catMeta.solidBadgeClass}`}>
                {parsedCat.mainCategory}
              </span>
              {parsedCat.subCategory && (
                <span className="bg-slate-900/80 backdrop-blur-sm text-slate-100 text-[10px] sm:text-[11px] font-medium px-2 py-0.5 rounded border border-white/20 shadow-sm">
                  {parsedCat.subCategory}
                </span>
              )}
            </div>
            {news.source === 'facebook' && (
              <div className="md:absolute max-md:ml-4 top-3 right-3 z-20 flex items-center gap-1 bg-[#1877F2] text-white text-[10px] font-bold px-2 py-1 rounded-full shadow-md backdrop-blur-sm">
                <Facebook size={11} className="fill-current" />
                <span>Facebook</span>
              </div>
            )}
          </div>
        ) : (
          <div className="px-4 pt-4 pb-0 flex items-center justify-between gap-1.5 flex-wrap relative z-10">
            <div className="flex items-center gap-1.5 flex-wrap">
              {parsedCat.isPinned && (
                <span className="bg-amber-500 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded shadow-sm flex items-center gap-1">
                  <Pin size={10} className="fill-current rotate-45" /> ปักหมุด
                </span>
              )}
              <span className={`text-[10px] sm:text-[11px] font-bold px-2.5 py-0.5 rounded shadow-sm ${catMeta.solidBadgeClass}`}>
                {parsedCat.mainCategory}
              </span>
              {parsedCat.subCategory && (
                <span className="bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-[10px] sm:text-[11px] font-medium px-2 py-0.5 rounded border border-slate-300 dark:border-white/15">
                  {parsedCat.subCategory}
                </span>
              )}
            </div>
            {news.source === 'facebook' && (
              <div className="flex items-center gap-1 bg-[#1877F2] text-white text-[10px] font-bold px-2 py-1 rounded-full shadow-sm">
                <Facebook size={11} className="fill-current" />
                <span>Facebook</span>
              </div>
            )}
          </div>
        )}

        {/* Content details */}
        <div className="p-4 sm:p-5 flex flex-col flex-grow justify-between gap-2.5">
          <div className="space-y-1.5 text-left">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono block font-medium">
              {news.date}
            </span>
            <h3 className="font-extrabold text-sm sm:text-base text-slate-950 dark:text-white leading-snug line-clamp-2 group-hover:text-[#8b0000] dark:group-hover:text-[#FFD166] transition-colors">
              {news.title || news.excerpt || (lang === 'th' ? 'ข่าวประชาสัมพันธ์' : 'News Announcement')}
            </h3>
            <p className="text-xs text-slate-550 dark:text-slate-400 line-clamp-2 leading-relaxed">
              {news.excerpt}
            </p>
          </div>
          <div className="text-xs font-bold text-[#8b0000] hover:text-[#8b0000] dark:text-[#FFD166] flex items-center gap-1 pt-2 border-t border-slate-100 dark:border-slate-800">
            {lang === 'th' ? 'อ่านต่อเพิ่มเติม' : 'Read More'} <ChevronRight size={14} />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-transparent text-slate-800 dark:text-slate-100 transition-colors font-sans overflow-x-clip text-left">
      <PortalPageBar withChat />

      {/* BACKGROUND DECORATIONS (Original P-BAC deep navy blue tone — no floating particles) */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden" aria-hidden="true">
        <div className="absolute top-0 left-0 w-full h-[600px] bg-gradient-to-b from-[#0f1c3f]/30 via-transparent to-transparent" />
        <div className="absolute top-[10%] left-[8%] w-[450px] h-[450px] rounded-full bg-[radial-gradient(circle,rgba(30,58,138,0.14)_0%,transparent_70%)] pointer-events-none" />
        <div className="absolute top-[35%] right-[6%] w-[500px] h-[500px] rounded-full bg-[radial-gradient(circle,rgba(15,23,42,0.18)_0%,transparent_70%)] pointer-events-none" />
      </div>

      <main className="relative z-10 pt-2 md:pt-4 pb-16">
        <div className="w-full max-w-[1512px] mx-auto px-4 md:px-6">

          {/* MAIN GRID LAYOUT - 2 COLUMNS ON DESKTOP */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

            {/* ========================================================================= */}
            {/* LEFT COLUMN: MAIN CONTENT (~65% width)                                    */}
            {/* ========================================================================= */}
            <div className="min-w-0 lg:col-span-8 space-y-5 md:space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-700">

              {/* 1. HERO BANNER CAROUSEL */}
              <HeroCarousel>
                <GoldStardustCanvas />
              </HeroCarousel>

              {/* 2A. DESKTOP QUICK ACCESS GLASS CARDS (Hidden on Mobile) */}
              <div className="hidden lg:grid lg:grid-cols-4 gap-4">
                {(
                  [
                    { icon: <Calendar className="text-[#8b0000] dark:text-[#FFD166]" size={26} />, label: lang === 'th' ? 'ปฏิทินการศึกษา' : 'Academic\nCalendar', to: '/calendar' },
                    { icon: <FileText className="text-[#8b0000] dark:text-[#FFD166]" size={26} />, label: lang === 'th' ? 'ดาวน์โหลดเอกสาร/\nคู่มือนักศึกษา' : 'Downloads &\nStudent Handbook', to: '/downloads' },
                    { icon: <ClipboardCheck className="text-[#8b0000] dark:text-[#FFD166]" size={26} />, label: lang === 'th' ? 'ตรวจสอบ\nผลการเรียน' : 'Grade Check\nPortal', to: '/grades' },
                    { icon: <BookOpen className="text-[#8b0000] dark:text-[#FFD166]" size={26} />, label: lang === 'th' ? 'แนะนำสาขาวิชา' : 'Offered Courses', to: '/courses' }
                  ] as Array<{ icon: React.ReactNode; label: string; to?: string; href?: string; onClick?: () => void }>
                ).map((item, index) => {
                  const cardContent = (
                    <>
                      <div className="w-14 h-14 rounded-xl bg-[#F29F24]/10 dark:bg-[#F29F24]/10 flex items-center justify-center group-hover:bg-[#F29F24]/20 dark:group-hover:bg-[#F29F24]/20 transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 group-hover:shadow-md group-hover:shadow-[#F29F24]/5 dark:group-hover:shadow-[#F29F24]/5 [&_svg]:w-6 sm:[&_svg]:h-6">
                        {item.icon}
                      </div>
                      <span className="text-sm md:text-[15px] font-extrabold text-slate-800 dark:text-slate-100 whitespace-pre-line leading-snug tracking-wide">
                        {item.label}
                      </span>
                    </>
                  );

                  const baseClass = "glass-surface hover:border-[#8b0000]/50 dark:hover:border-white/30 rounded-2xl p-5 md:p-6 hover:-translate-y-1 transition-[transform,box-shadow,border-color] duration-200 ease-out flex flex-col items-center justify-center text-center gap-3.5 cursor-pointer group w-full text-left spotlight-card text-slate-800 dark:text-slate-100 ";

                  if (item.onClick) {
                    return (
                      <button key={index} onClick={item.onClick} onMouseMove={handleMouseMove} className={baseClass}>
                        {cardContent}
                      </button>
                    );
                  }

                  if (item.to) {
                    return (
                      <Link key={index} to={item.to} onMouseMove={handleMouseMove} className={baseClass}>
                        {cardContent}
                      </Link>
                    );
                  }

                  return (
                    <a
                      key={index}
                      href={item.href}
                      onMouseMove={handleMouseMove}
                      onClick={(e) => {
                        e.preventDefault();
                        const target = document.querySelector(item.href || '');
                        if (target) target.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className={baseClass}
                    >
                      {cardContent}
                    </a>
                  );
                })}
              </div>

              {/* 2B. MOBILE ALL-PAGES DIRECTORY & QUICK SERVICES HUB (เฉพาะมุมมองมือถือ พับ-เปิดได้) */}
              <div className="block lg:hidden glass-surface rounded-2xl md:rounded-3xl p-3 md:p-5 max-md:!mt-1 max-md:bg-white max-md:dark:bg-slate-900 text-left transition-[border-color,background-color] duration-200">
                {/* Header (Clickable Accordion Toggle) */}
                <button
                  type="button"
                  onClick={() => setIsMobileServicesOpen((prev) => !prev)}
                  className={`w-full min-h-11 flex items-center justify-between text-left transition-colors cursor-pointer select-none group ${
                    isMobileServicesOpen ? 'border-b border-slate-200/80 dark:border-slate-750 pb-2.5' : ''
                  }`}
                  aria-expanded={isMobileServicesOpen}
                  aria-controls="mobile-services-grid"
                  aria-label={
                    isMobileServicesOpen
                      ? (lang === 'th' ? 'ย่อเมนูด่วนและบริการ' : 'Collapse quick services')
                      : (lang === 'th' ? `เปิดดูเมนูด่วนและบริการทั้งหมด ${mobileServicesHub.length} บริการ` : `Expand all ${mobileServicesHub.length} quick services`)
                  }
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[#F29F24]/10 dark:bg-[#F29F24]/20 text-[#8b0000] dark:text-[#FFD166] hidden md:flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <LayoutGrid size={16} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-lg md:text-base text-slate-900 dark:text-white leading-tight truncate">
                        <span className="md:hidden">{lang === 'th' ? 'บริการด่วน' : 'Quick links'}</span>
                        <span className="hidden md:inline">{lang === 'th' ? 'เมนูด่วนและบริการทุกหน้า' : 'College Services & Pages'}</span>
                      </h3>
                      <p className="hidden md:block text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {lang === 'th'
                          ? (isMobileServicesOpen
                              ? 'เข้าถึงทุกข้อมูลและระบบสารสนเทศในสัมผัสเดียว'
                              : `แตะเพื่อเปิดดูบริการทั้งหมด (${mobileServicesHub.length} บริการ)`)
                          : (isMobileServicesOpen
                              ? 'Quick 1-tap navigation to all services'
                              : `Tap to view all ${mobileServicesHub.length} services`)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    <span className="text-xs md:text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#8b0000]/15 text-[#8b0000] dark:text-[#FFD166] shrink-0">
                      <span className="md:hidden">{isMobileServicesOpen
                        ? (lang === 'th' ? 'ย่อเมนู' : 'Show less')
                        : (lang === 'th' ? `ทั้งหมด (${mobileServicesHub.length})` : `All (${mobileServicesHub.length})`)}</span>
                      <span className="hidden md:inline">{mobileServicesHub.length} {lang === 'th' ? 'บริการ' : 'Services'}</span>
                    </span>
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 transition-all duration-300 ${
                        isMobileServicesOpen
                          ? 'rotate-180 bg-[#8b0000]/10 text-[#8b0000] dark:bg-[#F29F24]/20 dark:text-[#FFD166]'
                          : 'group-hover:bg-slate-200 dark:group-hover:bg-slate-700'
                      }`}
                    >
                      <ChevronDown size={14} />
                    </div>
                  </div>
                </button>

                {!isMobileServicesOpen && (
                  <div className="grid grid-cols-4 gap-1 pt-1 md:hidden">
                    {[
                      { to: '/check-status', label: lang === 'th' ? 'ผลการสมัคร' : 'Status', icon: ClipboardCheck },
                      { to: '/grades', label: lang === 'th' ? 'ผลการเรียน' : 'Grades', icon: Award },
                      { to: '/calendar', label: lang === 'th' ? 'ปฏิทิน' : 'Calendar', icon: CalendarDays },
                      { to: '/downloads', label: lang === 'th' ? 'เอกสาร' : 'Files', icon: FileDown },
                    ].map(({ to, icon: Icon, label }) => (
                      <Link key={to} to={to} className="flex min-w-0 flex-col items-center gap-1.5 rounded-xl py-1 text-center text-xs font-bold leading-snug active:bg-amber-500/10">
                        <span className="grid size-11 place-items-center rounded-2xl bg-[#8b0000]/5 text-[#8b0000] dark:bg-[#F29F24]/10 dark:text-[#FFD166]">
                          <Icon size={22} />
                        </span>
                        {label}
                      </Link>
                    ))}
                  </div>
                )}
                <div
                  id="mobile-services-grid"
                  aria-hidden={!isMobileServicesOpen}
                  className={`grid transition-all duration-300 ease-in-out ${
                    isMobileServicesOpen
                      ? 'grid-rows-[1fr] opacity-100 mt-3.5'
                      : 'grid-rows-[0fr] opacity-0 mt-0 pointer-events-none'
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-0.5">
                      {mobileServicesHub.map((item, idx) => {
                        const IconComp = item.icon;
                        return (
                          <Link
                            key={idx}
                            to={item.to}
                            tabIndex={isMobileServicesOpen ? 0 : -1}
                            className="group relative flex flex-col items-center justify-center px-3 py-3 rounded-2xl glass-surface-subtle hover:bg-white/15 active:scale-95 transition-all text-center min-h-[96px]"
                          >
                            {item.badge && (
                              <span className="absolute top-1 right-1 bg-[#F29F24] text-slate-950 text-[8px] font-black px-1.5 py-0.2 rounded-full shadow-xs">
                                {item.badge}
                              </span>
                            )}
                            {item.isLive && (
                              <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            )}
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2 border ${item.color} group-hover:scale-110 transition-transform`}>
                              <IconComp size={18} />
                            </div>
                            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 leading-snug w-full">
                              {item.title}
                            </span>
                            <span className="text-[10px] text-slate-600 dark:text-slate-400 w-full mt-0.5 font-medium leading-tight">
                              {item.sub}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. NEWS & HIGHLIGHTS GRID (6 CARDS) */}
              <section id="news" className="scroll-mt-32 space-y-3 md:space-y-6 relative text-left">
                {/* Anchor for Life in College menu */}
                <div id="life" className="absolute -top-32" />

                <div className="flex flex-wrap items-center justify-between gap-1 md:gap-3 border-b border-slate-300 dark:border-slate-800 pb-1 md:pb-3">
                  <div className="flex items-center gap-3">
                    <span className="hidden md:block w-3.5 h-6.5 bg-[#8b0000] dark:bg-[#EAB308] rounded-full" />
                    <h2 className="text-lg md:text-3xl font-extrabold text-slate-900 dark:text-white font-display">
                      <span className="md:hidden">{lang === 'th' ? 'ข่าวสารล่าสุด' : 'Latest news'}</span>
                      <span className="hidden md:inline">News & Highlights</span>
                    </h2>
                  </div>
                  <div className="flex items-center gap-1 md:gap-3">
                    <button
                      type="button"
                      onClick={toggleAutoPlay}
                      className={`${currentNewsList.length ? 'inline-flex' : 'hidden md:inline-flex'} items-center gap-1.5 px-2 md:px-3 py-1 max-md:min-h-11 rounded-full text-xs font-bold transition-all border cursor-pointer ${autoPlay
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      title={autoPlay ? 'เล่นวิดีโออัตโนมัติ: เปิดอยู่ (คลิกเพื่อปิด)' : 'เล่นวิดีโออัตโนมัติ: ปิดอยู่ (คลิกเพื่อเปิด)'}
                    >
                      <Film size={13} className={autoPlay ? 'text-emerald-500 animate-pulse' : 'text-slate-400'} />
                      <span className="sr-only md:not-sr-only">เล่นวิดีโออัตโนมัติ:</span>
                      <span className="font-extrabold">{autoPlay ? 'เปิด' : 'ปิด'}</span>
                    </button>
                    <Link to="/news" className="max-md:mr-12 min-h-11 md:min-h-0 text-sm font-extrabold text-[#8b0000] dark:text-[#FFD166] hover:underline flex items-center gap-1">
                      {lang === 'th' ? 'ดูทั้งหมด' : 'View All'} <ArrowUpRight size={15} />
                    </Link>
                  </div>
                </div>

                {newsLoading ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl overflow-hidden glass-surface-subtle p-5 space-y-3 animate-pulse min-h-[160px] max-md:[&:not(:first-child)]:hidden md:min-h-[240px] flex flex-col justify-between"
                      >
                        <div className="space-y-3">
                          <div className="h-5 w-24 rounded-full bg-slate-200 dark:bg-slate-800" />
                          <div className="h-4 w-20 rounded bg-slate-200 dark:bg-slate-800" />
                          <div className="h-5 w-full rounded bg-slate-200 dark:bg-slate-800" />
                          <div className="h-5 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
                          <div className="h-3 w-full rounded bg-slate-200/80 dark:bg-slate-800/80" />
                        </div>
                        <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800 pt-2" />
                      </div>
                    ))}
                  </div>
                ) : currentNewsList.length === 0 ? (
                  <div className="rounded-2xl glass-surface-subtle py-6 px-4 text-center text-sm text-slate-500 dark:text-slate-400">
                    {newsUnavailable
                      ? (lang === 'th' ? 'โหลดข่าวสารไม่ได้ในขณะนี้' : 'News is temporarily unavailable.')
                      : (lang === 'th' ? 'ยังไม่มีข่าวประกาศในขณะนี้' : 'No published news announcements yet.')}
                  </div>
                ) : (
                  <>
                    {/* Desktop News Grid (3 Columns) */}
                    <div className="hidden md:grid md:grid-cols-3 gap-6">
                      {currentNewsList.map((news) => renderNewsCard(news, false))}
                    </div>

                    {/* Mobile News Carousel (Swipeable Horizontal Strip to prevent endless vertical scrolling) */}
                    <div className="md:hidden space-y-3">
                      <div className="flex gap-3.5 overflow-x-auto pb-3 pt-1 snap-x snap-mandatory no-scrollbar -mx-4 px-4">
                        {currentNewsList.map((news) => renderNewsCard(news, true))}
                      </div>

                      <Link
                        to="/news"
                        className="w-full py-2.5 px-4 rounded-xl glass-surface-subtle text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-white/15 active:scale-98 transition-all"
                      >
                        <span>{lang === 'th' ? 'ดูข่าวสารและกิจกรรมทั้งหมด' : 'View All News & Events'}</span>
                        <ArrowUpRight size={14} className="text-[#8b0000] dark:text-[#FFD166]" />
                      </Link>
                    </div>
                  </>
                )}
              </section>

              {/* 4. COURSE LIST SECTION */}
              <section id="courses" className="scroll-mt-28 md:scroll-mt-32 space-y-4 md:space-y-6 md:pt-4 text-left">
                <div className="flex items-center justify-between gap-3 border-b border-slate-300 dark:border-white/10 pb-3">
                  <h2 className="text-lg sm:text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white font-display leading-tight">
                    <span className="sm:hidden">{lang === 'th' ? 'หลักสูตรที่เปิดสอน' : 'Study Programs'}</span>
                    <span className="hidden sm:inline">{lang === 'th' ? 'หลักสูตรวิชาที่เปิดสอน' : 'Vocational Study Programs'}</span>
                  </h2>
                  <Link
                    to="/courses"
                    className="shrink-0 max-md:min-h-11 inline-flex items-center gap-1 rounded-full border border-[#8b0000]/20 dark:border-[#FFD166]/30 bg-[#8b0000]/5 dark:bg-[#FFD166]/10 px-2.5 py-1.5 text-[11px] sm:border-0 sm:bg-transparent sm:px-0 sm:py-0 sm:text-sm font-extrabold text-[#8b0000] dark:text-[#FFD166] hover:underline"
                  >
                    {lang === 'th' ? 'ดูทั้งหมด' : 'View All'} <ArrowUpRight size={13} className="sm:hidden" /><ArrowUpRight size={15} className="hidden sm:block" />
                  </Link>
                </div>

                {/* Editorial Image Cards (Full-bleed photography + gradient overlay) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-5">
                  {coursesList.map((course, i) => (
                    <Link
                      key={i}
                      to={`/courses#${course.id}`}
                      className="group relative flex items-center gap-3 md:block md:aspect-[16/11] max-md:bg-white max-md:dark:bg-slate-900 max-md:p-2.5 w-full overflow-hidden rounded-2xl border border-white/10 shadow-lg text-left"
                    >
                      <img
                        src={course.image}
                        alt={course.title}
                        loading="lazy"
                        className="size-20 shrink-0 rounded-xl md:absolute md:inset-0 md:size-full md:rounded-none object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                      {/* Bottom-to-top dark gradient overlay for crisp text legibility */}
                      <div className="hidden md:block absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

                      {/* Top-left semi-transparent pill badge */}
                      <span className="absolute top-3.5 left-3.5 z-10 hidden md:inline-flex items-center rounded-full bg-black/50 backdrop-blur-sm border border-white/20 px-3 py-1 text-[11px] font-semibold text-white">
                        {course.level}
                      </span>

                      {/* Bottom editorial text + hover CTA */}
                      <div className="md:absolute inset-x-0 bottom-0 z-10 md:p-5 flex min-w-0 flex-1 items-center md:items-end justify-between gap-2 md:gap-3">
                        <div className="min-w-0 space-y-1">
                          <span className="text-xs font-bold text-[#8b0000] dark:text-[#FFD166] md:hidden">{course.level}</span>
                          <h3 className="text-base md:text-xl font-extrabold md:text-white leading-snug font-display">
                            {course.title}
                          </h3>
                          <p className="max-md:hidden text-[13px] text-slate-200/90 leading-relaxed line-clamp-2 max-w-[92%]">
                            {course.desc}
                          </p>
                        </div>

                        <ChevronRight size={18} className="shrink-0 text-slate-500 md:hidden" />
                        <span className="hidden md:inline shrink-0 whitespace-nowrap text-xs font-bold text-amber-300 opacity-90 sm:opacity-0 sm:translate-x-1 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0">
                          {lang === 'th' ? 'ดูหลักสูตร →' : 'View →'}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>

            </div>

            {/* ========================================================================= */}
            {/* RIGHT COLUMN: SIDEBAR (~35% width)                                        */}
            {/* ========================================================================= */}
            <div className="lg:col-span-4 space-y-8 lg:sticky lg:top-28 animate-in fade-in slide-in-from-bottom-6 duration-700 delay-150 text-left">

              {/* 1. NEWS & HIGHLIGHTS SIDEBAR (Visible only on Desktop to prevent duplicate news list on mobile) */}
              <div className="hidden lg:block glass-surface rounded-[2rem] p-6 space-y-5">
                <div className="flex items-center gap-2.5 border-b border-slate-300 dark:border-slate-750 pb-3">
                  <span className="w-2.5 h-5 bg-[#8b0000] dark:bg-[#EAB308] rounded-full" />
                  <h3 className="font-extrabold text-lg text-slate-900 dark:text-white font-display">News & Highlights</h3>
                </div>

                <div className="space-y-4">
                  {newsLoading ? (
                    <div className="space-y-3 animate-pulse">
                      <div className="h-32 rounded-2xl bg-slate-200 dark:bg-slate-800/70" />
                      <div className="h-16 rounded-xl bg-slate-200/80 dark:bg-slate-800/50" />
                      <div className="h-16 rounded-xl bg-slate-200/80 dark:bg-slate-800/50" />
                    </div>
                  ) : currentSidebarNewsList.length === 0 ? (
                    <div className="rounded-xl glass-surface-subtle p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                      {lang === 'th' ? 'ยังไม่มีข่าวเด่นในขณะนี้' : 'No highlights available.'}
                    </div>
                  ) : null}
                  {/* Card 1: Featured Promo */}
                  {currentSidebarNewsList[0] && (() => {
                    const promo = currentSidebarNewsList[0];
                    const parsed = parseNewsMedia(promo.image, promo.facebook_embed);
                    const hasMedia = Boolean(parsed.coverUrl) || parsed.gallery.length > 0;
                    const parsedCat = parseNewsCategory(promo.category, promo.title, promo.desc);
                    const catMeta = getCategoryDisplayMeta(parsedCat.mainCategory);
                    return (
                      <div
                        onClick={() => setSelectedHomeNews(promo)}
                        className={`relative rounded-2xl overflow-hidden group cursor-pointer shadow-sm block text-left ${hasMedia
                          ? 'h-44'
                          : 'min-h-[112px] glass-surface-subtle p-4 flex flex-col justify-end'
                          }`}
                      >
                        {hasMedia && (
                          <>
                            <MediaDisplay
                              src={parsed.coverUrl}
                              alt={promo.title}
                              mode="card"
                              gallery={parsed.gallery}
                              facebookEmbed={parsed.facebookEmbed}
                              aspectRatioClass="h-44 w-full"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none z-10" />
                          </>
                        )}
                        <div className={`${hasMedia ? 'absolute bottom-0 left-0 p-4' : ''} w-full text-left z-20 pointer-events-none`}>
                          <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
                            {parsedCat.isPinned && (
                              <span className="bg-amber-500 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded shadow-sm flex items-center gap-0.5">
                                <Pin size={9} className="fill-current rotate-45" /> ปักหมุด
                              </span>
                            )}
                            <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded inline-block shadow-sm ${catMeta.solidBadgeClass}`}>
                              {parsedCat.mainCategory}
                            </span>
                            {parsedCat.subCategory && (
                              <span className="bg-white/20 text-white text-[10px] font-medium px-2 py-0.5 rounded backdrop-blur-sm shadow-sm">
                                {parsedCat.subCategory}
                              </span>
                            )}
                            {promo.source === 'facebook' && (
                              <span className="bg-[#1877F2] text-white text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                                <Facebook size={9} className="fill-current" />
                                Facebook
                              </span>
                            )}
                          </div>
                          <h4 className="font-extrabold text-sm text-white line-clamp-1 leading-snug">
                            {promo.title}
                          </h4>
                          <p className="text-xs text-white/80 line-clamp-2 mt-0.5 leading-relaxed">
                            {promo.desc}
                          </p>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Card 2 & 3: Compact Cards */}
                  {currentSidebarNewsList.slice(1).map((item, i) => {
                    const parsed = parseNewsMedia(item.image, item.facebook_embed);
                    const parsedCat = parseNewsCategory(item.category, item.title, item.desc);
                    const catMeta = getCategoryDisplayMeta(parsedCat.mainCategory);
                    const mediaInfo = detectMediaType(parsed.coverUrl);
                    const isVideo = mediaInfo.type === 'video';
                    const isYoutube = mediaInfo.type === 'youtube';
                    const ytMatch = isYoutube ? parsed.coverUrl.match(/(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/i) : null;
                    const thumbSrc = isYoutube && ytMatch
                      ? `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`
                      : parsed.coverUrl
                        ? withBase(parsed.coverUrl)
                        : '';

                    return (
                      <div
                        key={i}
                        onClick={() => setSelectedHomeNews(item)}
                        className="flex gap-3 glass-surface-subtle p-3 rounded-xl hover:bg-white/15 transition-colors duration-300 cursor-pointer group text-left w-full"
                      >
                        {thumbSrc && (
                          <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-slate-200 dark:bg-slate-800 relative shadow-sm">
                            {isVideo ? (
                              // Placeholder only: never request video metadata/bytes from Storage for a sidebar thumbnail.
                              <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-black flex items-center justify-center text-white/90">
                                <Film size={14} />
                              </div>
                            ) : (
                              <img
                                src={thumbSrc}
                                alt="Sidebar item"
                                loading="lazy"
                                decoding="async"
                                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            )}
                            {parsed.gallery.length > 1 && (
                              <span className="absolute bottom-1 right-1 bg-black/75 text-white text-[9px] font-black px-1 py-0.2 rounded flex items-center gap-0.5 backdrop-blur-xs">
                                <Images size={9} />
                                {parsed.gallery.length}
                              </span>
                            )}
                          </div>
                        )}
                        <div className="flex flex-col justify-center flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                            {parsedCat.isPinned && (
                              <span className="text-[9px] font-black text-amber-600 dark:text-amber-400 flex items-center gap-0.5">
                                <Pin size={8} className="fill-current rotate-45" /> ปักหมุด
                              </span>
                            )}
                            <span className={`text-[10px] font-extrabold ${catMeta.textAccentClass}`}>
                              {parsedCat.mainCategory}
                            </span>
                            {parsedCat.subCategory && (
                              <span className="text-[9px] font-medium text-slate-500 dark:text-slate-400 bg-slate-200/70 dark:bg-slate-800 px-1.5 py-0.2 rounded">
                                {parsedCat.subCategory}
                              </span>
                            )}
                            {item.source === 'facebook' && (
                              <span className="text-[9px] font-bold text-[#1877F2] bg-blue-50 dark:bg-blue-950/40 px-1.5 py-0.2 rounded-full inline-flex items-center gap-0.5">
                                <Facebook size={8} className="fill-current" />
                                FB
                              </span>
                            )}
                          </div>
                          <h5 className="font-extrabold text-sm text-slate-850 dark:text-slate-200 line-clamp-1">
                            {item.title}
                          </h5>
                          <p className="text-xs text-slate-550 dark:text-slate-400 line-clamp-1 mt-0.5">
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    );
                  })}

                  {/* Card 4: Icon/Bullhorn card */}
                  <Link
                    to="/news"
                    onMouseMove={handleMouseMove}
                    className="glass-surface-subtle border-[#8b0000]/40 dark:border-amber-500/20 rounded-xl p-4 flex items-center gap-3.5 hover:bg-white/10 dark:hover:bg-amber-950/15 transition-colors duration-300 block spotlight-card text-left"
                  >
                    <div className="w-11 h-11 rounded-full bg-[#8b0000]/10 text-primary flex items-center justify-center text-xl flex-shrink-0 relative z-10">
                      <i className="fa-solid fa-bullhorn" />
                    </div>
                    <div className="space-y-0.5 text-left relative z-10">
                      <h5 className="font-extrabold text-sm text-slate-800 dark:text-slate-200">
                        {lang === 'th' ? 'ประกาศจัดซื้อจัดจ้าง' : 'Procurements'}
                      </h5>
                      <p className="text-xs text-slate-550 dark:text-slate-400 line-clamp-1">
                        {lang === 'th' ? 'รายละเอียดและข้อเสนอวิทยาลัยเพิ่มเติม' : 'College terms and contract options'}
                      </p>
                    </div>
                  </Link>
                </div>
              </div>

              {/* 2. EXECUTIVE & PRIDE */}
              <div
                className="glass-surface rounded-3xl md:rounded-[2rem] p-5 sm:p-6 space-y-4 sm:space-y-5"
              >
                <div className="flex items-center gap-2.5 border-b border-slate-300 dark:border-slate-750 pb-3">
                  <span className="w-2.5 h-5 bg-[#8b0000] rounded-full" />
                  <h3 className="font-extrabold text-lg text-slate-900 dark:text-white font-display">Executive & Pride</h3>
                </div>

                {/* Director Profile Box */}
                {(() => {
                  const members = committeeService.getMembers();
                  const directorMember = members.find(
                    m => m.collegePosition?.includes('ผู้อำนวยการวิทยาลัย') || m.id === 'com-dir-01'
                  );
                  const realDirectorAvatar =
                    directorMember?.avatarUrl && !directorMember.avatarUrl.includes('unsplash.com')
                      ? directorMember.avatarUrl
                      : '';
                  return (
                    <div className="flex gap-3.5 sm:gap-4 items-center glass-surface-subtle p-3.5 sm:p-4 rounded-2xl">
                      <div className="w-16 h-20 sm:w-20 sm:h-24 rounded-xl overflow-hidden bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center flex-shrink-0 shadow-sm border border-[#8b0000]/30">
                        {realDirectorAvatar ? (
                          <img
                            src={withBase(realDirectorAvatar)}
                            alt={directorMember?.name || 'Director'}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover object-top"
                          />
                        ) : (
                          <img
                            src={logo}
                            alt="P-BAC"
                            className="w-10 sm:w-12 h-10 sm:h-12 object-contain drop-shadow"
                          />
                        )}
                      </div>
                      <div className="space-y-1 text-left">
                        <h4 className="font-extrabold text-sm sm:text-base text-slate-950 dark:text-white">
                          {directorMember?.name || (lang === 'th' ? 'ผู้อำนวยการวิทยาลัย' : 'College Director')}
                        </h4>
                        <p className="text-xs sm:text-sm text-slate-550 dark:text-slate-400 leading-relaxed font-bold">
                          {lang === 'th' ? (
                            <>
                              ยินดีต้อนรับสู่รั้ววิทยาลัย<br />
                              ภูเวียงบัณฑิตเทคโนโลยี<br />
                              สถาบันสร้างสรรค์ปัญญาคู่คุณธรรม
                            </>
                          ) : (
                            <>
                              Welcome to Phuwiang Bundit<br />
                              Technological College.<br />
                              Fostering Wisdom and Morality.
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                  );
                })()}

              </div>

              {/* 3. MINI CONTACT BOX (Visible only on Desktop; on Mobile, the Footer provides authoritative contact to avoid back-to-back redundancy) */}
              <div className="glass-surface-red hidden lg:block rounded-[2rem] p-6 text-white space-y-4 text-left">
                <div className="flex items-center gap-3.5">
                  <div className="bg-white/10 p-2 rounded-lg">
                    <img
                      src={logo}
                      alt="P-BAC"
                      className="h-10 w-auto"
                    />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-base text-white">Contact info</h4>
                    <span className="text-xs text-white/90 block leading-none mt-1.5 font-bold">Phuwiang Bundit</span>
                  </div>
                </div>

                <div className="space-y-3 text-xs sm:text-sm text-white/85 font-semibold">
                  <div className="flex items-start gap-2.5 leading-relaxed">
                    <MapPin size={15} className="mt-0.5 text-white/85 flex-shrink-0" />
                    <span>
                      {lang === 'th'
                        ? 'บ้านหนองหญ้าปล้อง อำเภอ ภูเวียง จังหวัดขอนแก่น 40150'
                        : 'Nong Ya Plong, Phu Wiang, Khon Kaen, 40150'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Phone size={15} className="text-white/85 flex-shrink-0" />
                    <a href="tel:0895526658" className="hover:underline">089-552-6658</a>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Mail size={15} className="text-white/85 flex-shrink-0" />
                    <a href="mailto:pbac.college@gmail.com" className="hover:underline">pbac.college@gmail.com</a>
                  </div>
                </div>

                {/* Social icons in Mini contact with valid links */}
                <div className="flex gap-3 pt-2.5 border-t border-white/10">
                  {miniSocials.map((social, i) => (
                    <a
                      key={i}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-8 h-8 rounded-full bg-white/10 hover:bg-white text-white hover:text-[#8b0000] flex items-center justify-center text-sm transition-all duration-300 shadow-sm"
                    >
                      <i className={`fa-brands ${social.icon}`} />
                    </a>
                  ))}
                </div>
              </div>

              {/* 4. CAMPUS LOCATION MAP (แผนที่ตั้งวิทยาลัย) */}
              <div className="glass-surface rounded-3xl md:rounded-[2rem] p-4 sm:p-6 space-y-4 text-left transition-all duration-300">
                {/* Header */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#F29F24]/10 dark:bg-[#F29F24]/10 text-[#8b0000] dark:text-[#FFD166] flex items-center justify-center shrink-0 border border-[#8b0000]/30 shadow-2xs">
                      <MapPin size={20} />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white leading-tight">
                        {lang === 'th' ? 'แผนที่ตั้งวิทยาลัย' : 'Campus Location Map'}
                      </h4>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-medium mt-0.5">
                        {lang === 'th' ? 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)' : 'Phuwiang Bundit Tech College'}
                      </span>
                    </div>
                  </div>

                  <a
                    href={CAMPUS_MAP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={lang === 'th' ? 'เปิดดูใน Google Maps' : 'Open in Google Maps'}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-[#8b0000] dark:text-[#FFD166] bg-[#F29F24]/10 dark:bg-[#F29F24]/10 hover:bg-[#8b0000] hover:text-white dark:hover:text-slate-950 dark:hover:bg-[#EAB308] transition-all duration-200 shrink-0"
                  >
                    <span>{lang === 'th' ? 'เปิดแผนที่' : 'Open'}</span>
                    <ExternalLink size={12} />
                  </a>
                </div>

                {/* Interactive Map Iframe */}
                <div className="w-full h-[260px] md:h-[320px] relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900 shadow-inner group">
                  <CampusMapFrame
                    href={CAMPUS_MAP_URL}
                    title="แผนที่ตั้งวิทยาลัยเทคโนโลยีภูเวียงบัณฑิต"
                    src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3822.428481476901!2d102.3703182!3d16.6730915!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3122392b743deb45%3A0x61c90650408cbb3f!2z4Lin4Li04LiX4Lii4Liy4Lil4Lix4Lii4LmA4LiX4LiE4LmC4LiZ4LmC4Lil4Lii4Lig4Li54LmA4Lin4Li14Lii4LiH4Lia4Lix4LiT4LiR4Li04LiV!5e0!3m2!1sth!2sth!4v1731128000000!5m2!1sth!2sth"
                    className="w-full h-full border-0"
                    style={{ width: '100%', height: '100%', minHeight: '260px', border: 0, display: 'block' }}
                    loading="lazy"
                    allowFullScreen
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                  {/* Floating GPS button on map */}
                  <a
                    href={CAMPUS_MAP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute bottom-6 md:bottom-2.5 right-2.5 bg-white/95 dark:bg-slate-900/95 px-3 py-1.5 rounded-xl text-[11px] font-bold text-slate-800 dark:text-slate-100 shadow-md border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 hover:bg-[#8b0000] hover:text-white dark:hover:text-slate-950 dark:hover:bg-[#EAB308] transition-all"
                  >
                    <MapPin size={12} className="text-[#8b0000] dark:text-[#FFD166] group-hover:text-white" />
                    <span>{lang === 'th' ? 'นำทางด้วย GPS' : 'Navigate GPS'}</span>
                    <ExternalLink size={11} />
                  </a>
                </div>

                {/* Footer quick directions */}
                <div className="pt-1 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-1.5 leading-snug">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                    <span className="font-medium truncate">
                      {lang === 'th' ? 'บ้านหนองหญ้าปล้อง ต.ภูเวียง อ.ภูเวียง จ.ขอนแก่น' : 'Nong Ya Plong, Phu Wiang, Khon Kaen'}
                    </span>
                  </div>
                  <a
                    href={CAMPUS_MAP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#8b0000] dark:text-[#FFD166] hover:underline font-bold inline-flex items-center gap-1 text-[11px] shrink-0"
                  >
                    <span>{lang === 'th' ? 'ดูเส้นทาง Google Maps' : 'Get Directions'}</span>
                    <ExternalLink size={11} />
                  </a>
                </div>
              </div>

            </div>

          </div>

        </div>
      </main>

      {/* CALENDAR DIALOG */}
      <Dialog open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto font-sans">
          <DialogHeader>
            <div className="flex items-center justify-between pr-6">
              <DialogTitle className="text-xl font-extrabold text-[#8b0000] dark:text-[#FFD166] font-display text-left">
                {lang === 'th' ? 'ปฏิทินการศึกษา ปีการศึกษา 2569' : 'Academic Calendar Academic Year 2026'}
              </DialogTitle>
            </div>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            {calendarLoading ? (
              <div className="py-12 flex flex-col items-center justify-center text-muted-foreground gap-2">
                <div className="w-6 h-6 border-2 border-[#8b0000] border-t-transparent rounded-full animate-spin" />
                <span className="text-xs">{lang === 'th' ? 'กำลังโหลดปฏิทินการศึกษา...' : 'Loading calendar...'}</span>
              </div>
            ) : calendarEvents.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground text-sm">
                {lang === 'th' ? 'ไม่มีข้อมูลกำหนดการ' : 'No calendar events found'}
              </div>
            ) : (
              <>
                {/* Semester 1 Box */}
                {calendarEvents.some(e => e.semester === 'ภาคเรียนที่ 1') && (
                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
                    <div className="bg-slate-100 dark:bg-slate-850 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 font-bold text-sm text-slate-900 dark:text-white text-left flex items-center justify-between">
                      <span>{lang === 'th' ? 'ภาคเรียนที่ 1 ประจำปีการศึกษา 2569' : 'Semester 1 Academic Year 2026'}</span>
                      <span className="text-xs font-semibold text-[#8b0000] dark:text-[#FFD166] bg-[#8b0000]/10 px-2 py-0.5 rounded">ภาคเรียนที่ 1</span>
                    </div>
                    <div className="p-4 space-y-3 text-xs sm:text-sm">
                      {calendarEvents
                        .filter(e => e.semester === 'ภาคเรียนที่ 1')
                        .map((item) => (
                          <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-slate-100 dark:border-slate-800/60 pb-2.5 last:border-b-0 last:pb-0 text-left">
                            <span className="font-semibold text-slate-800 dark:text-slate-100">{item.title}</span>
                            <span className="text-xs font-bold text-[#8b0000] dark:text-[#FFD166] sm:text-right bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded w-fit sm:w-auto">
                              {item.date_display}
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {/* Semester 2 Box */}
                {calendarEvents.some(e => e.semester === 'ภาคเรียนที่ 2') && (
                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
                    <div className="bg-slate-100 dark:bg-slate-850 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 font-bold text-sm text-slate-900 dark:text-white text-left flex items-center justify-between">
                      <span>{lang === 'th' ? 'ภาคเรียนที่ 2 ประจำปีการศึกษา 2569' : 'Semester 2 Academic Year 2026'}</span>
                      <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">ภาคเรียนที่ 2</span>
                    </div>
                    <div className="p-4 space-y-3 text-xs sm:text-sm">
                      {calendarEvents
                        .filter(e => e.semester === 'ภาคเรียนที่ 2')
                        .map((item) => (
                          <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-slate-100 dark:border-slate-800/60 pb-2.5 last:border-b-0 last:pb-0 text-left">
                            <span className="font-semibold text-slate-800 dark:text-slate-100">{item.title}</span>
                            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 sm:text-right bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded w-fit sm:w-auto">
                              {item.date_display}
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Link to Full Page */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
              <Link
                to="/calendar"
                onClick={() => setIsCalendarOpen(false)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#8b0000] text-white font-bold text-xs sm:text-sm shadow-md hover:bg-[#8b0000]/90 transition-all"
              >
                <span>{lang === 'th' ? 'เปิดดูปฏิทินการศึกษาฉบับเต็ม / สั่งพิมพ์' : 'View Full Calendar / Print'}</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>

            <div className="bg-amber-50/50 dark:bg-amber-950/10 border border-amber-100 dark:border-amber-900/30 rounded-xl p-4 text-xs sm:text-sm text-amber-800 dark:text-amber-300 text-left">
              <p className="font-bold mb-1">{lang === 'th' ? 'หมายเหตุ:' : 'Please Note:'}</p>
              <p>
                {lang === 'th'
                  ? 'กำหนดการอาจมีการเปลี่ยนแปลงตามความเหมาะสม นักศึกษาสามารถติดตามประกาศอย่างเป็นทางการผ่านบอร์ดประชาสัมพันธ์ของวิทยาลัย'
                  : 'Schedules are subject to change. Students are advised to monitor official announcements on the portal or college notice boards.'}
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* DOWNLOAD DIALOG */}
      <Dialog open={isDownloadOpen} onOpenChange={setIsDownloadOpen}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto font-sans">
          <DialogHeader>
            <DialogTitle className="text-xl font-extrabold text-[#8b0000] dark:text-[#FFD166] font-display text-left">
              {lang === 'th' ? 'ดาวน์โหลดเอกสาร / คู่มือ' : 'Download Resources & Handbook'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            {documentService
              .getDocuments()
              .filter((d) => d.isPublished !== false)
              .slice(0, 8)
              .map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3.5 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 rounded-xl transition-colors duration-300"
                >
                  <div className="space-y-0.5 text-left min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug">
                      {lang === 'th' ? doc.titleTh : (doc.titleEn || doc.titleTh)}
                    </p>
                    <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 font-semibold">
                      {doc.format} • {doc.size}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {doc.fileUrl ? (
                      <button
                        type="button"
                        onClick={async () => {
                          documentService.incrementDownloadCount(doc.id, 'file');
                          const res = await downloadRemoteOrLocalFile(doc.fileUrl, doc.fileName || doc.titleTh);
                          if (res.ok) {
                            toast.success(lang === 'th' ? `เริ่มดาวน์โหลด: ${res.fileName || doc.titleTh}` : `Downloading: ${res.fileName || doc.titleEn}`);
                          } else {
                            toast.error(res.error || 'ไม่สามารถดาวน์โหลดไฟล์ได้');
                          }
                        }}
                        className="bg-[#8b0000] hover:bg-[#F29F24] text-white hover:text-slate-950 text-xs font-bold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
                      >
                        <Download size={13} />
                        <span>{lang === 'th' ? 'ดาวน์โหลดไฟล์' : 'Download'}</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            documentService.incrementDownloadCount(doc.id, 'word');
                            exportAsWordDoc(doc.id, doc);
                            toast.success(lang === 'th' ? `ดาวน์โหลด Word: ${doc.titleTh}` : `Downloaded Word: ${doc.titleEn}`);
                          }}
                          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-[#EAB308] hover:text-[#EAB308] text-slate-700 dark:text-slate-200 text-xs font-bold px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1 shadow-sm cursor-pointer"
                        >
                          <Download size={12} />
                          <span>Word</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            documentService.incrementDownloadCount(doc.id, 'pdf_print');
                            printOrSavePdf(doc.id, doc);
                            toast.success(lang === 'th' ? `กำลังเปิดพิมพ์ / บันทึก PDF: ${doc.titleTh}` : `Opening PDF: ${doc.titleEn}`);
                          }}
                          className="bg-[#8b0000] hover:bg-[#F29F24] text-white hover:text-slate-950 text-xs font-bold px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1 shadow-sm cursor-pointer"
                        >
                          <Printer size={12} />
                          <span>PDF</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-center">
              <Link
                to="/downloads"
                onClick={() => setIsDownloadOpen(false)}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#8b0000] dark:text-[#FFD166] hover:underline"
              >
                <span>{lang === 'th' ? 'เปิดศูนย์ดาวน์โหลดเอกสารทั้งหมด' : 'Open Full Download Center'}</span>
                <ChevronRight size={15} />
              </Link>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* NEWS DETAILS DIALOG */}
      <Dialog open={selectedHomeNews !== null} onOpenChange={(open) => !open && setSelectedHomeNews(null)}>
        <DialogContent className="max-md:z-[80] max-md:bg-card max-md:rounded-2xl max-md:w-[94vw] sm:max-w-3xl max-h-[90dvh] max-md:p-4 [overflow-wrap:anywhere] [&_iframe]:max-w-full overflow-y-auto font-sans">
          <DialogHeader>
            <DialogTitle className="max-md:pr-6 text-lg md:text-xl font-extrabold text-slate-900 dark:text-white font-display text-left">
              {selectedHomeNews?.title}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2 text-left">
            {selectedHomeNews && (() => {
              const parsed = parseNewsMedia(selectedHomeNews.image, selectedHomeNews.facebook_embed);
              if (!parsed.coverUrl && parsed.gallery.length === 0) return null;
              return (
                <MediaDisplay
                  src={parsed.coverUrl}
                  alt={selectedHomeNews.title}
                  mode="detail"
                  gallery={parsed.gallery}
                  facebookEmbed={parsed.facebookEmbed}
                />
              );
            })()}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300 font-medium">
                {selectedHomeNews && (() => {
                  const parsedCat = parseNewsCategory(selectedHomeNews.category, selectedHomeNews.title, selectedHomeNews.excerpt || selectedHomeNews.desc);
                  const catMeta = getCategoryDisplayMeta(parsedCat.mainCategory);
                  return (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {parsedCat.isPinned && (
                        <span className="bg-amber-500 text-slate-950 font-extrabold px-2 py-0.5 rounded text-[11px] flex items-center gap-1 shadow-sm">
                          <Pin size={10} className="fill-current rotate-45" /> ปักหมุด
                        </span>
                      )}
                      <span className={`font-extrabold px-2.5 py-0.5 rounded shadow-sm ${catMeta.solidBadgeClass}`}>
                        {parsedCat.mainCategory}
                      </span>
                      {parsedCat.subCategory && (
                        <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-medium">
                          {parsedCat.subCategory}
                        </span>
                      )}
                    </div>
                  );
                })()}
                <span>{selectedHomeNews?.date}</span>
              </div>

              {(selectedHomeNews?.source === 'facebook' || selectedHomeNews?.category === 'Facebook' || selectedHomeNews?.facebook_post_url) && (
                <a
                  href={selectedHomeNews.facebook_post_url || 'https://www.facebook.com/profile.php?id=61552255512101'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-[#1664cf] hover:bg-[#1254ae] px-3 py-1.5 rounded-full transition-colors shadow-sm"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Facebook size={13} className="fill-current" />
                  <span>ดูโพสต์ต้นฉบับบน Facebook</span>
                  <ExternalLink size={12} />
                </a>
              )}
            </div>
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <p className="whitespace-pre-line text-slate-750 dark:text-slate-200 leading-relaxed text-sm sm:text-base">
                {selectedHomeNews?.excerpt || selectedHomeNews?.desc}
              </p>
            </div>
            {selectedHomeNews?.facebook_embed && (
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-850">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-3">โพสต์จาก Facebook:</p>
                <div className="overflow-hidden rounded-xl" dangerouslySetInnerHTML={{ __html: selectedHomeNews.facebook_embed }} />
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
};

export default Index;
