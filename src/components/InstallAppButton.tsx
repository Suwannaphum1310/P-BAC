import { useState } from 'react';
import { ArrowRight, Download, Monitor, Smartphone, Share, MoreVertical, PlusSquare, CheckCircle2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { toast } from 'sonner';
import logo from '@/assets/logo.png';

interface InstallAppButtonProps {
  variant?: 'topbar' | 'portal' | 'menu';
  className?: string;
  label?: string;
  description?: string;
  onAction?: () => void;
}

const InstallAppButton = ({
  variant = 'topbar',
  className = '',
  label,
  description,
  onAction,
}: InstallAppButtonProps) => {
  const { isInstalled, canPromptNatively, platform, promptInstall } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  // Never show install prompt when already running inside installed PC/Android app
  if (isInstalled) return null;

  const handleClick = async () => {
    if (onAction) onAction();

    if (canPromptNatively) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        toast.success('ติดตั้งแอป P-BAC สำเร็จ สามารถเปิดใช้งานจากหน้าจอหลักหรือ Desktop ได้ทันที');
        return;
      }
      if (outcome === 'dismissed') {
        return;
      }
    }

    setGuideOpen(true);
  };

  const buttonNode = (() => {
    if (variant === 'portal') {
      return (
        <button
          type="button"
          onClick={handleClick}
          title="ติดตั้งเป็นแอปบน PC และ Android"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary dark:text-gold-300 dark:bg-gold-500/10 dark:hover:bg-gold-500/20 border border-primary/20 dark:border-gold-500/30 text-xs font-semibold transition-all cursor-pointer shrink-0 ${className}`}
        >
          <Download size={14} />
          <span className="hidden sm:inline">{label || 'ติดตั้งแอป'}</span>
        </button>
      );
    }

    if (variant === 'menu') {
      return (
        <div className="overflow-hidden rounded-2xl glass-surface-subtle p-1">
          <button
            type="button"
            onClick={handleClick}
            title="ติดตั้งแอป P-BAC ลงบน PC และ Android"
            className={`group flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-white dark:hover:bg-white/10 cursor-pointer ${className}`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-slate-600 shadow-2xs dark:bg-white/10 dark:text-slate-300">
              <Download size={16} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold leading-snug text-slate-800 dark:text-slate-100">
                {label || 'ติดตั้งแอป P-BAC (Android / PC)'}
              </span>
              <span className="mt-0.5 block truncate text-[10px] text-slate-400 dark:text-slate-400">
                {description || 'เปิดใช้งานเต็มหน้าจอและอัปเดตอัตโนมัติ'}
              </span>
            </span>
            <ArrowRight size={14} className="shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 dark:text-slate-600" />
          </button>
        </div>
      );
    }

    // Default 'topbar' pill inside Header dark top bar
    return (
      <button
        type="button"
        onClick={handleClick}
        title="ติดตั้งแอป P-BAC ลงบน PC และ Android"
        className={`flex items-center gap-1.5 px-2.5 py-1 sm:py-1.5 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-400/30 text-xs font-bold transition-all cursor-pointer shrink-0 ${className}`}
      >
        <Download size={13} />
        <span className="hidden sm:inline">{label || 'ติดตั้งแอป'}</span>
      </button>
    );
  })();

  return (
    <>
      {buttonNode}

      <Dialog open={guideOpen} onOpenChange={setGuideOpen}>
        <DialogContent className="sm:max-w-md text-left">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-12 h-12 rounded-2xl bg-[#0B132B] border border-white/10 p-1.5 flex items-center justify-center shrink-0 shadow-md">
                <img src={logo} alt="P-BAC" className="w-full h-full object-contain" />
              </div>
              <div>
                <DialogTitle className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  ติดตั้งแอป P-BAC (PC &amp; Android)
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
                  เปิดใช้งานแบบเต็มหน้าจอ ไม่มีแถบเบราว์เซอร์ และอัปเดตอัตโนมัติ
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-1">
            {platform === 'ios' ? (
              <div className="p-3.5 rounded-xl space-y-2">
                <p className="font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                  <Smartphone size={16} className="text-primary" />
                  สำหรับ iPhone / iPad (Safari)
                </p>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li className="flex items-center gap-1.5">
                    <span>1. แตะปุ่มแชร์</span> <Share size={14} className="inline text-blue-500" /> <span>ที่แถบด้านล่างของ Safari</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span>2. เลือก</span> <PlusSquare size={14} className="inline text-emerald-500" /> <strong>&quot;เพิ่มไปยังหน้าจอโฮม&quot; (Add to Home Screen)</strong>
                  </li>
                </ol>
              </div>
            ) : (
              <>
                <div className="p-3.5 rounded-xl space-y-2">
                  <p className="font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                    <Smartphone size={16} className="text-emerald-600 dark:text-emerald-400" />
                    สำหรับมือถือ Android (Chrome / Edge)
                  </p>
                  <ol className="list-decimal list-inside space-y-1 text-xs leading-relaxed">
                    <li className="flex items-center gap-1.5 flex-wrap">
                      <span>1. กดปุ่มเมนู</span> <MoreVertical size={14} className="inline" /> <span>มุมขวาบนของ Chrome</span>
                    </li>
                    <li>
                      2. เลือก <strong>&quot;เพิ่มลงในหน้าจอหลัก&quot;</strong> หรือ <strong>&quot;ติดตั้งแอป&quot; (Install App)</strong>
                    </li>
                  </ol>
                </div>

                <div className="p-3.5 rounded-xl space-y-2">
                  <p className="font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                    <Monitor size={16} className="text-blue-600 dark:text-blue-400" />
                    สำหรับคอมพิวเตอร์ PC (Chrome / Microsoft Edge)
                  </p>
                  <ol className="list-decimal list-inside space-y-1 text-xs leading-relaxed">
                    <li>1. มองหาไอคอน <strong>ติดตั้ง (Install / รูปคอมพิวเตอร์มีลูกศร)</strong> ที่มุมขวาของช่อง URL</li>
                    <li>2. หรือกดเมนู ⋮ มุมขวาบน → <strong>บันทึกและแชร์ / แอป → ติดตั้ง P-BAC</strong></li>
                  </ol>
                </div>
              </>
            )}

            <div className="flex items-start gap-2 text-[11px] text-slate-300 p-2.5 rounded-lg">
              <CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />
              <span>
                หมายเหตุ: ระบบติดตั้งแอปอัตโนมัติรองรับเมื่อเปิดผ่าน <strong>HTTPS</strong> (เว็บไซต์จริง) หรือ <strong>localhost</strong> บน PC
              </span>
            </div>
          </div>

          <div className="flex justify-end mt-2">
            <Button type="button" variant="secondary" onClick={() => setGuideOpen(false)}>
              เข้าใจแล้ว
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default InstallAppButton;

