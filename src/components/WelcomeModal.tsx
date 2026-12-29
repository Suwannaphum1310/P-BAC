import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowRight, Check, MapPin, X } from 'lucide-react';
import logo from '@/assets/logo.png';
import { useLanguage } from '@/hooks/useLanguage';
import { stripBase, withBase } from '@/utils/basePath';

const STORAGE_KEY = 'pbac_welcome_dismissed';
const WELCOME_MARK_SIZE = 'size-24 sm:size-32 lg:size-36';

const EXCLUDED_PREFIXES = [
  '/login',
  '/force-change-password',
  '/student-login',
  '/student-register',
  '/signup',
  '/dashboard',
  '/teacher',
  '/student',
  '/profile',
];

function isExcludedPath(pathname: string): boolean {
  return EXCLUDED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

const WelcomeModal: React.FC = () => {
  const { pathname } = useLocation();
  const { lang } = useLanguage();

  const dismissedThisSessionRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);

  const [isVisible, setIsVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (isExcludedPath(stripBase(window.location.pathname))) return false;
    try {
      return window.localStorage.getItem(STORAGE_KEY) !== 'true';
    } catch {
      return true;
    }
  });
  const [hasEntered, setHasEntered] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  // เปิดการ์ดต้อนรับหลังจาก mount เล็กน้อย
  useEffect(() => {
    if (!isVisible) {
      setHasEntered(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setHasEntered(true);
    }, 28);
    return () => window.clearTimeout(timer);
  }, [isVisible]);

  // Keep excluded routes suppressed without reopening during normal navigation
  useEffect(() => {
    if (isExcludedPath(pathname)) {
      setIsVisible(false);
      setIsClosing(false);
      return;
    }
    if (!dismissedThisSessionRef.current && !isVisible) {
      try {
        if (window.localStorage.getItem(STORAGE_KEY) !== 'true') {
          setIsVisible(true);
        }
      } catch {
        setIsVisible(true);
      }
    }
  }, [pathname, isVisible]);

  // Lock background scroll while modal sits forward in front of the page
  useEffect(() => {
    if (!isVisible) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isVisible]);

  // Clear pending close animation timeout on unmount
  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const handleClose = useCallback(() => {
    if (isClosing || !isVisible) return;
    dismissedThisSessionRef.current = true;

    try {
      if (dontShowAgain) {
        window.localStorage.setItem(STORAGE_KEY, 'true');
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage access errors in private contexts
    }

    setIsClosing(true);
    setHasEntered(false);

    closeTimerRef.current = window.setTimeout(() => {
      setIsVisible(false);
      setIsClosing(false);
    }, 380);
  }, [dontShowAgain, isClosing, isVisible]);

  // Support Escape key dismissal
  useEffect(() => {
    if (!isVisible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isVisible, handleClose]);

  if (!isVisible) return null;

  const isOpenVisual = hasEntered && !isClosing;

  return (
    <div
      style={{
        transitionDuration: '380ms',
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className={`welcome-overlay fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-8 lg:p-10 transition-all ${
        isOpenVisual
          ? 'bg-slate-950/25 dark:bg-black/35 backdrop-blur-sm opacity-100'
          : 'bg-slate-950/0 dark:bg-black/0 opacity-0 pointer-events-none'
      }`}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pbac-welcome-title"
    >
      {/* กล่องต้อนรับ */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          transitionDuration: '420ms',
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className={`relative w-full max-w-[1040px] md:min-h-[min(78vh,620px)] max-h-[92vh] overflow-y-auto flex flex-col rounded-[2.25rem] glass-surface glass-readable transition-all ${
          isOpenVisual
            ? 'opacity-100 scale-100 translate-y-0'
            : isClosing
            ? 'opacity-0 scale-[0.94] translate-y-4'
            : 'opacity-0 scale-[0.88] translate-y-6'
        }`}
      >

        {/* Normal Circular Close Button (X) */}
        <button
          type="button"
          onClick={handleClose}
          aria-label={lang === 'th' ? 'ปิดหน้าต่างต้อนรับ' : 'Close welcome popup'}
          className="absolute top-5 right-5 sm:top-6 sm:right-6 z-20 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-slate-700 dark:text-slate-200 transition-all duration-200 hover:scale-105 active:scale-95"
        >
          <X className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.2]" />
        </button>

        {/* Card Content */}
        <div className="relative my-auto shrink-0 px-6 py-9 max-[383px]:pt-14 sm:px-12 sm:py-11 lg:px-16 lg:py-12 flex flex-col items-center text-center">
          {/* โลโก้วิทยาลัยและมาสคอต P-BAC */}
          <div className="relative flex items-center justify-center gap-3 min-[360px]:gap-5 sm:gap-8 lg:gap-10 mb-6 sm:mb-7">
            {/* โลโก้วิทยาลัย */}
            <div className="relative shrink-0 p-2">
              <div
                className="absolute inset-1.5 rounded-full border border-[#F29F24]/50 dark:border-[#F29F24]/45"
                aria-hidden="true"
              />
              <div className={`relative ${WELCOME_MARK_SIZE} rounded-full bg-white p-1.5 shadow-[0_12px_30px_-6px_rgba(204,164,59,0.35)] ring-2 ring-[#F29F24]/35 flex items-center justify-center overflow-hidden`}>
                <img
                  src={logo}
                  alt="P-BAC College Logo"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = withBase('/logo.png');
                  }}
                  className="h-full w-full object-contain rounded-full"
                />
              </div>
            </div>

            {/* มาสคอต P-BAC */}
            <img
              src={withBase('/images/pbac-mascot.png')}
              alt="มาสคอตหมีวิทยาลัยเทคโนโลยีภูเวียงบัณฑิต P-BAC"
              draggable={false}
              className={`${WELCOME_MARK_SIZE} m-2 shrink-0 object-contain pointer-events-none select-none animate-welcome-float`}
            />
          </div>

          {/* ชื่อวิทยาลัย */}
          <h2
            id="pbac-welcome-title"
            className="font-['Noto_Sans_Thai'] text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-wider leading-[1.6] pb-1 mb-4 sm:mb-5 bg-gradient-to-r from-[#8b0000] via-[#92400e] to-[#854c08] dark:from-[#F29F24] dark:via-[#EAB308] dark:to-[#FFD166] bg-clip-text text-transparent drop-shadow-sm"
          >
            {lang === 'th'
              ? 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต'
              : 'Phuwiang Bundit Technological College'}
          </h2>

          {/* ข้อมูลระดับชั้นและพื้นที่วิทยาลัย */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 mb-3.5 sm:mb-4">
            <span className="text-base sm:text-lg font-black tracking-widest text-secondary">
              P-BAC
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#F29F24]" />
            <span className="text-sm sm:text-base font-bold text-secondary">
              {lang === 'th' ? 'ปวช. · ปวส. · ภูเวียง ขอนแก่น' : 'Cert. & Diploma · Phuwiang, Khon Kaen'}
            </span>
          </div>

          {/* ข้อมูลหลักสูตร ข่าวสาร และบริการนักศึกษา */}
          <p className="text-xs sm:text-sm lg:text-base leading-relaxed text-slate-800 dark:text-slate-100/90 max-w-xl mb-5 sm:mb-6 font-medium">
            {lang === 'th'
              ? 'หลักสูตร ปวช. และ ปวส. ข่าวสารวิทยาลัย การรับสมัครออนไลน์ และบริการนักศึกษา'
              : 'Cert. and Diploma programs, college news, online admissions, and student services.'}
          </p>

          {/* ที่อยู่วิทยาลัย */}
          <div className="flex items-center justify-center mb-6 sm:mb-7">
            <span className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 sm:px-5 sm:py-2 text-xs sm:text-[13px] font-medium text-slate-700 dark:text-slate-100 leading-snug">
              <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-secondary" />
              <span>
                {lang === 'th'
                  ? 'บ้านหนองหญ้าปล้อง ต.ภูเวียง อ.ภูเวียง จ.ขอนแก่น 40150'
                  : 'Nong Ya Plong, Phu Wiang, Khon Kaen 40150'}
              </span>
            </span>
          </div>

          {/* ปุ่มเข้าสู่เว็บไซต์ */}
          <button
            type="button"
            onClick={handleClose}
            className="group relative w-full max-w-md overflow-hidden rounded-2xl bg-[#8b0000] dark:bg-white px-6 py-3.5 sm:py-4 text-sm sm:text-base font-bold text-white dark:text-black shadow-[0_14px_30px_-8px_rgba(0,0,0,0.4)] transition-all duration-200 hover:bg-[#6b0000] dark:hover:bg-slate-100 active:scale-[0.985] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F29F24] focus-visible:ring-offset-2"
          >
            <span className="relative flex items-center justify-center gap-2">
              <span>{lang === 'th' ? 'เข้าสู่เว็บไซต์ P-BAC' : 'Explore P-BAC Website'}</span>
              <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </span>
          </button>

          {/* ตัวเลือกไม่แสดงหน้าต่างนี้อีก */}
          <label className="mt-4 sm:mt-5 inline-flex items-center gap-2.5 cursor-pointer select-none group">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={`flex h-5 w-5 items-center justify-center rounded-md border transition-all duration-200 ${
                dontShowAgain
                  ? 'border-[#F29F24] bg-gradient-to-br from-[#FFD166] to-[#F29F24] text-slate-950 shadow-sm scale-105'
                  : 'border-slate-500 dark:border-white/60 bg-white/10 group-hover:border-[#F29F24]/70'
              }`}
            >
              {dontShowAgain && <Check className="h-3.5 w-3.5 stroke-[3]" />}
            </span>
            <span className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 group-hover:text-slate-950 dark:group-hover:text-white transition-colors">
              {lang === 'th'
                ? 'ไม่ต้องแสดงหน้าต่างนี้อีก'
                : "Don't show this again"}
            </span>
          </label>
        </div>
      </div>
    </div>
  );
};

export default WelcomeModal;

