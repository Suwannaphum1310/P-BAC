import { useState, useEffect, useMemo } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BackToTop from '@/components/BackToTop';
import MessengerButton from '@/components/MessengerButton';
import { useLanguage } from '@/hooks/useLanguage';
import { useSEO } from '@/hooks/useSEO';
import { calendarService, CalendarEvent } from '@/services/calendarService';
import { 
  CalendarDays, Clock, MapPin, Search, Printer, 
  Download, Share2, ExternalLink, ChevronLeft, 
  ChevronRight, Filter, List, Grid3X3,
  Calendar as CalendarIcon, Info, Tag, Check, ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { ensureDocumentFontLoaded } from '@/utils/documentFont';

const THAI_MONTHS = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
];

const EN_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const DAY_NAMES_TH = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
const DAY_NAMES_EN = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

const CATEGORY_META: Record<string, { labelTh: string; labelEn: string; color: string; bg: string; dot: string }> = {
  activity: {
    labelTh: 'กิจกรรมวิทยาลัย',
    labelEn: 'College Activity',
    color: 'text-amber-800 dark:text-amber-300',
    bg: 'bg-amber-100 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800',
    dot: 'bg-amber-500'
  },
  classes: {
    labelTh: 'การเรียนการสอน',
    labelEn: 'Classes & Terms',
    color: 'text-emerald-800 dark:text-emerald-300',
    bg: 'bg-emerald-100 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800',
    dot: 'bg-emerald-500'
  },
  exam: {
    labelTh: 'การสอบวัดผล',
    labelEn: 'Examinations',
    color: 'text-[#8b0000] dark:text-[#FFD166]',
    bg: 'bg-[#F29F24]/10 dark:bg-[#F29F24]/10 border-[#8b0000]/30 dark:border-[#8b0000]/30',
    dot: 'bg-[#F29F24]'
  },
  registration: {
    labelTh: 'การลงทะเบียน',
    labelEn: 'Registration',
    color: 'text-purple-800 dark:text-purple-300',
    bg: 'bg-purple-100 dark:bg-purple-950/50 border-purple-300 dark:border-purple-800',
    dot: 'bg-purple-500'
  },
  enrollment: {
    labelTh: 'รับสมัครนักศึกษา',
    labelEn: 'Admissions',
    color: 'text-blue-800 dark:text-blue-300',
    bg: 'bg-blue-100 dark:bg-blue-950/50 border-blue-300 dark:border-blue-800',
    dot: 'bg-blue-500'
  },
  holiday: {
    labelTh: 'วันหยุดนักขัตฤกษ์',
    labelEn: 'Holidays',
    color: 'text-pink-800 dark:text-pink-300',
    bg: 'bg-pink-100 dark:bg-pink-950/50 border-pink-300 dark:border-pink-800',
    dot: 'bg-pink-500'
  },
  general: {
    labelTh: 'กำหนดการทั่วไป',
    labelEn: 'General Events',
    color: 'text-slate-800 dark:text-slate-300',
    bg: 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700',
    dot: 'bg-slate-500'
  }
};

const ActivitiesCalendarPage = () => {
  const { lang } = useLanguage();
  useSEO({
    title: lang === 'th' ? 'ปฏิทินกิจกรรม | วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)' : 'Activities Calendar | P-BAC',
    description: lang === 'th'
      ? 'ปฏิทินกิจกรรมและกำหนดการ วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต อัปเดตแบบเรียลไทม์จากระบบวิทยาลัย'
      : 'Official College Activities and Events Calendar of Phuwiang Bundit Technological College.'
  });

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [viewMode, setViewMode] = useState<'month' | 'agenda'>('month');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [selectedDayEvents, setSelectedDayEvents] = useState<{ date: string; events: CalendarEvent[] } | null>(null);

  // Load events and listen for storage changes (real-time sync with teacher dashboard)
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

  useEffect(() => {
    fetchEvents();

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'pbac_academic_calendar_v1') {
        fetchEvents();
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();

  // Jump to today
  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // Month navigation
  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth + 1, 1));
  };

  // Month & Year header display
  const monthName = lang === 'th' ? THAI_MONTHS[currentMonth] : EN_MONTHS[currentMonth];
  const yearDisplay = lang === 'th' ? `${currentYear + 543}` : `${currentYear}`;

  // Filtered events
  const filteredEvents = useMemo(() => {
    return events.filter(e => {
      const matchCategory = selectedCategory === 'all' || e.category === selectedCategory;
      const matchSearch = searchTerm.trim() === '' ||
        e.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (e.description && e.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (e.location && e.location.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (e.date_display && e.date_display.toLowerCase().includes(searchTerm.toLowerCase()));
      return matchCategory && matchSearch;
    });
  }, [events, selectedCategory, searchTerm]);

  // Calendar Grid Days Calculation
  const calendarGrid = useMemo(() => {
    const firstDayOfWeek = new Date(currentYear, currentMonth, 1).getDay(); // 0 = Sun
    const totalDaysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const totalDaysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();

    const cells: Array<{
      dateNumber: number;
      dateStr: string;
      isCurrentMonth: boolean;
      isToday: boolean;
      events: CalendarEvent[];
    }> = [];

    const todayStr = new Date().toISOString().split('T')[0];

    // Previous month trailing days
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const dayNum = totalDaysInPrevMonth - i;
      const prevMonthDate = new Date(currentYear, currentMonth - 1, dayNum);
      const dateStr = prevMonthDate.toISOString().split('T')[0];
      const dayEvents = filteredEvents.filter(e => {
        if (!e.start_date) return false;
        if (e.end_date && e.end_date !== e.start_date) {
          return dateStr >= e.start_date && dateStr <= e.end_date;
        }
        return e.start_date === dateStr;
      });

      cells.push({
        dateNumber: dayNum,
        dateStr,
        isCurrentMonth: false,
        isToday: dateStr === todayStr,
        events: dayEvents
      });
    }

    // Current month days
    for (let d = 1; d <= totalDaysInMonth; d++) {
      const monthStr = String(currentMonth + 1).padStart(2, '0');
      const dayStr = String(d).padStart(2, '0');
      const dateStr = `${currentYear}-${monthStr}-${dayStr}`;

      const dayEvents = filteredEvents.filter(e => {
        if (!e.start_date) return false;
        if (e.end_date && e.end_date !== e.start_date) {
          return dateStr >= e.start_date && dateStr <= e.end_date;
        }
        return e.start_date === dateStr;
      });

      cells.push({
        dateNumber: d,
        dateStr,
        isCurrentMonth: true,
        isToday: dateStr === todayStr,
        events: dayEvents
      });
    }

    // Next month leading days to complete grid (multiples of 7)
    const remaining = (7 - (cells.length % 7)) % 7;
    for (let d = 1; d <= remaining; d++) {
      const nextMonthDate = new Date(currentYear, currentMonth + 1, d);
      const dateStr = nextMonthDate.toISOString().split('T')[0];
      const dayEvents = filteredEvents.filter(e => {
        if (!e.start_date) return false;
        if (e.end_date && e.end_date !== e.start_date) {
          return dateStr >= e.start_date && dateStr <= e.end_date;
        }
        return e.start_date === dateStr;
      });

      cells.push({
        dateNumber: d,
        dateStr,
        isCurrentMonth: false,
        isToday: dateStr === todayStr,
        events: dayEvents
      });
    }

    return cells;
  }, [currentYear, currentMonth, filteredEvents]);

  // Google Calendar URL Generator
  const getGoogleCalendarUrl = (ev: CalendarEvent) => {
    const title = encodeURIComponent(ev.title);
    const details = encodeURIComponent((ev.description || '') + (ev.location ? `\nสถานที่: ${ev.location}` : ''));
    const location = encodeURIComponent(ev.location || 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)');

    let start = ev.start_date ? ev.start_date.replace(/-/g, '') : '';
    let end = ev.end_date ? ev.end_date.replace(/-/g, '') : start;

    if (start) {
      return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${start}/${end}&details=${details}&location=${location}`;
    }
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&location=${location}`;
  };

  // iCal (.ics) Download Generator
  const downloadIcs = (ev: CalendarEvent) => {
    const startDateFormatted = ev.start_date ? ev.start_date.replace(/-/g, '') : '';
    const endDateFormatted = ev.end_date ? ev.end_date.replace(/-/g, '') : startDateFormatted;

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Phuwiang Bundit Technological College//P-BAC Calendar//TH',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `SUMMARY:${ev.title}`,
      `DESCRIPTION:${(ev.description || '').replace(/\n/g, '\\n')}`,
      `LOCATION:${ev.location || 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)'}`,
      startDateFormatted ? `DTSTART;VALUE=DATE:${startDateFormatted}` : '',
      endDateFormatted ? `DTEND;VALUE=DATE:${endDateFormatted}` : '',
      `STATUS:CONFIRMED`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].filter(Boolean).join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${ev.title.slice(0, 30)}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('ดาวน์โหลดไฟล์ปฏิทิน .ics เรียบร้อยแล้ว');
  };

  const handleShare = (ev: CalendarEvent) => {
    if (navigator.share) {
      navigator.share({
        title: ev.title,
        text: `${ev.title} - ${ev.date_display} ณ ${ev.location || 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต'}`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(`${ev.title} - ${ev.date_display} (${window.location.href})`);
      toast.success('คัดลอกลิงก์กิจกรรมไปยังคลิปบอร์ดแล้ว');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-sans text-left">
      <Header />

      <main className="pt-4 sm:pt-6 pb-20 px-3 sm:px-4 md:px-6 max-w-[1512px] mx-auto">
        {/* Breadcrumb & Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <Link to="/" className="hover:text-[#8b0000] dark:text-[#FFD166] transition-colors">หน้าแรก</Link>
            <span>/</span>
            <Link to="/news" className="hover:text-[#8b0000] dark:text-[#FFD166] transition-colors">ข่าวสาร</Link>
            <span>/</span>
            <span className="text-slate-900 dark:text-white font-bold">ปฏิทินกิจกรรม</span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/calendar"
              className="text-xs font-bold text-[#8b0000] dark:text-[#FFD166] hover:underline flex items-center gap-1 bg-[#F29F24]/10 dark:bg-[#F29F24]/10 border border-[#8b0000]/30 dark:border-[#8b0000]/30 px-3 py-1.5 rounded-xl transition-all"
            >
              <CalendarIcon size={13} />
              <span>ดูปฏิทินการศึกษาตลอดปี</span>
            </Link>
            <Link
              to="/dashboard/calendar"
              className="text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-300 dark:border-slate-700 px-3 py-1.5 rounded-xl transition-all hidden sm:inline-flex items-center gap-1"
            >
              <ExternalLink size={13} />
              <span>เข้าสู่ระบบจัดการแอดมิน</span>
            </Link>
          </div>
        </div>

        {/* Page Banner Header (Translucent & Frosted Glass Blur) */}
        <div className="bg-white/60 dark:bg-slate-900/40 backdrop-blur-2xl  rounded-3xl border border-slate-200/60 dark:border-white/10 p-5 sm:p-7 shadow-lg mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white font-display">
                {lang === 'th' ? 'ปฏิทินกิจกรรม' : 'Activity Calendar'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300/90 max-w-2xl leading-relaxed">
                {lang === 'th'
                  ? 'ศูนย์รวมกำหนดการ กิจกรรมนักศึกษา นิทรรศการวิชาการ และวันสำคัญของวิทยาลัยเทคโนโลยีภูเวียงบัณฑิต ข้อมูลเชื่อมโยงตรงกับระบบอาจารย์'
                  : 'Official events, academic dates, competitions, and student activities schedule synced in real-time with the college administration system.'}
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5 max-w-xl">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer backdrop-blur-md ${
                  selectedCategory === 'all'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm'
                    : 'bg-slate-100/80 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-white/15 border border-slate-200/50 dark:border-white/5'
                }`}
              >
                ทั้งหมด ({events.length})
              </button>
              {Object.entries(CATEGORY_META).map(([key, meta]) => {
                const count = events.filter(e => e.category === key).length;
                if (count === 0 && key !== 'activity') return null;
                const isSelected = selectedCategory === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedCategory(key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 backdrop-blur-md ${
                      isSelected
                        ? `${meta.bg} ${meta.color} font-black shadow-sm ring-2 ring-[#F29F24]/30`
                        : 'bg-slate-100/80 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-white/15 border border-slate-200/50 dark:border-white/5'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                    <span>{lang === 'th' ? meta.labelTh : meta.labelEn}</span>
                    <span className="text-[10px] opacity-75">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Google Calendar Style Controls Bar */}
        <div className="bg-white/70 dark:bg-slate-900/50 backdrop-blur-2xl  rounded-2xl border border-slate-200/60 dark:border-white/10 p-3 sm:p-4 shadow-md mb-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Left: Today, Prev/Next, Month Year Header */}
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <button
              type="button"
              onClick={handleToday}
              className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-bold text-slate-750 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shadow-2xs"
            >
              {lang === 'th' ? 'วันนี้' : 'Today'}
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Previous Month"
                className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Next Month"
                className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            <div className="text-lg sm:text-xl font-black text-slate-900 dark:text-white font-display ml-1 sm:ml-2">
              {monthName} {yearDisplay}
            </div>
          </div>

          {/* Right: Search, Print, View Mode Switcher */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-56">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={lang === 'th' ? 'ค้นหากิจกรรม...' : 'Search events...'}
                className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 pr-8 text-xs focus:outline-none focus:ring-2 focus:ring-[#8b0000] "
              />
              <Search size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            </div>

            {/* Print Button */}
            <button
              type="button"
              onClick={async () => {
                await ensureDocumentFontLoaded();
                window.print();
              }}
              title="พิมพ์ปฏิทิน"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors hidden sm:inline-flex"
            >
              <Printer size={16} />
            </button>

            {/* View Mode Toggle */}
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setViewMode('month')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  viewMode === 'month'
                    ? 'bg-white dark:bg-slate-900 text-[#8b0000] dark:text-[#FFD166] shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Grid3X3 size={14} />
                <span>{lang === 'th' ? 'ตารางเดือน' : 'Month'}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('agenda')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  viewMode === 'agenda'
                    ? 'bg-white dark:bg-slate-900 text-[#8b0000] dark:text-[#FFD166] shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <List size={14} />
                <span>{lang === 'th' ? 'กำหนดการ' : 'Agenda'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* CALENDAR VIEW: MONTH GRID (Exact Google Calendar Style from User Example) */}
        {viewMode === 'month' ? (
          <div className="bg-white/80 dark:bg-slate-900/50 backdrop-blur-2xl  rounded-3xl border border-slate-200/60 dark:border-white/10 shadow-lg overflow-hidden">
            {/* Days of Week Header */}
            <div className="grid grid-cols-7 border-b border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-slate-800/60 text-center py-2.5">
              {(lang === 'th' ? DAY_NAMES_TH : DAY_NAMES_EN).map((day, idx) => (
                <div
                  key={day}
                  className={`text-[11px] sm:text-xs font-extrabold uppercase tracking-wider ${
                    idx === 0 ? 'text-rose-600 dark:text-rose-400' : idx === 6 ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Cells Grid */}
            <div className="grid grid-cols-7 divide-x divide-y divide-slate-200/70 dark:divide-white/10 border-b border-slate-200/70 dark:border-white/10">
              {calendarGrid.map((cell, idx) => {
                const hasEvents = cell.events.length > 0;
                return (
                  <div
                    key={`${cell.dateStr}-${idx}`}
                    onClick={() => {
                      if (hasEvents) {
                        setSelectedDayEvents({ date: cell.dateStr, events: cell.events });
                      }
                    }}
                    className={`min-h-[90px] sm:min-h-[120px] md:min-h-[135px] p-1.5 sm:p-2 flex flex-col justify-between transition-colors relative group ${
                      cell.isCurrentMonth
                        ? 'bg-transparent hover:bg-slate-50/60 dark:hover:bg-slate-800/40'
                        : 'bg-slate-100 dark:bg-slate-900/40'
                    } ${hasEvents ? 'cursor-pointer' : ''}`}
                  >
                    {/* Top Row: Date Number */}
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs sm:text-sm font-bold flex items-center justify-center transition-all ${
                          cell.isToday
                            ? 'w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-blue-600 text-white font-black shadow-sm ring-2 ring-blue-400/30'
                            : cell.isCurrentMonth
                            ? 'text-slate-700 dark:text-slate-200'
                            : 'text-slate-550 dark:text-slate-400'
                        }`}
                      >
                        {cell.dateNumber}
                      </span>

                      {/* Event Count pill on mobile */}
                      {hasEvents && (
                        <span className="sm:hidden w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                      )}
                    </div>

                    {/* Events List for this Day (Desktop) */}
                    <div className="mt-1 space-y-1 flex-1 overflow-hidden">
                      {cell.events.slice(0, 3).map((ev) => {
                        const meta = CATEGORY_META[ev.category] || CATEGORY_META.general;
                        return (
                          <div
                            key={ev.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedEvent(ev);
                            }}
                            title={`${ev.time ? ev.time + ' ' : ''}${ev.title}`}
                            className="group/item flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold text-slate-800 dark:text-slate-100 hover:bg-amber-100/80 dark:hover:bg-slate-750 transition-colors truncate cursor-pointer bg-white/70 dark:bg-slate-800/80 border border-slate-200/60 dark:border-white/5 shadow-2xs"
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: ev.color || meta.dot.replace('bg-', '') }}
                            />
                            {ev.time && (
                              <span className="text-[9px] font-mono text-slate-600 dark:text-slate-400 shrink-0">
                                {ev.time}
                              </span>
                            )}
                            <span className="truncate">{ev.title}</span>
                          </div>
                        );
                      })}

                      {cell.events.length > 3 && (
                        <div className="text-[10px] font-extrabold text-[#8b0000] hover:underline px-1">
                          +{cell.events.length - 3} กิจกรรม
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Footer Note (Matching Google Calendar Image) */}
            <div className="p-4 bg-slate-50/80 dark:bg-slate-800/50 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4">
                <span className="font-bold text-slate-750 dark:text-slate-300">วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)</span>
                <span>เขตเวลา: (GMT+07:00) Indochina Time - Bangkok</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const firstEv = filteredEvents[0];
                    if (firstEv) {
                      window.open(getGoogleCalendarUrl(firstEv), '_blank');
                    } else {
                      window.open('https://calendar.google.com', '_blank');
                    }
                  }}
                  className="font-extrabold text-[#8b0000] dark:text-[#FFD166] hover:underline inline-flex items-center gap-1"
                >
                  <ExternalLink size={12} />
                  <span>เพิ่มลง Google Calendar</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* AGENDA LIST VIEW */
          <div className="space-y-4">
            {filteredEvents.length === 0 ? (
              <div className="bg-white/80 dark:bg-slate-850/80 backdrop-blur-xl rounded-2xl border border-slate-200 dark:border-white/10 p-12 text-center">
                <CalendarDays className="mx-auto text-slate-400 mb-3" size={44} />
                <h3 className="text-base font-bold text-slate-800 dark:text-white">ไม่พบกิจกรรมที่ค้นหา</h3>
                <p className="text-xs text-muted-foreground mt-1">ลองเปลี่ยนคำค้นหา หรือเลือกหมวดหมู่อื่น</p>
              </div>
            ) : (
              filteredEvents.map((ev) => {
                const meta = CATEGORY_META[ev.category] || CATEGORY_META.general;
                return (
                  <div
                    key={ev.id}
                    onClick={() => setSelectedEvent(ev)}
                    className="bg-white/70 dark:bg-slate-900/50 backdrop-blur-2xl  rounded-2xl border border-slate-200/60 dark:border-white/10 p-4 sm:p-5 hover:border-[#8b0000]/50 dark:hover:border-[#8b0000]/50 transition-all shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer group"
                  >
                    <div className="flex items-start gap-4 flex-1 min-w-0">
                      {/* Date Badge */}
                      <div
                        className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex flex-col items-center justify-center font-bold text-white shrink-0 shadow-sm"
                        style={{ backgroundColor: ev.color || '#8b0000' }}
                      >
                        <span className="text-[10px] sm:text-xs uppercase font-extrabold tracking-wider opacity-90">
                          {ev.start_date ? new Date(ev.start_date).toLocaleDateString('en-US', { month: 'short' }) : 'EVENT'}
                        </span>
                        <span className="text-lg sm:text-2xl font-black font-display leading-none">
                          {ev.start_date ? new Date(ev.start_date).getDate() : '★'}
                        </span>
                      </div>

                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-extrabold border ${meta.bg} ${meta.color}`}>
                            {lang === 'th' ? meta.labelTh : meta.labelEn}
                          </span>
                          <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                            {ev.semester} / ปีการศึกษา {ev.academic_year}
                          </span>
                        </div>

                        <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white group-hover:text-[#8b0000] dark:group-hover:text-[#FFD166] transition-colors">
                          {ev.title}
                        </h3>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                          <div className="flex items-center gap-1.5">
                            <Clock size={13} className="text-primary" />
                            <span>{ev.date_display}</span>
                            {ev.time && <span className="font-bold text-[#8b0000] dark:text-[#FFD166]">({ev.time})</span>}
                          </div>
                          {ev.location && (
                            <div className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                              <MapPin size={13} className="text-[#F29F24]" />
                              <span>{ev.location}</span>
                            </div>
                          )}
                        </div>

                        {ev.description && (
                          <p className="text-xs text-slate-550 dark:text-slate-400 line-clamp-2 pt-1 leading-relaxed">
                            {ev.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Right Action Buttons */}
                    <div className="flex items-center gap-2 self-end md:self-center shrink-0 border-t md:border-t-0 pt-2 md:pt-0 w-full md:w-auto justify-end">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          window.open(getGoogleCalendarUrl(ev), '_blank');
                        }}
                        className="text-xs gap-1 border-slate-300 dark:border-slate-700"
                      >
                        <ExternalLink size={12} />
                        <span>Google Cal</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          downloadIcs(ev);
                        }}
                        className="text-xs gap-1 border-slate-300 dark:border-slate-700"
                      >
                        <Download size={12} />
                        <span>.ICS</span>
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Selected Day Events Modal (when clicking a date on the calendar) */}
        <Dialog open={Boolean(selectedDayEvents)} onOpenChange={(open) => !open && setSelectedDayEvents(null)}>
          <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-base font-extrabold flex items-center gap-2">
                <CalendarIcon className="text-[#8b0000] dark:text-[#FFD166]" size={18} />
                <span>กิจกรรมวันที่ {selectedDayEvents?.date}</span>
              </DialogTitle>
              <DialogDescription className="text-xs">
                มีทั้งหมด {selectedDayEvents?.events.length} กิจกรรมในวันนี้
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 pt-2">
              {selectedDayEvents?.events.map((ev) => (
                <div
                  key={ev.id}
                  onClick={() => {
                    setSelectedDayEvents(null);
                    setSelectedEvent(ev);
                  }}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#8b0000]/50 transition-all cursor-pointer bg-slate-50 dark:bg-slate-800"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-foreground">{ev.title}</span>
                    {ev.time && <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">{ev.time}</span>}
                  </div>
                  {ev.location && (
                    <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-1">
                      <MapPin size={11} className="text-[#F29F24]" />
                      <span>{ev.location}</span>
                    </p>
                  )}
                </div>
              ))}
            </div>
          </DialogContent>
        </Dialog>

        {/* Single Event Detail Dialog */}
        <Dialog open={Boolean(selectedEvent)} onOpenChange={(open) => !open && setSelectedEvent(null)}>
          <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
            {selectedEvent && (() => {
              const meta = CATEGORY_META[selectedEvent.category] || CATEGORY_META.general;
              return (
                <>
                  <DialogHeader>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold border ${meta.bg} ${meta.color}`}>
                        {lang === 'th' ? meta.labelTh : meta.labelEn}
                      </span>
                      <span className="text-xs font-semibold text-muted-foreground">
                        {selectedEvent.semester} / {selectedEvent.academic_year}
                      </span>
                    </div>
                    <DialogTitle className="text-lg sm:text-xl font-extrabold text-foreground leading-snug">
                      {selectedEvent.title}
                    </DialogTitle>
                  </DialogHeader>

                  <div className="space-y-4 pt-2">
                    {/* Time & Location Box */}
                    <div className="bg-slate-50 dark:bg-slate-800/80 rounded-2xl p-4 border  border-slate-200 dark:border-slate-700 space-y-2.5">
                      <div className="flex items-center gap-2 text-sm text-foreground">
                        <Clock size={16} className="text-primary shrink-0" />
                        <div>
                          <p className="font-bold">{selectedEvent.date_display}</p>
                          {selectedEvent.time && (
                            <p className="text-xs text-muted-foreground">เวลา: {selectedEvent.time}</p>
                          )}
                        </div>
                      </div>

                      {selectedEvent.location && (
                        <div className="flex items-center gap-2 text-sm text-foreground pt-2 border-t border-slate-200 dark:border-slate-750">
                          <MapPin size={16} className="text-[#F29F24] shrink-0" />
                          <div>
                            <p className="font-bold">{selectedEvent.location}</p>
                            <p className="text-xs text-muted-foreground">สถานที่จัดงาน</p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Description */}
                    {selectedEvent.description && (
                      <div className="space-y-1">
                        <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">รายละเอียดกิจกรรม</h4>
                        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line bg-card p-3 rounded-xl border border-border">
                          {selectedEvent.description}
                        </p>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-border">
                      <Button
                        type="button"
                        onClick={() => window.open(getGoogleCalendarUrl(selectedEvent), '_blank')}
                        className="bg-[#8b0000] hover:bg-[#F29F24] text-white hover:text-slate-950 text-xs gap-1.5 font-bold shadow-sm"
                      >
                        <ExternalLink size={13} />
                        <span>Google Cal</span>
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => downloadIcs(selectedEvent)}
                        className="text-xs gap-1.5 font-bold border-slate-300 dark:border-slate-700"
                      >
                        <Download size={13} />
                        <span>ดาวน์โหลด .ICS</span>
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleShare(selectedEvent)}
                        className="text-xs gap-1.5 font-bold border-slate-300 dark:border-slate-700"
                      >
                        <Share2 size={13} />
                        <span>แชร์กิจกรรม</span>
                      </Button>
                    </div>
                  </div>
                </>
              );
            })()}
          </DialogContent>
        </Dialog>
      </main>

      <Footer />
      <BackToTop />
      <MessengerButton />
    </div>
  );
};

export default ActivitiesCalendarPage;
