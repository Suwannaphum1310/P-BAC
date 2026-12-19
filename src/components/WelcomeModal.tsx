import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowRight, Check, MapPin, X } from 'lucide-react';
import logo from '@/assets/logo.png';
import { useLanguage } from '@/hooks/useLanguage';
import { stripBase, withBase } from '@/utils/basePath';

const STORAGE_KEY = 'pbac_welcome_dismissed';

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

/**
 * มาสคอตนักศึกษาของวิทยาลัย ใช้สี maroon/gold จากโลโก้ P-BAC
 */
const PBACMascot: React.FC = () => {
  return (
    <div className="relative flex items-center justify-center w-28 h-28 sm:w-36 sm:h-36 lg:w-44 lg:h-44 select-none pointer-events-none">
      {/* Soft warm glow behind mascot */}
      <div
        className="absolute inset-2 rounded-full opacity-55 dark:opacity-40 blur-xl"
        style={{
          background:
            'radial-gradient(circle, rgba(242,159,36,0.45) 0%, rgba(122,14,18,0.22) 60%, transparent 100%)',
        }}
      />

      {/* Mascot character */}
      <svg
        viewBox="0 0 160 160"
        className="relative w-full h-full drop-shadow-[0_10px_18px_rgba(122,14,18,0.18)] dark:drop-shadow-[0_10px_20px_rgba(0,0,0,0.45)] animate-welcome-float"
        role="img"
        aria-label="P-BAC Welcome Mascot"
      >
        <defs>
          <linearGradient id="mascotFur" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFF4E4" />
            <stop offset="55%" stopColor="#FFE0BC" />
            <stop offset="100%" stopColor="#F5C38E" />
          </linearGradient>
          <linearGradient id="mascotBlazer" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#9B141A" />
            <stop offset="55%" stopColor="#7A0E12" />
            <stop offset="100%" stopColor="#58080B" />
          </linearGradient>
          <linearGradient id="mascotGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFD166" />
            <stop offset="55%" stopColor="#F29F24" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
          <linearGradient id="mascotCap" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8E1217" />
            <stop offset="100%" stopColor="#59090C" />
          </linearGradient>
        </defs>

        {/* Ground shadow ellipse */}
        <ellipse cx="80" cy="148" rx="34" ry="6" fill="rgba(122,14,18,0.12)" />

        {/* Tailored P-BAC Crimson Blazer / Uniform Torso */}
        <path
          d="M48 112 C48 97, 112 97, 112 112 L114 136 C114 141, 107 144, 80 144 C53 144, 46 141, 46 136 Z"
          fill="url(#mascotBlazer)"
        />
        {/* Crisp white inner shirt V-neck */}
        <path d="M68 101 L80 124 L92 101 Z" fill="#FFFFFF" />
        {/* Warm Amber Gold tie/collar accent */}
        <path d="M77 104 L83 104 L82 117 L80 121 L78 117 Z" fill="url(#mascotGold)" />
        {/* Tiny Golden Lotus lapel pin matching logo */}
        <circle cx="96" cy="117" r="4.5" fill="url(#mascotGold)" />
        <path
          d="M96 113.8 C97.2 115.6, 97.2 118.2, 96 119.8 C94.8 118.2, 94.8 115.6, 96 113.8 Z"
          fill="#7A0E12"
        />

        {/* Left Resting Arm & Paw with matching blazer sleeve */}
        <g>
          <path
            d="M52 112 C42 115, 37 123, 39 131"
            stroke="url(#mascotBlazer)"
            strokeWidth="14.5"
            strokeLinecap="round"
            fill="none"
          />
          <circle
            cx="40"
            cy="133"
            r="9.5"
            fill="url(#mascotFur)"
            stroke="#E5B17E"
            strokeWidth="1.5"
          />
          <ellipse cx="40" cy="133.5" rx="4" ry="3.2" fill="#FDA4AF" opacity="0.65" />
        </g>

        {/* Right arm & paw */}
        <g>
          <path
            d="M105 113 C118 108, 128 96, 130 84"
            stroke="url(#mascotBlazer)"
            strokeWidth="14.5"
            strokeLinecap="round"
            fill="none"
          />
          <circle
            cx="131"
            cy="81"
            r="10"
            fill="url(#mascotFur)"
            stroke="#E5B17E"
            strokeWidth="1.5"
          />
          {/* Cute inner pink paw pad */}
          <ellipse cx="131" cy="82" rx="4.2" ry="3.5" fill="#FDA4AF" opacity="0.7" />
        </g>

        {/* Ears */}
        <circle cx="48" cy="48" r="14" fill="url(#mascotFur)" stroke="#E5B17E" strokeWidth="1.5" />
        <circle cx="48" cy="48" r="7.5" fill="#F9B49B" opacity="0.75" />
        <circle cx="112" cy="48" r="14" fill="url(#mascotFur)" stroke="#E5B17E" strokeWidth="1.5" />
        <circle cx="112" cy="48" r="7.5" fill="#F9B49B" opacity="0.75" />

        {/* Chibi Rounded Head */}
        <rect
          x="39"
          y="39"
          width="82"
          height="69"
          rx="34"
          fill="url(#mascotFur)"
          stroke="#E5B17E"
          strokeWidth="1.5"
        />
        {/* Soft glossy highlight on forehead */}
        <ellipse
          cx="66"
          cy="50"
          rx="16"
          ry="6"
          transform="rotate(-12 66 50)"
          fill="#FFFFFF"
          opacity="0.45"
        />

        {/* Soft Snout */}
        <ellipse cx="80" cy="83" rx="18" ry="13" fill="#FFF9F2" />

        {/* Rosy Blush Cheeks */}
        <ellipse cx="52" cy="81" rx="8" ry="4.5" fill="#FB7185" opacity="0.38" />
        <ellipse cx="108" cy="81" rx="8" ry="4.5" fill="#FB7185" opacity="0.38" />

        {/* Glossy Blinking Eyes (selective blink animation) */}
        <g className="animate-welcome-blink">
          {/* Left eye */}
          <ellipse cx="62" cy="70" rx="6.2" ry="7.2" fill="#2A1815" />
          <circle cx="64.2" cy="67.5" r="2.3" fill="#FFFFFF" />
          <circle cx="60.5" cy="72.3" r="1.1" fill="#FFFFFF" opacity="0.85" />
          {/* Right eye */}
          <ellipse cx="98" cy="70" rx="6.2" ry="7.2" fill="#2A1815" />
          <circle cx="100.2" cy="67.5" r="2.3" fill="#FFFFFF" />
          <circle cx="96.5" cy="72.3" r="1.1" fill="#FFFFFF" opacity="0.85" />
        </g>

        {/* Cute Nose & Happy Smile */}
        <ellipse cx="80" cy="79" rx="4.4" ry="3.1" fill="#6D322B" />
        <path
          d="M73.5 85 C75.8 89, 78.6 88.8, 80 85.8 C81.4 88.8, 84.2 89, 86.5 85"
          fill="none"
          stroke="#6D322B"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* P-BAC Scholar Cap with Golden Tassel */}
        <g transform="rotate(-7 80 34)">
          {/* Cap base crown */}
          <path d="M58 34 L102 34 L99 45 C90 48, 70 48, 61 45 Z" fill="url(#mascotCap)" />
          {/* Cap diamond top */}
          <polygon
            points="80,17 116,30 80,41 44,30"
            fill="url(#mascotBlazer)"
            stroke="#F29F24"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Gold button center */}
          <circle cx="80" cy="29" r="3" fill="url(#mascotGold)" />
          {/* Gold tassel */}
          <path
            d="M80 29 C96 31, 108 35, 111 47"
            fill="none"
            stroke="#F29F24"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path d="M108 46 L114 46 L115.5 55 L106.5 55 Z" fill="url(#mascotGold)" />
        </g>
      </svg>
    </div>
  );
};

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
        className={`relative w-full max-w-[1040px] md:min-h-[min(78vh,620px)] max-h-[92vh] overflow-y-auto flex flex-col justify-center rounded-[2.25rem] bg-white/70 dark:bg-slate-900/50 backdrop-blur-2xl border border-white/60 dark:border-white/15 shadow-2xl transition-all ${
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
          className="absolute top-5 right-5 sm:top-6 sm:right-6 z-20 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-slate-200 transition-all duration-200 hover:scale-105 active:scale-95"
        >
          <X className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.2]" />
        </button>

        {/* Card Content */}
        <div className="relative px-6 py-9 sm:px-12 sm:py-11 lg:px-16 lg:py-12 flex flex-col items-center text-center">
          {/* โลโก้วิทยาลัยและมาสคอต P-BAC */}
          <div className="relative flex items-center justify-center gap-5 sm:gap-8 lg:gap-10 mb-6 sm:mb-7">
            {/* โลโก้วิทยาลัย */}
            <div className="relative flex items-center justify-center w-28 h-28 sm:w-36 sm:h-36 lg:w-40 lg:h-40 shrink-0">
              <div
                className="absolute inset-1.5 rounded-full border border-[#F29F24]/50 dark:border-[#F29F24]/45"
                aria-hidden="true"
              />
              <div className="relative h-24 w-24 sm:h-32 sm:w-32 lg:h-36 lg:w-36 rounded-full bg-white p-1.5 shadow-[0_12px_30px_-6px_rgba(204,164,59,0.35)] ring-2 ring-[#F29F24]/35 flex items-center justify-center overflow-hidden">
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
            <PBACMascot />
          </div>

          {/* ชื่อวิทยาลัย */}
          <h2
            id="pbac-welcome-title"
            className="font-['Noto_Sans_Thai'] text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-wider leading-[1.6] pb-1 mb-4 sm:mb-5 bg-gradient-to-r from-[#F29F24] via-[#EAB308] to-[#FFD166] bg-clip-text text-transparent drop-shadow-sm"
          >
            {lang === 'th'
              ? 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต'
              : 'Phuwiang Bundit Technological College'}
          </h2>

          {/* ข้อมูลระดับชั้นและพื้นที่วิทยาลัย */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 mb-3.5 sm:mb-4">
            <span className="text-base sm:text-lg font-black tracking-widest text-[#F29F24]">
              P-BAC
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#F29F24]" />
            <span className="text-sm sm:text-base font-bold text-[#B45309] dark:text-[#F29F24]">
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
            <span className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 sm:px-5 sm:py-2 text-xs sm:text-[13px] font-medium text-slate-100 leading-snug">
              <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-[#F29F24]" />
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
            className="group relative w-full max-w-md overflow-hidden rounded-2xl bg-white px-6 py-3.5 sm:py-4 text-sm sm:text-base font-bold text-black shadow-[0_14px_30px_-8px_rgba(0,0,0,0.4)] transition-all duration-200 hover:bg-slate-100 active:scale-[0.985] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F29F24] focus-visible:ring-offset-2"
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
                  ? 'border-[#F29F24] bg-gradient-to-br from-[#FFD166] to-[#F29F24] text-white shadow-sm scale-105'
                  : 'border-white/35 bg-white/10 group-hover:border-[#F29F24]/70'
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

