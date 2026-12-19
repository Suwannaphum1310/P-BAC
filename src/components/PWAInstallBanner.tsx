import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Download, X, MonitorSmartphone } from 'lucide-react';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { toast } from 'sonner';
import logo from '@/assets/logo.png';

const DISMISS_STORAGE_KEY = 'pbac_pwa_banner_dismissed_at';
const DISMISS_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const PWAInstallBanner = () => {
  const location = useLocation();
  const { isInstalled, canPromptNatively, platform, promptInstall } = usePWAInstall();
  const [dismissed, setDismissed] = useState(true);

  // ห้ามแสดงในหน้าแอดมิน, อาจารย์, นักศึกษา, โปรไฟล์ หรือระบบหลังบ้านเด็ดขาด
  // เพื่อไม่ให้ป๊อปอัปบังเมนู Sidebar ("กลับสู่หน้าหลัก" / "ออกจากระบบ") และรบกวนการทำงาน
  const isExcludedRoute =
    location.pathname.startsWith('/dashboard') ||
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/teacher') ||
    location.pathname.startsWith('/student') ||
    location.pathname.startsWith('/profile') ||
    location.pathname.startsWith('/login') ||
    location.pathname.startsWith('/student-login') ||
    location.pathname.startsWith('/student-register') ||
    location.pathname.startsWith('/auth') ||
    location.pathname.startsWith('/register');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DISMISS_STORAGE_KEY);
      if (!raw) {
        setDismissed(false);
        return;
      }
      const ts = Number(raw);
      setDismissed(Number.isFinite(ts) && Date.now() - ts < DISMISS_DURATION_MS);
    } catch {
      setDismissed(false);
    }
  }, []);

  if (isExcludedRoute || isInstalled || !canPromptNatively || dismissed) {
    return null;
  }

  const handleInstall = async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') {
      toast.success('กำลังติดตั้งแอป P-BAC ลงในอุปกรณ์ของคุณ');
      setDismissed(true);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // ignore storage quota errors
    }
  };

  return (
    <div className="fixed bottom-24 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-auto sm:max-w-sm z-40 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="rounded-2xl p-3.5 flex items-center gap-3 bg-[#0b132b]/55 backdrop-blur-lg border border-white/10 shadow-xl">
        <div className="w-11 h-11 rounded-xl bg-[#0B132B] border border-white/10 p-1.5 flex items-center justify-center shrink-0">
          <img src={logo} alt="P-BAC" className="w-full h-full object-contain" />
        </div>

        <div className="flex-1 min-w-0 text-left">
          <div className="flex items-center gap-1.5">
            <MonitorSmartphone size={13} className="text-emerald-500 shrink-0" />
            <p className="text-xs font-extrabold text-white truncate">
              ติดตั้งแอป P-BAC
            </p>
          </div>
          <p className="text-[11px] text-slate-300 truncate mt-0.5">
            {platform === 'android'
              ? 'ใช้งานบน Android ได้รวดเร็วเหมือนแอปจริง'
              : 'ติดตั้งลง PC / มือถือ เปิดใช้งานเต็มจอได้ทันที'}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#8b0000] hover:bg-[#6b0000] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
          >
            <Download size={13} />
            <span>ติดตั้ง</span>
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="ปิดแถบแนะนำติดตั้งแอป"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default PWAInstallBanner;

