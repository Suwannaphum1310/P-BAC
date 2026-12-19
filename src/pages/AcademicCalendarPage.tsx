import { useState, useEffect, useMemo } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BackToTop from '@/components/BackToTop';
import MessengerButton from '@/components/MessengerButton';
import { useLanguage } from '@/hooks/useLanguage';
import { useSEO } from '@/hooks/useSEO';
import { calendarService, CalendarEvent } from '@/services/calendarService';
import { 
  Calendar as CalendarIcon, Clock, Search, Printer, 
  Download, ArrowLeft, AlertCircle, Share2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { usePdfExport } from '@/hooks/usePdfExport';
import { useExcelExport } from '@/hooks/useExcelExport';
import { ensureDocumentFontLoaded } from '@/utils/documentFont';

const CATEGORY_MAP: Record<string, { labelTh: string; labelEn: string; color: string; bg: string }> = {
  registration: { labelTh: 'การลงทะเบียน', labelEn: 'Registration', color: 'text-[#8b0000] dark:text-[#FFD166]', bg: 'bg-[#F29F24]/10 dark:bg-[#F29F24]/10 border-[#8b0000]/30 dark:border-[#8b0000]/30' },
  classes: { labelTh: 'การเรียนการสอน', labelEn: 'Classes', color: 'text-green-700 dark:text-green-300', bg: 'bg-green-50 dark:bg-green-950/40 border-green-200 dark:border-green-800' },
  exam: { labelTh: 'การสอบวัดผล', labelEn: 'Examinations', color: 'text-amber-700 dark:text-amber-300', bg: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800' },
  activity: { labelTh: 'กิจกรรมวิทยาลัย', labelEn: 'Activities', color: 'text-blue-700 dark:text-blue-300', bg: 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800' },
  holiday: { labelTh: 'วันหยุดนักขัตฤกษ์', labelEn: 'Holidays', color: 'text-purple-700 dark:text-purple-300', bg: 'bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800' },
  general: { labelTh: 'ทั่วไป', labelEn: 'General', color: 'text-slate-700 dark:text-slate-300', bg: 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800' }
};

const AcademicCalendarPage = () => {
  const { lang } = useLanguage();
  useSEO({
    title: lang === 'th' ? 'ปฏิทินการศึกษา | P-BAC' : 'Academic Calendar | P-BAC',
    description: lang === 'th' 
      ? 'ปฏิทินการศึกษา กำหนดการเปิดภาคเรียน ลงทะเบียน สอบกลางภาคและปลายภาค วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต'
      : 'Official Academic Calendar of Phuwiang Bundit Technological College (P-BAC).'
  });

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSemester, setSelectedSemester] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const data = await calendarService.getEvents();
        setEvents(data.filter(e => e.is_published !== false));
      } catch (err) {
        console.error('Error fetching calendar events:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, []);

  const filteredEvents = useMemo(() => {
    return events.filter(e => {
      const matchSemester = selectedSemester === 'all' || e.semester === selectedSemester;
      const matchCategory = selectedCategory === 'all' || e.category === selectedCategory;
      const matchSearch = 
        e.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.date_display.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (e.description && e.description.toLowerCase().includes(searchTerm.toLowerCase()));
      return matchSemester && matchCategory && matchSearch;
    });
  }, [events, selectedSemester, selectedCategory, searchTerm]);

  // Group events by semester
  const semester1Events = useMemo(() => events.filter(e => e.semester === 'ภาคเรียนที่ 1'), [events]);
  const semester2Events = useMemo(() => events.filter(e => e.semester === 'ภาคเรียนที่ 2'), [events]);

  const handlePrint = async () => {
    await ensureDocumentFontLoaded();
    window.print();
  };

  const { exportTableToPdf } = usePdfExport();
  const { exportTableToExcel } = useExcelExport();

  const handleDownloadPdf = async () => {
    await exportTableToPdf(
      filteredEvents.map((e, i) => ({
        no: i + 1,
        semester: e.semester,
        date: e.date_display,
        title: e.title,
        category: CATEGORY_MAP[e.category]?.labelTh || e.category,
        description: e.description || '-',
      })),
      [
        { header: 'ลำดับ', key: 'no' },
        { header: 'ภาคเรียน', key: 'semester' },
        { header: 'วันที่', key: 'date' },
        { header: 'กิจกรรม / กำหนดการ', key: 'title' },
        { header: 'หมวดหมู่', key: 'category' },
        { header: 'รายละเอียด', key: 'description' },
      ],
      {
        title: 'ปฏิทินการศึกษา วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)',
        subtitle: selectedSemester === 'all' ? 'ตลอดปีการศึกษา 2569' : selectedSemester,
        filename: 'pbac_academic_calendar_2569',
      }
    );
    toast.success(lang === 'th' ? 'ดาวน์โหลดไฟล์ PDF ปฏิทินการศึกษาแล้ว' : 'Downloaded Academic Calendar PDF');
  };

  const handleDownloadExcel = () => {
    exportTableToExcel(
      filteredEvents.map((e, i) => ({
        no: i + 1,
        semester: e.semester,
        date: e.date_display,
        title: e.title,
        category: CATEGORY_MAP[e.category]?.labelTh || e.category,
        description: e.description || '-',
      })),
      [
        { header: 'ลำดับ', key: 'no' },
        { header: 'ภาคเรียน', key: 'semester' },
        { header: 'วันที่', key: 'date' },
        { header: 'กิจกรรม / กำหนดการ', key: 'title' },
        { header: 'หมวดหมู่', key: 'category' },
        { header: 'รายละเอียด', key: 'description' },
      ],
      { filename: 'pbac_academic_calendar_2569', sheetName: 'AcademicCalendar' }
    );
    toast.success(lang === 'th' ? 'ดาวน์โหลดไฟล์ Excel ปฏิทินการศึกษาแล้ว' : 'Downloaded Academic Calendar Excel');
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'ปฏิทินการศึกษา P-BAC',
        url: window.location.href
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success(lang === 'th' ? 'คัดลอกลิงก์ปฏิทินแล้ว' : 'Link copied to clipboard');
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />

      <main className="pb-24 relative z-10">
        {/* HERO SECTION */}
        <section className="bg-slate-900/92 backdrop-blur-md text-white pt-8 sm:pt-12 md:pt-14 pb-14 print:hidden">
          <div className="container max-w-4xl mx-auto px-4 text-center">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-1.5 rounded-full text-xs font-semibold mb-4 border border-white/15">
              <CalendarIcon size={14} className="text-amber-300" />
              <span>{lang === 'th' ? 'ปีการศึกษา 2569 (Academic Year 2026)' : 'Academic Year 2026'}</span>
            </div>

            <h1 className="text-3xl md:text-5xl font-extrabold mb-4 tracking-tight">
              {lang === 'th' ? 'ปฏิทินการศึกษา P-BAC' : 'P-BAC Academic Calendar'}
            </h1>
            <p className="opacity-85 max-w-2xl mx-auto text-sm md:text-base leading-relaxed">
              {lang === 'th' 
                ? 'กำหนดการเปิด-ปิดภาคเรียน การลงทะเบียนเรียน การสอบวัดผล และกิจกรรมสำคัญตลอดปีการศึกษา'
                : 'Key academic dates, enrollment deadlines, exams, and college events for the full academic year.'}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button
                onClick={handlePrint}
                variant="secondary"
                size="sm"
                className="gap-2 rounded-full font-bold shadow-md hover:scale-105 transition-all text-xs sm:text-sm"
              >
                <Printer size={15} />
                <span>{lang === 'th' ? 'พิมพ์หน้านี้' : 'Print'}</span>
              </Button>

              <Button
                onClick={handleDownloadPdf}
                variant="secondary"
                size="sm"
                className="gap-2 rounded-full font-bold shadow-md hover:scale-105 transition-all text-xs sm:text-sm"
              >
                <Download size={15} />
                <span>{lang === 'th' ? 'ดาวน์โหลด PDF' : 'Download PDF'}</span>
              </Button>

              <Button
                onClick={handleDownloadExcel}
                variant="secondary"
                size="sm"
                className="gap-2 rounded-full font-bold shadow-md hover:scale-105 transition-all text-xs sm:text-sm"
              >
                <Download size={15} />
                <span>{lang === 'th' ? 'ดาวน์โหลด Excel' : 'Download Excel'}</span>
              </Button>

              <Button
                onClick={handleShare}
                variant="outline"
                size="sm"
                className="gap-2 rounded-full font-bold bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs sm:text-sm"
              >
                <Share2 size={15} />
                <span>{lang === 'th' ? 'แชร์หน้านี้' : 'Share'}</span>
              </Button>
            </div>
          </div>
        </section>

        {/* BREADCRUMB & CONTROLS */}
        <div className="container max-w-5xl px-4 py-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border/60 pb-5 print:hidden">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-[#8b0000] dark:text-[#FFD166] transition-colors font-medium"
            >
              <ArrowLeft size={16} />
              {lang === 'th' ? 'กลับหน้าหลัก' : 'Back to Home'}
            </Link>

            {/* Semester Tabs */}
            <div className="inline-flex p-1 bg-muted rounded-xl border border-border">
              {[
                { id: 'all', label: lang === 'th' ? `ทั้งหมด (${events.length})` : `All (${events.length})` },
                { id: 'ภาคเรียนที่ 1', label: lang === 'th' ? `ภาคเรียนที่ 1 (${semester1Events.length})` : `Semester 1 (${semester1Events.length})` },
                { id: 'ภาคเรียนที่ 2', label: lang === 'th' ? `ภาคเรียนที่ 2 (${semester2Events.length})` : `Semester 2 (${semester2Events.length})` },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setSelectedSemester(tab.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all ${
                    selectedSemester === tab.id
                      ? 'bg-card text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* SEARCH & CATEGORY PILLS */}
          <div className="mt-6 space-y-4 print:hidden">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              {/* Category Filter Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                    selectedCategory === 'all'
                      ? 'bg-[#8b0000] text-slate-950 shadow-sm'
                      : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                  }`}
                >
                  {lang === 'th' ? 'ทุกหมวดหมู่' : 'All Categories'}
                </button>
                {Object.entries(CATEGORY_MAP).map(([key, cat]) => (
                  <button
                    key={key}
                    onClick={() => setSelectedCategory(key)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                      selectedCategory === key
                        ? 'bg-[#8b0000] text-slate-950 shadow-sm'
                        : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                    }`}
                  >
                    {lang === 'th' ? cat.labelTh : cat.labelEn}
                  </button>
                ))}
              </div>

              {/* Search Box */}
              <div className="relative max-w-xs w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={15} />
                <input
                  type="text"
                  placeholder={lang === 'th' ? 'ค้นหากำหนดการ...' : 'Search schedule...'}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-muted/60 border border-border rounded-lg text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-[#F29F24] "
                />
              </div>
            </div>
          </div>

          {/* PRINT-ONLY HEADER */}
          <div className="hidden print:block text-center my-6 pb-4 border-b border-black">
            <h1 className="text-2xl font-bold">วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)</h1>
            <h2 className="text-lg font-semibold mt-1">ปฏิทินการศึกษา ประจำปีการศึกษา 2569</h2>
          </div>

          {/* TIMELINE EVENTS LIST */}
          <div className="mt-8">
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map(n => (
                  <div key={n} className="h-28 rounded-2xl bg-muted/50 animate-pulse border border-border" />
                ))}
              </div>
            ) : filteredEvents.length === 0 ? (
              <div className="text-center py-20 bg-card rounded-2xl border border-dashed border-border ">
                <CalendarIcon className="mx-auto text-muted-foreground/30 mb-3" size={48} />
                <h3 className="text-lg font-bold text-foreground">
                  {lang === 'th' ? 'ไม่พบกำหนดการ' : 'No Events Found'}
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  {lang === 'th' ? 'ลองปรับเปลี่ยนเงื่อนไขการค้นหาหรือหมวดหมู่' : 'Try adjusting your filters or search terms.'}
                </p>
              </div>
            ) : (
              <div className="relative border-l-2 border-[#8b0000]/20 dark:border-[#8b0000]/40 ml-4 sm:ml-6 pl-6 sm:pl-8 space-y-6">
                {filteredEvents.map((event) => {
                  const cat = CATEGORY_MAP[event.category] || CATEGORY_MAP.general;
                  return (
                    <div
                      key={event.id}
                      className="relative group bg-card/75 backdrop-blur-[8px]  rounded-2xl border border-border/80 hover:border-[#8b0000]/50 transition-all duration-300 p-5 shadow-sm hover:shadow-md"
                    >
                      {/* Timeline Dot Marker */}
                      <div 
                        className="absolute -left-[33px] sm:-left-[41px] top-6 w-4 h-4 rounded-full border-4 border-background shadow-sm transition-transform duration-300 group-hover:scale-125"
                        style={{ backgroundColor: event.color || '#8b0000' }}
                      />

                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-2 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${cat.bg} ${cat.color}`}>
                              {lang === 'th' ? cat.labelTh : cat.labelEn}
                            </span>
                            <span className="text-xs font-semibold text-[#8b0000] dark:text-[#FFD166]">
                              {event.semester} / ปีการศึกษา {event.academic_year}
                            </span>
                          </div>

                          <h3 className="text-base sm:text-lg font-bold text-foreground group-hover:text-[#8b0000] dark:text-[#FFD166] transition-colors leading-snug">
                            {event.title}
                          </h3>

                          {event.description && (
                            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                              {event.description}
                            </p>
                          )}
                        </div>

                        {/* Date Tag Badge */}
                        <div className="self-start sm:self-center flex-shrink-0">
                          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#8b0000]/10 text-[#8b0000] dark:text-[#FFD166] font-bold text-xs sm:text-sm border border-[#8b0000]/20 shadow-xs">
                            <Clock size={14} className="flex-shrink-0" />
                            <span>{event.date_display}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* NOTICE BOX */}
          <div className="mt-12 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 rounded-2xl p-5  text-xs sm:text-sm text-amber-900 dark:text-amber-200 leading-relaxed shadow-sm">
            <h4 className="font-bold flex items-center gap-2 mb-1.5 text-amber-800 dark:text-amber-300">
              <AlertCircle size={16} />
              <span>{lang === 'th' ? 'หมายเหตุและข้อควรทราบ' : 'Important Note'}</span>
            </h4>
            <p>
              {lang === 'th'
                ? 'กำหนดการอาจมีการเปลี่ยนแปลงตามประกาศของกระทรวงศึกษาธิการ หรือความจำเป็นของทางวิทยาลัย นักศึกษาสามารถติดตามข่าวสารอัปเดตอย่างเป็นทางการได้ทางหน้าข่าวสาร Facebook และแอปพลิเคชันระบบสารสนเทศของวิทยาลัย'
                : 'Schedules are subject to change according to Ministry of Education guidelines or college notices. Students are advised to monitor official announcements on the college website and social media.'}
            </p>
          </div>
        </div>
      </main>

      <Footer />
      <BackToTop />
      <MessengerButton />
    </div>
  );
};

export default AcademicCalendarPage;

