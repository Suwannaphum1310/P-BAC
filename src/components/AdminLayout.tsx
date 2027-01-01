import { useStaff } from './StaffBoundary';
import { canVisit, dutyLabels, hasDuty, levelLabels } from '@/utils/staffAccess';
import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  ChevronLeft,
  ChevronDown,
  X,
} from 'lucide-react';
import {
  IconMenuDashboard,
  IconMenuNews,
  IconMenuDocuments,
  IconMenuApplications,
  IconMenuStudents,
  IconMenuAttendance,
  IconMenuGrades,
  IconMenuSchedule,
  IconMenuCalendar,
  IconMenuActivity,
  IconMenuSubjects,
  IconMenuCommittees,
  IconMenuRooms,
  IconMenuUserRoles,
  IconMenuHome,
  IconMenuLogout,
} from '@/components/icons/PbacIcons';
import logo from '@/assets/logo.png';
import { withBase } from '@/utils/basePath';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import ThemeToggle from '@/components/ThemeToggle';
import NotificationBell from '@/components/NotificationBell';
import InstallAppButton from '@/components/InstallAppButton';
import { useEntranceAnimation, resetEntranceAnimation } from '@/hooks/useEntranceAnimation';

interface AdminLayoutProps {
  children: React.ReactNode;
  title?: string;
  home?: boolean;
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

const AdminLayout = ({ children, title, home }: AdminLayoutProps) => {
  // Synchronous initialization avoids layout shifts on page switch
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(getInitialSidebarOpen);
  const [isMobile, setIsMobile] = useState<boolean>(getInitialIsMobile);
  const isFirstEntrance = useEntranceAnimation('admin');

  const location = useLocation();
  const navigate = useNavigate();
  const { profile, role, signOut } = useAuth();
  const access = useStaff();

  // Resize listener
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
        { icon: IconMenuDashboard, label: 'แดชบอร์ด', href: '/dashboard' },
      ],
    },
    {
      id: 'news_and_events',
      label: 'ข่าวสารและกิจกรรม',
      items: [
        { icon: IconMenuNews, label: 'ข่าวประชาสัมพันธ์', href: '/dashboard/news' },
        { icon: IconMenuActivity, label: 'สไลด์หน้าแรก', href: '/dashboard/hero-slides' },
        { icon: IconMenuCalendar, label: 'ปฏิทินกิจกรรม', href: '/dashboard/calendar' },
      ],
    },
    {
      id: 'admissions',
      label: 'การรับสมัครและเอกสาร',
      items: [
        { icon: IconMenuApplications, label: 'จัดการใบสมัคร', href: '/dashboard/applications' },
        { icon: IconMenuDocuments, label: 'เอกสารและคู่มือ', href: '/dashboard/documents' },
      ],
    },
    {
      id: 'academic',
      label: 'ทะเบียนและวิชาการ',
      items: [
        { icon: IconMenuStudents, label: 'ข้อมูลนักศึกษา', href: '/dashboard/students' },
        { icon: IconMenuAttendance, label: 'เช็คชื่อ', href: '/dashboard/attendance' },
        { icon: IconMenuGrades, label: 'จัดการเกรด', href: '/dashboard/grades' },
        { icon: IconMenuSchedule, label: 'เตรียมเปิดภาคเรียน', href: '/dashboard/term' },
        { icon: IconMenuSchedule, label: hasDuty(access, 'academic') ? 'ตารางเรียน' : 'ตารางสอนของฉัน', href: '/dashboard/schedule' },
        { icon: IconMenuSubjects, label: 'จัดการวิชา', href: '/dashboard/subjects' },
        { icon: IconMenuSubjects, label: 'หลักสูตรที่เปิดสอน', href: '/dashboard/programs' },
      ],
    },
    {
      id: 'management',
      label: 'บุคลากร อาคาร และสิทธิ์',
      items: [
        { icon: IconMenuCommittees, label: 'อาจารย์และคณะกรรมการ', href: '/dashboard/teachers' },
        { icon: IconMenuRooms, label: 'จัดการห้องเรียน', href: '/dashboard/rooms' },
        { icon: IconMenuUserRoles, label: access.level === 'super_admin' ? 'บัญชีอาจารย์และสิทธิ์' : 'บัญชีครู', href: '/dashboard/user-roles' },
      ],
    },
  ];

  const visibleMenuGroups = menuGroups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => canVisit(access, item.href)
      ),
    }))
    .filter((group) => group.items.length > 0);

  const handleLogout = async () => {
    resetEntranceAnimation();
    await signOut();
    toast.success('ออกจากระบบสำเร็จ');
    navigate('/');
  };

  const isActive = (href: string) => {
    if (href === '/dashboard') {
      return location.pathname === '/dashboard';
    }
    return location.pathname.startsWith(href);
  };

  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      const cleanedFirst = parts[0].replace(/^(อาจารย์|ผศ\.ดร\.|รศ\.ดร\.|ดร\.|อ\.)/, '').trim() || parts[0];
      return `${cleanedFirst.charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
    }
    return name.trim().substring(0, 2).toUpperCase() || 'A';
  };

  const displayName = profile?.full_name || (role === 'admin' ? 'ผู้ดูแลระบบ' : 'อาจารย์ผู้สอน');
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
        className={`bg-card border-r border-border text-slate-800 dark:text-white flex flex-col fixed top-0 bottom-0 left-0 z-40 select-none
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
                <span className="text-[10px] text-muted-foreground font-semibold tracking-wider uppercase">
                  Staff Portal
                </span>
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
            return visibleMenuGroups.map((group, groupIndex) => (
              <div key={group.id}>
                {(sidebarOpen || isMobile) ? (
                  <div
                    className={`px-3 mb-1.5 flex items-center gap-2 ${isFirstEntrance ? 'animate-in fade-in duration-300' : ''}`}
                  >
                    <span className="text-[11px] sm:text-[10px] font-bold text-slate-600 dark:text-slate-300 tracking-wider uppercase whitespace-nowrap">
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
                              ? 'bg-primary/15 dark:bg-primary/25 backdrop-blur-md text-primary dark:text-white font-semibold border-primary/30 dark:border-primary/40 shadow-sm shadow-primary/15'
                              : 'border-transparent text-slate-700 dark:text-slate-200 hover:bg-white/60 dark:hover:bg-white/[0.07] hover:text-slate-900 dark:hover:text-white hover:translate-x-0.5'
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
                              ? 'bg-primary text-white shadow-sm shadow-primary/25 ring-1 ring-white/10 scale-105'
                              : 'text-slate-600 dark:text-slate-300 group-hover:text-primary dark:group-hover:text-white group-hover:scale-105'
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
            className={`group flex items-center gap-3 px-3 py-2.5 sm:py-2 min-h-[44px] rounded-xl border border-transparent text-slate-700 dark:text-slate-200 hover:bg-white/60 dark:hover:bg-white/[0.07] hover:text-slate-800 dark:hover:text-white/90 hover:translate-x-0.5 transition-all duration-200 ease-out w-full ${isFirstEntrance ? 'animate-in fade-in duration-300 delay-300 fill-mode-both' : ''}`}
          >
            <div className="flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg shrink-0 transition-transform duration-200 group-hover:scale-105">
              <IconMenuHome size={19} />
            </div>
            {(sidebarOpen || isMobile) && <span className="text-sm sm:text-[13px] font-medium truncate">กลับสู่หน้าหลัก</span>}
          </Link>
          <button
            onClick={handleLogout}
            className={`group flex items-center gap-3 px-3 py-2.5 sm:py-2 min-h-[44px] rounded-xl border border-transparent text-red-700 dark:text-red-300 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 hover:translate-x-0.5 transition-all duration-200 ease-out w-full text-left ${isFirstEntrance ? 'animate-in fade-in duration-300 delay-300 fill-mode-both' : ''}`}
          >
            <div className="flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg shrink-0 transition-transform duration-200 group-hover:scale-105">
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
              aria-label="Toggle navigation" aria-expanded={sidebarOpen}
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
              to="/profile"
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
                <p className="text-[10px] text-muted-foreground leading-tight">{levelLabels[access.level]}{profile?.position && ' · ' + profile.position}</p>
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
            {home && <div className="space-y-6">
              <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-red-950 text-white p-6 border border-white/10">
                <p className="text-xs font-semibold text-gold-300">P-BAC Staff Portal · {levelLabels[access.level]}</p>
                <h1 className="mt-2 text-2xl font-bold">{displayName}</h1>
                <p className="mt-2 text-sm text-slate-200">{['งานสอน', ...access.duties.map(d => dutyLabels[d])].join(' · ')}</p>
              </div>
              {visibleMenuGroups.filter(group => group.id !== 'overview').map(group => <section key={group.id}>
                <h2 className="mb-3 text-base font-bold">{group.label}</h2>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {group.items.map(({ href, icon: Icon, label }) => <Link key={href} to={href}
                    className="flex items-center gap-3 rounded-2xl border bg-card p-5 font-semibold hover:border-primary hover:text-primary dark:hover:text-amber-300">
                    <span className="text-primary dark:text-amber-300"><Icon size={22} /></span>{label}
                  </Link>)}
                </div>
              </section>)}
            </div>}
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
