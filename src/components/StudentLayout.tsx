import { studentAuthService } from '@/services/studentAuthService';
import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  Menu,
  ChevronDown,
  X,
  Laptop
} from 'lucide-react';
import {
  IconMenuDashboard,
  IconMenuSchedule,
  IconMenuAttendance,
  IconMenuGrades,
  IconMenuDocuments,
  IconMenuHome,
  IconMenuLogout,
} from '@/components/icons/PbacIcons';
import logo from '@/assets/logo.png';
import { withBase } from '@/utils/basePath';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import ThemeToggle from '@/components/ThemeToggle';
import NotificationBell from '@/components/NotificationBell';
import InstallAppButton from '@/components/InstallAppButton';
import { useEntranceAnimation, resetEntranceAnimation } from '@/hooks/useEntranceAnimation';

interface StudentLayoutProps {
  children: React.ReactNode;
  title?: string;
}

const getInitialSidebarOpen = () => {
  if (typeof window === 'undefined') return true;
  if (window.innerWidth < 768) return false;
  const saved = localStorage.getItem('pbac_sidebar_collapsed');
  return saved !== 'true';
};

const getInitialIsMobile = () => {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 768;
};

const StudentLayout = ({ children, title }: StudentLayoutProps) => {
  // Synchronous initialization prevents flash of collapsed state and layout shifts
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(getInitialSidebarOpen);
  const [isMobile, setIsMobile] = useState<boolean>(getInitialIsMobile);
  const isFirstEntrance = useEntranceAnimation('student');

  const navigate = useNavigate();
  const location = useLocation();
  const [supportUntil] = useState(() => studentAuthService.getSavedSession()?.supportUntil);
  useEffect(() => {
    if (!supportUntil) return;
    const expire = () => {
      if (Date.now() >= supportUntil) window.location.replace(withBase('/student-login/'));
    };
    const timer = window.setTimeout(expire, Math.max(0, supportUntil - Date.now()) + 25);
    window.addEventListener('pageshow',expire);
    return () => { clearTimeout(timer); window.removeEventListener('pageshow',expire); };
  }, [supportUntil]);
  const { toast } = useToast();
  const { profile, user, signOut } = useAuth();
  const [studentName, setStudentName] = useState<string | null>(null);

  // Sync display name from AuthContext profile & instant updates from Profile page
  useEffect(() => {
    setStudentName(profile?.full_name || null);

    const handleNameUpdate = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.name) {
        setStudentName(detail.name);
      }
    };
    window.addEventListener('student-name-updated', handleNameUpdate);
    return () => window.removeEventListener('student-name-updated', handleNameUpdate);
  }, [user?.id, profile?.full_name]);

  // Window resize handler
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) {
        setSidebarOpen(false);
      } else {
        const saved = localStorage.getItem('pbac_sidebar_collapsed');
        setSidebarOpen(saved !== 'true');
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Close sidebar on route change for mobile only
  useEffect(() => {
    if (isMobile) {
      setSidebarOpen(false);
    }
  }, [location.pathname, isMobile]);

  // Lock body scroll when mobile sidebar is open
  useEffect(() => {
    if (isMobile && sidebarOpen) {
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
  }, [isMobile, sidebarOpen]);

  const toggleSidebar = () => {
    setSidebarOpen(prev => {
      const next = !prev;
      if (!isMobile) {
        localStorage.setItem('pbac_sidebar_collapsed', next ? 'false' : 'true');
      }
      return next;
    });
  };

  const menuGroups = [
    {
      id: 'overview',
      label: 'ภาพรวมระบบ',
      items: [
        { icon: IconMenuDashboard, label: 'แดชบอร์ด', href: '/student' },
      ],
    },
    {
      id: 'reg',
      label: 'ระบบงานทะเบียน',
      items: [
        { icon: IconMenuSchedule, label: 'ตารางเรียน', href: '/student/schedule' },
        { icon: IconMenuAttendance, label: 'ประวัติเข้าเรียน', href: '/student/attendance' },
        { icon: IconMenuGrades, label: 'ผลการเรียน', href: '/student/grades' },
      ],
    },
    {
      id: 'services',
      label: 'บริการและเอกสาร',
      items: [
        { icon: IconMenuDocuments, label: 'เอกสารและคู่มือ', href: '/student/documents' },
      ],
    },
  ];

  const handleLogout = async () => {
    resetEntranceAnimation();
    await signOut();
    toast({
      title: "ออกจากระบบสำเร็จ",
      description: "ขอบคุณที่ใช้บริการ",
    });
    navigate('/');
  };

  const isActive = (href: string) => location.pathname === href;

  const getInitials = (name: string) => {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return parts[0].charAt(0) + parts[1].charAt(0);
    }
    return name.substring(0, 2).toUpperCase();
  };

  const displayName = studentName || profile?.full_name || 'นักศึกษา';
  const initials = getInitials(displayName);

  return (
    <div className="min-h-screen flex bg-slate-100/75 dark:bg-muted/50 relative overflow-x-hidden selection:bg-primary/20">
      {/* Ambient decorative glowing orbs for glassmorphism in light mode */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-32 -right-32 w-[550px] h-[550px] bg-primary/10 rounded-full blur-[120px] opacity-75 dark:opacity-20 pointer-events-none" />
        <div className="absolute top-1/3 -left-32 w-[480px] h-[480px] bg-amber-400/15 rounded-full blur-[120px] opacity-60 dark:opacity-10 pointer-events-none" />
        <div className="absolute -bottom-32 right-1/4 w-[520px] h-[520px] bg-rose-400/10 rounded-full blur-[120px] opacity-50 dark:opacity-15 pointer-events-none" />
      </div>

      {/* Mobile Backdrop */}
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity duration-300"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ═══════════ SIDEBAR — Glassmorphic Frosted Glass Theme ═══════════ */}
      <aside
        className={`text-slate-800 dark:text-white flex flex-col fixed top-0 bottom-0 left-0 z-40 select-none
          ${isMobile
            ? `w-[82vw] max-w-[320px] h-[100dvh] max-h-[100dvh] overflow-hidden transition-transform duration-300 ease-out ${sidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`
            : `${sidebarOpen ? 'w-64' : 'w-[72px]'} transition-[width] duration-300 ease-out`
          }`}
      >
        {/* Subtle Frosted Glass Reflection */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-black/10 dark:from-white/[0.04] dark:via-transparent dark:to-transparent pointer-events-none" />

        {/* Sidebar Header */}
        <div className="relative z-10 px-4 h-16 flex items-center justify-between border-b border-slate-200/70 dark:border-white/10 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br from-primary/80 to-primary flex items-center justify-center shadow-lg shadow-primary/20 shrink-0 ${isFirstEntrance ? 'animate-in fade-in zoom-in-95 duration-300' : ''}`}>
              <img src={logo} alt="P-BAC" className="h-7 w-auto object-contain" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = withBase('/logo.png'); }} />
            </div>
            {(sidebarOpen || isMobile) && (
              <div className={`truncate ${isFirstEntrance ? 'animate-in fade-in slide-in-from-left-2 duration-300' : ''}`}>
                <span className="font-bold text-sm block leading-tight text-slate-800 dark:text-white tracking-tight">P-BAC</span>
                <span className="text-[10px] text-slate-400 dark:text-white/40 font-semibold tracking-wider uppercase">Student Portal</span>
              </div>
            )}
          </div>
          {isMobile && sidebarOpen && (
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-2 hover:bg-slate-100 dark:hover:bg-white/10 rounded-xl transition-colors text-slate-500 dark:text-white/60 active:scale-95"
              aria-label="Close sidebar"
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* Sidebar Menu */}
        <nav className="relative z-10 flex-1 px-3 py-3.5 overflow-y-auto overscroll-contain no-scrollbar overflow-x-hidden space-y-3.5">
          {(() => {
            let itemCounter = 0;
            return menuGroups.map((group, groupIndex) => (
              <div key={group.id}>
                {(sidebarOpen || isMobile) ? (
                  <div
                    className={`px-3 mb-1.5 flex items-center gap-2 ${isFirstEntrance ? 'animate-in fade-in duration-300' : ''}`}
                  >
                    <span className="text-[11px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-400/80 tracking-wider uppercase whitespace-nowrap">
                      {group.label}
                    </span>
                    <span className="h-px flex-1 bg-slate-200/70 dark:bg-white/[0.06]" />
                  </div>
                ) : (
                  groupIndex > 0 && (
                    <div className="mx-3 my-2 h-px bg-slate-200/80 dark:bg-white/[0.08]" />
                  )
                )}
                <ul className="space-y-1">
                  {group.items.map((item) => {
                    const active = isActive(item.href);
                    const currentDelay = ++itemCounter * 30;
                    return (
                      <li
                        key={item.href}
                        className={isFirstEntrance ? 'animate-in fade-in slide-in-from-left-2 duration-300 fill-mode-both' : ''}
                        style={isFirstEntrance ? { animationDelay: `${currentDelay}ms` } : undefined}
                      >
                        <Link
                          to={item.href}
                          title={!sidebarOpen && !isMobile ? `${group.label}: ${item.label}` : undefined}
                          className={`group relative flex items-center gap-3 px-3 py-2.5 sm:py-2 min-h-[44px] rounded-xl border transition-all duration-200 ease-out select-none
                            ${active
                              ? 'bg-primary/10 dark:bg-primary/20 text-primary dark:text-white font-medium border-primary/20 shadow-xs'
                              : 'border-transparent text-slate-600 dark:text-white/55 hover:bg-slate-100/80 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white/95 hover:translate-x-0.5'
                            }`}
                        >
                          {/* Active indicator bar */}
                          <span
                            className={`absolute left-0 top-2 bottom-2 w-1 rounded-r-full transition-all duration-200 ${active
                              ? 'bg-primary opacity-100 shadow-[0_0_8px_hsl(var(--primary)/0.6)]'
                              : 'opacity-0 -translate-x-1'
                              }`}
                          />

                          <div
                            className={`w-9 h-9 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg flex items-center justify-center shrink-0 transition-all duration-200 ${active
                              ? 'bg-primary text-white shadow-sm shadow-primary/25'
                              : 'text-slate-400 dark:text-white/40 group-hover:text-primary dark:group-hover:text-white'
                              }`}
                          >
                            <item.icon size={19} />
                          </div>

                          {(sidebarOpen || isMobile) && (
                            <span className={`text-sm sm:text-[13px] truncate font-medium ${active ? 'text-primary dark:text-white font-semibold' : ''}`}>
                              {item.label}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ));
          })()}
        </nav>

        {/* Sidebar Footer */}
        <div className="relative z-10 px-3 py-3 border-t border-slate-200/70 dark:border-white/10 space-y-1 shrink-0">
          <Link
            to="/"
            className={`group flex items-center gap-3 px-3 py-2.5 sm:py-2 min-h-[44px] rounded-xl border border-transparent text-slate-500 dark:text-white/40 hover:bg-slate-100/80 dark:hover:bg-white/[0.06] hover:text-slate-800 dark:hover:text-white/70 hover:translate-x-0.5 transition-all duration-200 ease-out w-full ${isFirstEntrance ? 'animate-in fade-in duration-300 delay-300 fill-mode-both' : ''}`}
          >
            <div className="flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg shrink-0 transition-colors duration-200">
              <IconMenuHome size={19} />
            </div>
            {(sidebarOpen || isMobile) && <span className="text-sm sm:text-[13px] font-medium truncate">กลับสู่หน้าหลัก</span>}
          </Link>
          <button
            onClick={handleLogout}
            className={`group flex items-center gap-3 px-3 py-2.5 sm:py-2 min-h-[44px] rounded-xl border border-transparent text-red-500/80 dark:text-red-400/60 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 hover:translate-x-0.5 transition-all duration-200 ease-out w-full text-left ${isFirstEntrance ? 'animate-in fade-in duration-300 delay-300 fill-mode-both' : ''}`}
          >
            <div className="flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg shrink-0 transition-colors duration-200">
              <IconMenuLogout size={19} />
            </div>
            {(sidebarOpen || isMobile) && <span className="text-sm sm:text-[13px] font-medium truncate">ออกจากระบบ</span>}
          </button>
        </div>
      </aside>

      {/* ═══════════ MAIN CONTENT ═══════════ */}
      <div
        className={`flex-1 flex flex-col min-h-screen min-w-0
          ${isMobile
            ? 'ml-0'
            : `${sidebarOpen ? 'ml-64' : 'ml-[72px]'} transition-[margin-left] duration-300 ease-out`
          }`}
      >
        {/* Header — Frosted Glassmorphism */}
        <header className="h-16 flex items-center justify-between px-4 md:px-6 sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={toggleSidebar}
              className="p-2 hover:bg-muted rounded-xl transition-colors text-muted-foreground hover:text-foreground shrink-0"
              aria-label="Toggle navigation"
            >
              {sidebarOpen && !isMobile ? <ChevronLeft size={20} /> : <Menu size={20} />}
            </button>
            {title && <h1 className="text-lg font-semibold truncate text-foreground">{title}</h1>}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <InstallAppButton variant="portal" />
            <ThemeToggle />
            <NotificationBell />
            <div className="w-px h-6 bg-border/60 mx-1 hidden sm:block" />
            <Link
              to={supportUntil ? '/student' : '/profile'}
              className="flex items-center gap-2.5 px-2 sm:px-3 py-1.5 rounded-xl hover:bg-muted/80 transition-all cursor-pointer group"
            >
              {profile?.avatar_url ? (
                <img
                  src={withBase(profile.avatar_url)}
                  alt={displayName}
                  className="w-8 h-8 rounded-xl object-cover ring-2 ring-border/50 group-hover:ring-primary/30 transition-all"
                />
              ) : (
                <div className="w-8 h-8 bg-gradient-to-br from-primary/80 to-primary rounded-xl flex items-center justify-center text-white text-xs font-bold ring-2 ring-primary/20 group-hover:ring-primary/40 transition-all shadow-sm">
                  {initials}
                </div>
              )}
              <div className="hidden sm:block min-w-0">
                <p className="text-sm font-medium truncate leading-tight text-foreground">{displayName}</p>
                <p className="text-[10px] text-muted-foreground leading-tight">นักศึกษา</p>
              </div>
              <ChevronDown size={14} className="text-muted-foreground hidden sm:block shrink-0" />
            </Link>
          </div>
        </header>

        {/* Page Content with smooth fade & slight translate-y transition */}
        <main className="flex-1 p-4 md:p-6 overflow-auto relative z-10 portal-frosted">
          <div
            key={location.pathname}
            className="animate-in fade-in-0 slide-in-from-bottom-1 duration-200 ease-out fill-mode-both"
          >
            {supportUntil && <aside className="mb-4 p-3 rounded-lg bg-amber-100 text-amber-950 text-sm font-medium">
              เจ้าหน้าที่กำลังดูแบบอ่านอย่างเดียว · สิ้นสุด {new Date(supportUntil).toLocaleTimeString('th-TH')}
              <button className="ml-3 underline" onClick={handleLogout}>จบการเข้าแทน</button>
            </aside>}
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default StudentLayout;
