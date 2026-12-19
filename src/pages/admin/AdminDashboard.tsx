import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import AdminLayout from '@/components/AdminLayout';
import { RefreshCw, BarChart3, Maximize2, Clock, TrendingUp, Activity, Smartphone, Sparkles, Monitor, UploadCloud } from 'lucide-react';
import SupabaseStudio from '@/components/admin/SupabaseStudio';
import {
  StatStudentIcon,
  StatTeacherIcon,
  StatCourseIcon,
  IconMenuStudents,
  IconMenuSubjects,
  IconSupabaseLogo,
} from '@/components/icons/PbacIcons';
import TimeOfDayPill, {
  TimeOfDayBadgeIcon,
  TimeOfDayBannerBackdrop,
  getTimeOfDayInfo,
} from '@/components/TimeOfDayPill';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, PieChart, Pie, Cell, Legend, Tooltip } from 'recharts';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import {
  APP_VERSION,
  fetchLatestReleaseInfo,
  publishReleaseInfo,
  triggerManualUpdateCheck,
} from '@/services/appUpdateService';

interface StatItem {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  value: string;
  label: string;
  subLabel: string;
  badgeText: string;
  badgeClass: string;
  accentGlow: string;
  borderGlow: string;
  key: string;
}

interface RecentStudent {
  id: string;
  name: string;
  major: string;
  date: string;
  status: 'approved' | 'pending';
}

interface DashboardCacheData {
  stats: StatItem[];
  recentStudents: RecentStudent[];
  barChartData: { name: string; value: number }[];
  pieChartData: { name: string; value: number; color: string }[];
}

let cachedDashboardData: DashboardCacheData | null = null;

const initialDefaultStats: StatItem[] = [
  {
    icon: StatStudentIcon,
    value: '0',
    label: 'นักศึกษาทั้งหมด',
    subLabel: 'ในระบบทะเบียนและวิชาการ',
    badgeText: 'กำลังศึกษา',
    badgeClass: 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10',
    accentGlow: 'from-transparent to-transparent',
    borderGlow: 'hover:border-slate-300 dark:hover:border-white/20',
    key: 'students',
  },
  {
    icon: StatTeacherIcon,
    value: '0',
    label: 'อาจารย์และบุคลากร',
    subLabel: 'คณาจารย์ประจำและพิเศษ',
    badgeText: 'สถานะปกติ',
    badgeClass: 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10',
    accentGlow: 'from-transparent to-transparent',
    borderGlow: 'hover:border-slate-300 dark:hover:border-white/20',
    key: 'teachers',
  },
  {
    icon: StatCourseIcon,
    value: '0',
    label: 'หลักสูตรที่เปิดสอน',
    subLabel: 'ระดับ ปวช. และ ปวส.',
    badgeText: 'เปิดรับสมัคร',
    badgeClass: 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10',
    accentGlow: 'from-transparent to-transparent',
    borderGlow: 'hover:border-slate-300 dark:hover:border-white/20',
    key: 'courses',
  },
];

export interface AdminDashboardProps {
  initialTab?: 'overview' | 'studio';
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ initialTab = 'overview' }) => {
  const { toast } = useToast();
  const { profile, role } = useAuth();
  const [activeViewTab, setActiveViewTab] = useState<'overview' | 'studio'>(initialTab);

  useEffect(() => {
    if (initialTab) {
      setActiveViewTab(initialTab);
    }
  }, [initialTab]);

  const [currentTime, setCurrentTime] = useState(new Date());
  const [stats, setStats] = useState<StatItem[]>(() => cachedDashboardData?.stats || initialDefaultStats);
  const [recentStudents, setRecentStudents] = useState<RecentStudent[]>(() => cachedDashboardData?.recentStudents || []);
  const [barChartData, setBarChartData] = useState<{ name: string; value: number }[]>(() => cachedDashboardData?.barChartData || []);
  const [pieChartData, setPieChartData] = useState<{ name: string; value: number; color: string }[]>(() => cachedDashboardData?.pieChartData || []);
  const [loading, setLoading] = useState<boolean>(() => !cachedDashboardData);

  const [expandChartOpen, setExpandChartOpen] = useState(false);

  // App Release Publisher modal (notifies installed .exe & .apk apps)
  const [releaseModalOpen, setReleaseModalOpen] = useState(false);
  const [loadingReleaseInfo, setLoadingReleaseInfo] = useState(false);
  const [publishingRelease, setPublishingRelease] = useState(false);
  const [releaseVersion, setReleaseVersion] = useState(APP_VERSION);
  const [releaseNotes, setReleaseNotes] = useState('');
  const [releaseWindowsUrl, setReleaseWindowsUrl] = useState('');
  const [releaseAndroidUrl, setReleaseAndroidUrl] = useState('');
  const [releaseForceUpdate, setReleaseForceUpdate] = useState(false);

  const openReleaseModal = async () => {
    setReleaseModalOpen(true);
    setLoadingReleaseInfo(true);
    try {
      const latest = await fetchLatestReleaseInfo();
      if (latest) {
        setReleaseVersion(latest.version || APP_VERSION);
        setReleaseNotes(latest.notes || '');
        setReleaseWindowsUrl(latest.windowsUrl || '');
        setReleaseAndroidUrl(latest.androidUrl || '');
        setReleaseForceUpdate(Boolean(latest.forceUpdate));
      } else {
        setReleaseVersion(APP_VERSION);
        setReleaseNotes('ปรับปรุงประสิทธิภาพและแก้ไขบั๊กทั่วไป');
        setReleaseWindowsUrl('');
        setReleaseAndroidUrl('');
        setReleaseForceUpdate(false);
      }
    } finally {
      setLoadingReleaseInfo(false);
    }
  };

  const handlePublishRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedVersion = releaseVersion.trim().replace(/^v/i, '');
    if (!/^\d+\.\d+\.\d+$/.test(cleanedVersion)) {
      toast({
        title: 'รูปแบบเวอร์ชันไม่ถูกต้อง',
        description: 'กรุณาระบุเลขเวอร์ชันแบบ x.y.z เช่น 1.0.1 หรือ 1.1.0',
        variant: 'destructive',
      });
      return;
    }

    setPublishingRelease(true);
    try {
      const res = await publishReleaseInfo({
        version: cleanedVersion,
        notes: releaseNotes.trim() || 'อัปเดตเวอร์ชันใหม่สำหรับแอปพลิเคชัน P-BAC',
        windowsUrl: releaseWindowsUrl.trim() || undefined,
        androidUrl: releaseAndroidUrl.trim() || undefined,
        forceUpdate: releaseForceUpdate,
      });

      if (!res.success) {
        toast({
          title: 'เผยแพร่เวอร์ชันไม่สำเร็จ',
          description: res.error || 'ไม่สามารถอัปโหลดข้อมูลเวอร์ชันได้',
          variant: 'destructive',
        });
        return;
      }

      toast({
        title: `ประกาศเวอร์ชันใหม่ v${cleanedVersion} สำเร็จ`,
        description: 'แอป PC (.exe) และ Android (.apk) ที่ติดตั้งไว้จะได้รับแจ้งเตือนอัปเดตอัตโนมัติ',
      });
      setReleaseModalOpen(false);
      triggerManualUpdateCheck();
    } finally {
      setPublishingRelease(false);
    }
  };

  const dayMapping: { [key: number]: string } = {
    0: 'อาทิตย์', 1: 'จันทร์', 2: 'อังคาร', 3: 'พุธ',
    4: 'พฤหัสบดี', 5: 'ศุกร์', 6: 'เสาร์',
  };

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    // Only set loading to true if we don't have cached data to prevent flickering
    if (!cachedDashboardData) {
      setLoading(true);
    }
    try {
      // Fetch counts
      const [studentsCount, teachersCount, programsCount] = await Promise.all([
        supabase.from('students').select('*', { count: 'exact', head: true }),
        supabase.from('teachers').select('*', { count: 'exact', head: true }),
        supabase.from('programs').select('*', { count: 'exact', head: true }),
      ]);

      const newStats: StatItem[] = [
        {
          icon: StatStudentIcon,
          value: (studentsCount.count || 0).toLocaleString(),
          label: 'นักศึกษาทั้งหมด',
          subLabel: 'ในระบบทะเบียนและวิชาการ',
          badgeText: `${(studentsCount.count || 0)} คน`,
          badgeClass: 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10',
          accentGlow: 'from-transparent to-transparent',
          borderGlow: 'hover:border-slate-300 dark:hover:border-white/20',
          key: 'students',
        },
        {
          icon: StatTeacherIcon,
          value: (teachersCount.count || 0).toLocaleString(),
          label: 'อาจารย์และบุคลากร',
          subLabel: 'คณาจารย์ประจำและพิเศษ',
          badgeText: `${(teachersCount.count || 0)} ท่าน`,
          badgeClass: 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10',
          accentGlow: 'from-transparent to-transparent',
          borderGlow: 'hover:border-slate-300 dark:hover:border-white/20',
          key: 'teachers',
        },
        {
          icon: StatCourseIcon,
          value: (programsCount.count || 0).toLocaleString(),
          label: 'หลักสูตรที่เปิดสอน',
          subLabel: 'ระดับ ปวช. และ ปวส.',
          badgeText: `${(programsCount.count || 0)} หลักสูตร`,
          badgeClass: 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10',
          accentGlow: 'from-transparent to-transparent',
          borderGlow: 'hover:border-slate-300 dark:hover:border-white/20',
          key: 'courses',
        },
      ];

      setStats(newStats);

      // Fetch recent students
      const { data: recent } = await supabase
        .from('students')
        .select('*, departments(name)')
        .order('created_at', { ascending: false })
        .limit(5);

      let parsedRecent: RecentStudent[] = [];
      if (recent) {
        parsedRecent = recent.map(s => ({
          id: s.student_id,
          name: `${s.first_name} ${s.last_name}`,
          major: (s as any).departments?.name || 'ไม่ระบุ',
          date: new Date(s.created_at).toLocaleDateString('th-TH'),
          status: s.status === 'active' ? 'approved' : 'pending',
        }));
        setRecentStudents(parsedRecent);
      }

      // Fetch chart data
      const { data: allStudents } = await supabase.from('students').select('status, departments(name)');

      let newBarData: { name: string; value: number }[] = [];
      let newPieData: { name: string; value: number; color: string }[] = [];

      if (allStudents) {
        const deptCounts: Record<string, number> = {};
        const statusCounts = {
          studying: 0,
          onLeave: 0,
          graduated: 0
        };

        allStudents.forEach(s => {
          let deptName = (s as any).departments?.name || 'ไม่ระบุ';
          deptName = deptName.replace('สาขาวิชา', '').trim();
          if (deptName.length > 20) {
            deptName = deptName.substring(0, 18) + '...';
          }
          deptCounts[deptName] = (deptCounts[deptName] || 0) + 1;

          const status = s.status || '';
          if (status === 'กำลังศึกษา' || status === 'active') {
            statusCounts.studying++;
          } else if (status === 'ลาพัก' || status === 'ลาออก' || status === 'inactive') {
            statusCounts.onLeave++;
          } else if (status === 'สำเร็จการศึกษา' || status === 'graduated') {
            statusCounts.graduated++;
          }
        });

        newBarData = Object.entries(deptCounts).map(([name, value]) => ({ name, value }));
        newPieData = [
          { name: 'กำลังศึกษา', value: statusCounts.studying, color: '#10B981' },
          { name: 'ลาพัก/ลาออก', value: statusCounts.onLeave, color: '#F59E0B' },
          { name: 'สำเร็จการศึกษา', value: statusCounts.graduated, color: '#6366F1' },
        ];

        setBarChartData(newBarData);
        setPieChartData(newPieData);
      }

      // Save to memory cache for instantaneous zero-flicker re-rendering
      cachedDashboardData = {
        stats: newStats,
        recentStudents: parsedRecent,
        barChartData: newBarData,
        pieChartData: newPieData,
      };
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Stat values are read-only and always come from live Supabase counts
  const timeInfo = getTimeOfDayInfo(currentTime);

  const periodBannerThemes: Record<string, { base: string; border: string; glow: string }> = {
    morning: {
      base: 'from-amber-100/40 via-orange-50/25 to-white/30 dark:from-amber-950/30 dark:via-orange-950/20 dark:to-slate-950/20',
      border: 'border-amber-300/40 dark:border-amber-500/25',
      glow: 'rgba(245,158,11,0.18)',
    },
    noon: {
      base: 'from-sky-100/40 via-blue-50/25 to-white/30 dark:from-sky-950/30 dark:via-blue-950/20 dark:to-slate-950/20',
      border: 'border-sky-300/40 dark:border-sky-500/25',
      glow: 'rgba(14,165,233,0.18)',
    },
    afternoon: {
      base: 'from-orange-100/40 via-amber-50/25 to-white/30 dark:from-orange-950/30 dark:via-amber-950/20 dark:to-slate-950/20',
      border: 'border-orange-300/40 dark:border-orange-500/25',
      glow: 'rgba(249,115,22,0.18)',
    },
    evening: {
      base: 'from-amber-100/30 via-amber-50/20 to-white/30 dark:from-amber-950/25 dark:via-amber-950/10 dark:to-slate-950/20',
      border: 'border-purple-300/40 dark:border-purple-500/25',
      glow: 'rgba(168,85,247,0.20)',
    },
    midnight: {
      base: 'from-indigo-100/40 via-slate-50/25 to-white/30 dark:from-indigo-950/40 dark:via-purple-950/25 dark:to-slate-950/30',
      border: 'border-indigo-300/40 dark:border-indigo-500/30',
      glow: 'rgba(99,102,241,0.20)',
    },
  };

  const periodTheme = periodBannerThemes[timeInfo.period] || periodBannerThemes.midnight;

  if (loading && !cachedDashboardData) {
    return (
      <AdminLayout>
        <div className="flex flex-col items-center justify-center min-h-[50vh] animate-in fade-in duration-300">
          <div className="w-12 h-12 border-3 border-primary/20 border-t-primary rounded-full animate-spin mb-4" />
          <p className="text-muted-foreground text-xs animate-pulse">กำลังโหลดข้อมูลแดชบอร์ด...</p>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      {/* ═══════════ WELCOME BANNER — Dynamic Real-Time Sky Lighting with Rectangular Border Beam ═══════════ */}
      <div className={`relative overflow-hidden rounded-3xl mb-8 border transition-all duration-1000 shadow-xl shadow-slate-200/40 dark:shadow-2xl dark:shadow-black/40 bg-white/50 dark:bg-slate-950/45 backdrop-blur-2xl ${periodTheme.border} animate-in fade-in slide-in-from-bottom-2 duration-500 ease-out `}>
        {/* Dynamic real-time sky tint gradient that transitions smoothly through morning, noon, afternoon, evening, and midnight */}
        <div className={`absolute inset-0 bg-gradient-to-br backdrop-blur-2xl transition-all duration-1000 ${periodTheme.base}`} />
        <div
          className="absolute inset-0 transition-opacity duration-1000 pointer-events-none"
          style={{
            background: `radial-gradient(ellipse at top right, ${periodTheme.glow}, transparent 65%)`
          }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(59,130,246,0.06),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_bottom_left,rgba(99,102,241,0.08),transparent_60%)] pointer-events-none" />

        {/* Continuous Butter-Smooth Rectangular Border Beam matching exact rounded-3xl container */}
        <div className="absolute inset-0 pointer-events-none rounded-3xl overflow-hidden z-20" aria-hidden="true">
          <svg className="w-full h-full" preserveAspectRatio="none">
            <defs>
              <linearGradient id="banner-beam-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#8b0000" stopOpacity="0" />
                <stop offset="25%" stopColor="#8b0000" stopOpacity="0.85" />
                <stop offset="50%" stopColor="#f59e0b" stopOpacity="1" />
                <stop offset="75%" stopColor="#6366f1" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#8b0000" stopOpacity="0" />
              </linearGradient>
            </defs>
            {/* Ambient soft glow copy */}
            <rect
              x="1.5"
              y="1.5"
              width="calc(100% - 3px)"
              height="calc(100% - 3px)"
              rx="24"
              ry="24"
              fill="none"
              stroke="url(#banner-beam-grad)"
              strokeWidth="4"
              pathLength="100"
              strokeDasharray="22 78"
              className="animate-banner-beam opacity-40 blur-[3px]"
            />
            {/* Sharp foreground light beam */}
            <rect
              x="1"
              y="1"
              width="calc(100% - 2px)"
              height="calc(100% - 2px)"
              rx="24"
              ry="24"
              fill="none"
              stroke="url(#banner-beam-grad)"
              strokeWidth="1.5"
              pathLength="100"
              strokeDasharray="22 78"
              className="animate-banner-beam"
            />
          </svg>
        </div>

        {/* Time-of-day animated atmosphere in the banner background (orbs & stars) */}
        <TimeOfDayBannerBackdrop date={currentTime} variant="adaptive" />
        {/* Noise texture */}
        <div className="absolute inset-0 opacity-[0.03] bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMDAiIGhlaWdodD0iMzAwIj48ZmlsdGVyIGlkPSJhIiB4PSIwIiB5PSIwIj48ZmVUdXJidWxlbmNlIGJhc2VGcmVxdWVuY3k9Ii43NSIgc3RpdGNoVGlsZXM9InN0aXRjaCIgdHlwZT0iZnJhY3RhbE5vaXNlIi8+PC9maWx0ZXI+PHJlY3Qgd2lkdGg9IjMwMCIgaGVpZ2h0PSIzMDAiIGZpbHRlcj0idXJsKCNhKSIgb3BhY2l0eT0iMC4wNSIvPjwvc3ZnPg==')]" />

        <div className="relative z-10 p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            {/* Left — Greeting */}
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 dark:bg-white/[0.06] border border-primary/25 dark:border-white/[0.08] mb-4 backdrop-blur-md shadow-xs">
                <TimeOfDayBadgeIcon period={timeInfo.period} size={14} />
                <span className="text-primary dark:text-white/75 text-xs font-semibold">{timeInfo.greeting}</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-slate-800 dark:text-white mb-1.5 tracking-tight">
                {profile?.full_name || (role === 'admin' ? 'ผู้ดูแลระบบ' : 'อาจารย์ผู้สอน')}
              </h2>
              <p className="text-slate-600 dark:text-white/40 text-sm">
                ยินดีต้อนรับเข้าสู่ระบบสารสนเทศอาจารย์และบุคลากร P-BAC
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={openReleaseModal}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/70 dark:bg-white/[0.08] backdrop-blur-md hover:bg-primary hover:text-white dark:hover:bg-primary border border-slate-200/80 dark:border-white/15 text-xs font-semibold text-slate-700 dark:text-white/85 shadow-sm hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  <UploadCloud size={14} className="shrink-0" />
                  <span>ประกาศอัปเดตแอป (.exe / .apk)</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-primary/10 dark:bg-white/10 text-[10px] font-mono">
                    v{APP_VERSION}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerManualUpdateCheck()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/60 dark:bg-white/[0.05] backdrop-blur-md hover:bg-white dark:hover:bg-white/10 border border-slate-200/70 dark:border-white/10 text-xs font-medium text-slate-600 dark:text-white/70 hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  <RefreshCw size={13} />
                  <span>ตรวจสอบอัปเดต</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveViewTab(activeViewTab === 'studio' ? 'overview' : 'studio')}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold shadow-sm hover:scale-[1.02] active:scale-[0.98] backdrop-blur-md transition-all cursor-pointer ${
                    activeViewTab === 'studio'
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-500 shadow-emerald-600/20'
                      : 'bg-white/70 dark:bg-white/[0.08] hover:bg-slate-100 dark:hover:bg-white/15 border-slate-200/80 dark:border-white/15 text-slate-700 dark:text-white/90'
                  }`}
                >
                  <IconSupabaseLogo size={15} className="shrink-0" />
                  <span>{activeViewTab === 'studio' ? 'ดูภาพรวมสถิติ' : 'เข้าสู่ Supabase Studio'}</span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                    activeViewTab === 'studio' ? 'bg-white/20 text-white' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  }`}>
                    15 Tables
                  </span>
                </button>
              </div>
            </div>

            {/* Right — Floating weather-style time status on upper background + Clock & Quick stat */}
            <div className="flex flex-col items-start md:items-end gap-3">
              <div className="pl-3">
                <TimeOfDayPill date={currentTime} variant="adaptive" />
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                {/* Clock */}
                <div className="bg-white/60 dark:bg-slate-900/40 backdrop-blur-xl border border-slate-200/70 dark:border-white/10 rounded-2xl px-5 py-3 shadow-md shadow-slate-200/40 dark:shadow-none ring-1 ring-slate-900/5 ">
                  <div className="flex items-center gap-2.5">
                    <Clock size={16} className="text-primary/70 dark:text-white/30" />
                    <span className="text-xl font-mono font-bold text-slate-800 dark:text-white tracking-wider">
                      {currentTime.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-white/30 mt-1 text-right">
                    {dayMapping[currentTime.getDay()]}ที่ {currentTime.getDate()} {currentTime.toLocaleDateString('th-TH', { month: 'short', year: 'numeric' })}
                  </p>
                </div>

                {/* Quick stat pill */}
                <div className="hidden md:flex items-center gap-3 bg-white/60 dark:bg-slate-900/40 backdrop-blur-xl border border-slate-200/70 dark:border-white/10 rounded-2xl px-5 py-3 shadow-md shadow-slate-200/40 dark:shadow-none ring-1 ring-slate-900/5 ">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center shadow-xs">
                    <TrendingUp size={18} className="text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-white/40 font-medium">นักศึกษาในระบบ</p>
                    <p className="font-bold text-lg text-slate-800 dark:text-white leading-tight">{stats[0]?.value || '0'} <span className="text-sm font-normal text-slate-500 dark:text-white/40">คน</span></p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═══════════ MAIN VIEW TAB SWITCHER (OVERVIEW vs SUPABASE STUDIO) ═══════════ */}
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6 p-1.5 rounded-2xl bg-white/60 dark:bg-slate-950/50 backdrop-blur-2xl border border-slate-200/80 dark:border-white/10 shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-500 delay-75 fill-mode-both ">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveViewTab('overview')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all active:scale-[0.98] cursor-pointer ${
              activeViewTab === 'overview'
                ? 'bg-gradient-to-r from-[#8b0000] to-amber-500 text-white shadow-md shadow-amber-900/20'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-white/[0.06]'
            }`}
          >
            <BarChart3 size={15} />
            <span>ภาพรวมและสถิติวิทยาลัย (Overview)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveViewTab('studio')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all active:scale-[0.98] cursor-pointer ${
              activeViewTab === 'studio'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-900/20'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-white/[0.06]'
            }`}
          >
            <IconSupabaseLogo size={16} className="shrink-0" />
            <span>ศูนย์จัดการฐานข้อมูล Supabase Studio</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
              activeViewTab === 'studio' ? 'bg-white/20 text-white' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
            }`}>
              15 ตาราง • Live
            </span>
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-2 pr-3 text-[11px] text-slate-500 dark:text-slate-400">
          <Activity size={13} className="text-emerald-500 animate-pulse" />
          <span>เชื่อมต่อ Supabase Database โดยตรง (Realtime CRUD & Storage)</span>
        </div>
      </div>

      {activeViewTab === 'studio' ? (
        <div className="mb-8 animate-in fade-in duration-300">
          <SupabaseStudio />
        </div>
      ) : (
        <>
          {/* ═══════════ STAT CARDS — Luxury Bento Glassmorphism Style (No Emojis) ═══════════ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 mb-8">
        {stats.map((stat, index) => (
          <div
            key={index}
            style={{ animationDelay: `${120 + index * 80}ms` }}
            title="ตัวเลขจริงจากฐานข้อมูล Supabase (อ่านอย่างเดียว)"
            className={`group relative bg-white/60 dark:bg-slate-950/45 backdrop-blur-2xl rounded-3xl p-6 border border-slate-200/80 dark:border-white/10 shadow-[0_4px_24px_-2px_rgba(0,0,0,0.06)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.4)] transition-all duration-300 overflow-hidden animate-in fade-in slide-in-from-bottom-3 fill-mode-both ${stat.borderGlow} `}
          >
            {/* Subtle Frosted Glass Reflection */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/40 via-transparent to-transparent dark:from-white/[0.02] pointer-events-none" />

            {/* Shimmer Light Sweep on Hover */}
            <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out bg-gradient-to-r from-transparent via-white/15 dark:via-white/[0.04] to-transparent pointer-events-none" />

            <div className="relative z-10 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border shadow-2xs transition-colors ${stat.badgeClass}`}>
                    {stat.badgeText}
                  </span>
                </div>
                <h3 className="text-slate-500 dark:text-slate-400 text-xs font-semibold pt-1.5 tracking-wide">
                  {stat.label}
                </h3>
                <p className="text-4xl font-extrabold text-slate-800 dark:text-white tracking-tight pt-0.5 group-hover:text-primary transition-colors duration-300">
                  {stat.value}
                </p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                  {stat.subLabel}
                </p>
              </div>

              {/* Custom Transparent Vector Emblem — NO SOLID COLOR / 100% TRANSPARENT */}
              <div className="relative shrink-0 text-slate-700 dark:text-slate-200 group-hover:scale-110 group-hover:rotate-2 transition-transform duration-300 ease-out">
                <stat.icon size={48} className="text-slate-700 dark:text-slate-200" />
              </div>
            </div>

            {/* Bottom Glass Hairline */}
            <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-slate-200/60 dark:bg-white/[0.06]" />
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 -mt-4 mb-8 text-[11px] text-slate-500 dark:text-slate-400">
        <Activity size={12} className="text-emerald-500" />
        <span>ตัวเลขทั้งหมดคำนวณจริงจากฐานข้อมูล Supabase (อ่านอย่างเดียว ไม่สามารถแก้ไขด้วยตนเอง)</span>
      </div>

      {/* ═══════════ CHARTS — Premium Glass Cards ═══════════ */}
      <div
        style={{ animationDelay: '360ms' }}
        className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8 animate-in fade-in slide-in-from-bottom-3 fill-mode-both"
      >
        {/* Bar Chart */}
        <div className="bg-white/60 dark:bg-slate-950/45 backdrop-blur-2xl rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.08)] hover:shadow-xl transition-all duration-300 overflow-hidden ">
          <div className="flex items-center justify-between p-5 pb-0">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-primary/10 dark:bg-primary/20 border border-primary/25 dark:border-primary/30 flex items-center justify-center shadow-xs ring-2 ring-primary/5 text-primary">
                <IconMenuStudents size={19} active />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-800 dark:text-foreground">นักศึกษาแยกตามสาขา</h3>
                <p className="text-[11px] text-slate-500 dark:text-muted-foreground">จำนวนนักศึกษาในแต่ละสาขาวิชา</p>
              </div>
            </div>
            <button
              onClick={() => setExpandChartOpen(true)}
              className="p-2 hover:bg-slate-100 dark:hover:bg-muted border border-slate-200/60 dark:border-border/40 rounded-xl shadow-xs transition-colors text-muted-foreground hover:text-foreground"
              title="ขยายกราฟ"
            >
              <Maximize2 size={16} />
            </button>
          </div>
          <div className="p-5 pt-3">
            <ResponsiveContainer width="100%" height={barChartData.length * 38 + 40}>
              <BarChart data={barChartData} layout="vertical" margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
                <defs>
                  <linearGradient id="barGradient" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#8b0000" />
                    <stop offset="100%" stopColor="#F29F24" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} vertical={true} stroke="hsl(var(--border))" opacity={0.4} />
                <XAxis type="number" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis
                  dataKey="name"
                  type="category"
                  tick={{ fontSize: 12, fill: 'hsl(var(--foreground))', fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                  width={180}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-white/90 dark:bg-popover text-slate-800 dark:text-popover-foreground px-4 py-2.5 rounded-2xl shadow-xl border border-slate-200 dark:border-border text-sm backdrop-blur-xl ">
                          <p className="font-semibold">{label}</p>
                          <p className="text-primary font-bold mt-0.5">
                            {payload[0].value} <span className="font-normal text-muted-foreground">คน</span>
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar
                  dataKey="value"
                  fill="url(#barGradient)"
                  radius={[0, 6, 6, 0]}
                  animationDuration={800}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie Chart */}
        <div className="bg-white/60 dark:bg-slate-950/45 backdrop-blur-2xl rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.08)] hover:shadow-xl transition-all duration-300 overflow-hidden ">
          <div className="flex items-center gap-2.5 p-5 pb-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 border border-emerald-500/25 dark:border-emerald-500/30 flex items-center justify-center shadow-xs ring-2 ring-emerald-500/5 text-emerald-600 dark:text-emerald-400">
              <IconMenuSubjects size={19} active />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-foreground">สถานะการลงทะเบียน</h3>
              <p className="text-[11px] text-slate-500 dark:text-muted-foreground">สัดส่วนสถานะนักศึกษาปัจจุบัน</p>
            </div>
          </div>
          <div className="p-5 pt-2">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <defs>
                  <linearGradient id="greenGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#10B981" />
                    <stop offset="100%" stopColor="#059669" />
                  </linearGradient>
                  <linearGradient id="orangeGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#F59E0B" />
                    <stop offset="100%" stopColor="#D97706" />
                  </linearGradient>
                  <linearGradient id="indigoGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#6366F1" />
                    <stop offset="100%" stopColor="#4F46E5" />
                  </linearGradient>
                </defs>
                <Pie
                  data={pieChartData}
                  cx="42%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={110}
                  paddingAngle={5}
                  dataKey="value"
                  animationDuration={1000}
                  animationEasing="ease-out"
                  stroke="none"
                >
                  {pieChartData.map((entry, index) => {
                    const gradients = ['url(#greenGrad)', 'url(#orangeGrad)', 'url(#indigoGrad)'];
                    return <Cell key={`cell-${index}`} fill={gradients[index] || entry.color} />;
                  })}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-white/85 dark:bg-popover text-slate-800 dark:text-popover-foreground p-3 rounded-2xl shadow-xl border border-white/80 dark:border-border backdrop-blur-xl ">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: data.color }} />
                            <p className="font-semibold text-sm">{data.name}</p>
                          </div>
                          <p className="text-sm mt-1 text-slate-500 dark:text-muted-foreground">
                            จำนวน: <span className="font-bold text-slate-800 dark:text-foreground">{data.value}</span> คน
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend
                  layout="vertical"
                  align="right"
                  verticalAlign="middle"
                  iconType="circle"
                  iconSize={10}
                  formatter={(value) => <span className="text-sm font-medium text-foreground ml-2">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ═══════════ RECENT STUDENTS TABLE — Glassmorphism Card ═══════════ */}
      <div
        style={{ animationDelay: '420ms' }}
        className="bg-white/60 dark:bg-slate-950/45 backdrop-blur-2xl rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.08)] hover:shadow-xl transition-all duration-300 overflow-hidden animate-in fade-in slide-in-from-bottom-3 fill-mode-both "
      >
        <div className="p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-primary/10 dark:bg-primary/20 border border-primary/25 dark:border-primary/30 flex items-center justify-center shadow-xs ring-2 ring-primary/5">
              <IconMenuStudents className="text-primary" size={19} active />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-foreground">นักศึกษาที่ลงทะเบียนล่าสุด</h3>
              <p className="text-[11px] text-slate-500 dark:text-muted-foreground">แสดง 5 รายการล่าสุด</p>
            </div>
          </div>
          <button
            onClick={fetchDashboardData}
            disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border border-slate-300/80 dark:border-border rounded-xl hover:bg-slate-100 dark:hover:bg-muted transition-all active:scale-[0.98] disabled:opacity-50 text-slate-700 dark:text-foreground shadow-xs"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            {loading ? 'โหลด...' : 'รีเฟรช'}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-t border-b border-slate-200/80 dark:border-border/60 bg-slate-50/60 dark:bg-white/[0.02]">
                <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-500 dark:text-muted-foreground uppercase tracking-wider">รหัส</th>
                <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-500 dark:text-muted-foreground uppercase tracking-wider">ชื่อ-สกุล</th>
                <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-500 dark:text-muted-foreground uppercase tracking-wider">สาขาวิชา</th>
                <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-500 dark:text-muted-foreground uppercase tracking-wider">วันที่</th>
                <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-500 dark:text-muted-foreground uppercase tracking-wider">สถานะ</th>
              </tr>
            </thead>
            <tbody>
              {recentStudents.map((student, index) => (
                <tr key={index} className="border-t border-slate-100 dark:border-border/40 hover:bg-primary/[0.03] dark:hover:bg-muted/40 transition-colors">
                  <td className="px-5 py-3.5 text-sm font-mono font-medium text-foreground">{student.id}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-primary/10 dark:bg-primary/20 border border-primary/25 flex items-center justify-center text-primary text-xs font-bold shadow-xs">
                        {student.name.charAt(0)}
                      </div>
                      <span className="text-sm font-medium text-slate-800 dark:text-foreground">{student.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-sm text-muted-foreground">{student.major}</td>
                  <td className="px-5 py-3.5 text-sm text-muted-foreground">{student.date}</td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold ${student.status === 'approved'
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                      }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${student.status === 'approved' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                      {student.status === 'approved' ? 'อนุมัติแล้ว' : 'รอตรวจสอบ'}
                    </span>
                  </td>
                </tr>
              ))}
              {recentStudents.length === 0 && !loading && (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-sm text-muted-foreground">
                    ยังไม่มีข้อมูลนักศึกษา
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

      {/* Expand Chart Modal */}
      <Dialog open={expandChartOpen} onOpenChange={setExpandChartOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <BarChart3 className="text-primary" size={16} />
              </div>
              นักศึกษาแยกตามสาขา
            </DialogTitle>
          </DialogHeader>
          <div className="py-4 max-h-[70vh] overflow-y-auto">
            <ResponsiveContainer width="100%" height={Math.max(450, barChartData.length * 45)}>
              <BarChart data={barChartData} layout="vertical" margin={{ left: 30 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="hsl(var(--border))" opacity={0.4} />
                <XAxis type="number" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis
                  dataKey="name"
                  type="category"
                  tick={{ fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={250}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-popover text-popover-foreground p-3 rounded-xl shadow-xl border border-border backdrop-blur-lg ">
                          <p className="font-semibold">{label}</p>
                          <p className="text-sm text-primary font-bold mt-0.5">
                            จำนวน: {payload[0].value} คน
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar
                  dataKey="value"
                  fill="url(#barGradient)"
                  radius={[0, 6, 6, 0]}
                  animationDuration={800}
                  animationEasing="ease-out"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </DialogContent>
      </Dialog>

      {/* ═══════════ APP RELEASE PUBLISHER MODAL (.exe / .apk) ═══════════ */}
      <Dialog open={releaseModalOpen} onOpenChange={setReleaseModalOpen}>
        <DialogContent className="bg-card/95 backdrop-blur-2xl border-border/60 rounded-3xl max-w-lg shadow-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5 text-lg">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#8b0000] to-amber-500 flex items-center justify-center text-white shadow-md">
                <Sparkles size={18} />
              </div>
              <div>
                <span>ประกาศอัปเดตแอป (PC / Android)</span>
                <p className="text-xs font-normal text-muted-foreground mt-0.5">
                  เวอร์ชันปัจจุบันในระบบ v{APP_VERSION} — ใช้แจ้งเตือนผู้ใช้ที่ติดตั้ง .exe และ .apk
                </p>
              </div>
            </DialogTitle>
          </DialogHeader>

          {loadingReleaseInfo ? (
            <div className="py-10 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <RefreshCw size={16} className="animate-spin" />
              <span>กำลังโหลดข้อมูลเวอร์ชันล่าสุด...</span>
            </div>
          ) : (
            <form onSubmit={handlePublishRelease} className="space-y-4 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    เลขเวอร์ชันใหม่ (x.y.z) *
                  </label>
                  <input
                    type="text"
                    required
                    value={releaseVersion}
                    onChange={(e) => setReleaseVersion(e.target.value)}
                    placeholder="เช่น 1.0.1"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background/80 border border-border text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/40 "
                  />
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2.5 cursor-pointer select-none px-3 py-2.5 rounded-xl bg-muted/50 border border-border/60 w-full">
                    <input
                      type="checkbox"
                      checked={releaseForceUpdate}
                      onChange={(e) => setReleaseForceUpdate(e.target.checked)}
                      className="rounded border-border text-primary focus:ring-primary "
                    />
                    <span className="text-xs font-medium text-foreground">
                      บังคับให้อัปเดต (ซ่อนปุ่มภายหลัง)
                    </span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  รายละเอียดการอัปเดต (Release Notes)
                </label>
                <textarea
                  rows={3}
                  value={releaseNotes}
                  onChange={(e) => setReleaseNotes(e.target.value)}
                  placeholder="- เพิ่มระบบแจ้งเตือนเวอร์ชันใหม่&#10;- ปรับปรุงความเร็วและแก้ไขบั๊ก"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-background/80 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none "
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground mb-1.5">
                  <Monitor size={13} className="text-primary" />
                  ลิงก์ดาวน์โหลด Windows (.exe)
                </label>
                <input
                  type="url"
                  value={releaseWindowsUrl}
                  onChange={(e) => setReleaseWindowsUrl(e.target.value)}
                  placeholder="https://.../P-BAC-Setup-1.0.1.exe"
                  className="w-full px-3.5 py-2 rounded-xl bg-background/80 border border-border text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/40 "
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground mb-1.5">
                  <Smartphone size={13} className="text-emerald-600" />
                  ลิงก์ดาวน์โหลด Android (.apk)
                </label>
                <input
                  type="url"
                  value={releaseAndroidUrl}
                  onChange={(e) => setReleaseAndroidUrl(e.target.value)}
                  placeholder="https://.../P-BAC-1.0.1.apk"
                  className="w-full px-3.5 py-2 rounded-xl bg-background/80 border border-border text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/40 "
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/50">
                <button
                  type="button"
                  onClick={() => setReleaseModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-border text-xs font-medium text-muted-foreground hover:bg-muted transition-colors"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={publishingRelease}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#8b0000] to-amber-500 text-white text-xs font-semibold shadow-md hover:opacity-95 disabled:opacity-60 transition-all"
                >
                  <UploadCloud size={14} />
                  <span>{publishingRelease ? 'กำลังเผยแพร่...' : 'บันทึกและแจ้งเตือนแอป'}</span>
                </button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminDashboard;
