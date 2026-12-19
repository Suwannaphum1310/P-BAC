import { useEffect, useState, useRef, useCallback } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import {
  Sparkles,
  Download,
  RefreshCw,
  Monitor,
  Smartphone,
  CheckCircle2,
  ArrowUpCircle,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  APP_VERSION,
  AppReleaseInfo,
  compareSemver,
  detectAppRuntime,
  fetchLatestReleaseInfo,
  getInstalledAppVersion,
} from '@/services/appUpdateService';
import { toast } from 'sonner';

const DISMISSED_VERSION_KEY = 'pbac_dismissed_update_version';
const CHECK_THROTTLE_MS = 10 * 60 * 1000; // 10 minutes between automatic foreground checks

const AppUpdateDialog = () => {
  const runtime = detectAppRuntime();
  const [open, setOpen] = useState(false);
  const [currentVersion, setCurrentVersion] = useState(APP_VERSION);
  const [release, setRelease] = useState<AppReleaseInfo | null>(null);

  // Electron native updater state
  const [nativeUpdateAvailable, setNativeUpdateAvailable] = useState(false);
  const [downloadingNative, setDownloadingNative] = useState(false);
  const [downloadPercent, setDownloadPercent] = useState(0);
  const [nativeDownloaded, setNativeDownloaded] = useState(false);

  const lastCheckedRef = useRef<number>(0);

  const runCheck = useCallback(async (manual = false) => {
    const now = Date.now();
    if (!manual && now - lastCheckedRef.current < CHECK_THROTTLE_MS) {
      return;
    }
    lastCheckedRef.current = now;

    if (manual && typeof window !== 'undefined' && window.electronAPI?.isElectron) {
      window.electronAPI.checkForUpdates().catch(() => {});
    }

    const installedVer = await getInstalledAppVersion();
    setCurrentVersion(installedVer);

    const latest = await fetchLatestReleaseInfo();
    if (!latest) {
      if (manual) {
        toast.info(`คุณกำลังใช้งานแอปเวอร์ชันล่าสุดแล้ว (v${installedVer})`);
      }
      return;
    }

    if (compareSemver(latest.version, installedVer) > 0) {
      setRelease(latest);

      if (!manual && !latest.forceUpdate) {
        try {
          if (sessionStorage.getItem(DISMISSED_VERSION_KEY) === latest.version) {
            return;
          }
        } catch {
          // ignore storage error
        }
      }

      setOpen(true);
    } else if (manual) {
      toast.success(`แอปของคุณเป็นเวอร์ชันล่าสุดแล้ว (v${installedVer})`);
    }
  }, []);

  useEffect(() => {
    getInstalledAppVersion().then(setCurrentVersion).catch(() => {});

    // Check automatically shortly after launch
    const startupTimer = setTimeout(() => {
      runCheck(false);
    }, 2500);

    // Check on manual trigger
    const handleManualEvent = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      runCheck(Boolean(detail?.manual ?? true));
    };
    window.addEventListener('pbac-check-app-update', handleManualEvent);

    // Re-check when returning to app
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        runCheck(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    let capListenerPromise: Promise<{ remove: () => Promise<void> }> | null = null;
    try {
      if (Capacitor.isNativePlatform()) {
        capListenerPromise = CapApp.addListener('appStateChange', ({ isActive }) => {
          if (isActive) {
            runCheck(false);
          }
        });
      }
    } catch {
      // ignore if Capacitor native bridge unavailable
    }

    // Electron native autoUpdater events
    const unsubs: Array<() => void> = [];
    if (window.electronAPI?.isElectron) {
      unsubs.push(
        window.electronAPI.onUpdateAvailable((info) => {
          setNativeUpdateAvailable(true);
          setRelease((prev) => ({
            version: info.version || prev?.version || '',
            notes: info.releaseNotes || prev?.notes || 'อัปเดตประสิทธิภาพและฟีเจอร์ใหม่ของระบบ P-BAC',
            publishedAt: info.releaseDate || prev?.publishedAt || new Date().toISOString(),
            windowsUrl: prev?.windowsUrl || '',
            androidUrl: prev?.androidUrl || '',
            forceUpdate: prev?.forceUpdate || false,
          }));
          setOpen(true);
        }),
        window.electronAPI.onDownloadProgress((progress) => {
          setDownloadingNative(true);
          setDownloadPercent(progress.percent);
        }),
        window.electronAPI.onUpdateDownloaded((info) => {
          setDownloadingNative(false);
          setDownloadPercent(100);
          setNativeDownloaded(true);
          toast.success(`ดาวน์โหลดเวอร์ชัน v${info.version || ''} เสร็จสิ้น พร้อมติดตั้งทันที`);
        }),
        window.electronAPI.onUpdateError(() => {
          setDownloadingNative(false);
        })
      );
    }

    return () => {
      clearTimeout(startupTimer);
      window.removeEventListener('pbac-check-app-update', handleManualEvent);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (capListenerPromise) {
        capListenerPromise.then((h) => h.remove()).catch(() => {});
      }
      unsubs.forEach((fn) => fn());
    };
  }, [runCheck]);

  if (!release) return null;

  const handleDismiss = () => {
    if (release.forceUpdate) return;
    try {
      sessionStorage.setItem(DISMISSED_VERSION_KEY, release.version);
    } catch {
      // ignore
    }
    setOpen(false);
  };

  const handleOpenDownloadUrl = async (url: string) => {
    if (!url) return;
    if (window.electronAPI?.isElectron) {
      await window.electronAPI.openExternal(url);
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleNativeElectronUpdate = async () => {
    if (!window.electronAPI) return;
    if (nativeDownloaded) {
      await window.electronAPI.installUpdate();
      return;
    }
    setDownloadingNative(true);
    setDownloadPercent(0);
    await window.electronAPI.downloadUpdate();
  };

  const platformDownloadUrl =
    runtime === 'android-apk'
      ? release.androidUrl
      : runtime === 'electron'
        ? release.windowsUrl
        : release.androidUrl || release.windowsUrl;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && release.forceUpdate) return;
        if (!next) handleDismiss();
      }}
    >
      <DialogContent className="sm:max-w-md text-left">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#FFD166] to-[#F29F24] text-white flex items-center justify-center shrink-0 shadow-lg shadow-[#8b0000]/25">
              <ArrowUpCircle size={26} />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#8b0000]/15 text-[#F29F24] dark:text-[#FFD166] text-[11px] font-bold mb-1">
                <Sparkles size={11} />
                <span>มีอัปเดตเวอร์ชันใหม่!</span>
              </div>
              <DialogTitle className="text-lg font-extrabold text-slate-900 dark:text-white">
                P-BAC เวอร์ชัน v{release.version}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
                เวอร์ชันปัจจุบันของคุณ: v{currentVersion}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-3 my-1">
          <div className="rounded-xl p-3.5 text-xs sm:text-sm text-slate-200 whitespace-pre-line leading-relaxed">
            <p className="font-bold text-slate-900 dark:text-white mb-1">รายละเอียดการอัปเดต:</p>
            {release.notes || 'ปรับปรุงประสิทธิภาพ ความเสถียร และฟีเจอร์ใหม่ของระบบวิทยาลัย'}
          </div>

          {downloadingNative && (
            <div className="space-y-1.5 p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/50">
              <div className="flex items-center justify-between text-xs font-bold text-blue-700 dark:text-blue-300">
                <span>กำลังดาวน์โหลดอัปเดต...</span>
                <span>{downloadPercent}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-blue-200 dark:bg-blue-900 overflow-hidden">
                <div
                  className="h-full bg-blue-600 dark:bg-blue-400 transition-all duration-300"
                  style={{ width: `${downloadPercent}%` }}
                />
              </div>
            </div>
          )}

          {nativeDownloaded && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 size={16} />
              <span>ดาวน์โหลดไฟล์อัปเดตสำเร็จ กดปุ่มด้านล่างเพื่อติดตั้งและเริ่มใช้งานเวอร์ชันใหม่</span>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:justify-end gap-2 mt-2">
          {!release.forceUpdate && (
            <Button type="button" variant="outline" onClick={handleDismiss}>
              ไว้ภายหลัง
            </Button>
          )}

          {runtime === 'electron' && nativeUpdateAvailable && (
            <Button
              type="button"
              disabled={downloadingNative}
              onClick={handleNativeElectronUpdate}
              className="bg-[#8b0000] hover:bg-[#6b0000] text-white font-bold gap-2 shadow-lg shadow-[#8b0000]/25"
            >
              {nativeDownloaded ? <RefreshCw size={16} /> : <Download size={16} />}
              <span>
                {nativeDownloaded
                  ? 'ติดตั้งและรีสตาร์ททันที'
                  : downloadingNative
                    ? `กำลังโหลด (${downloadPercent}%)`
                    : 'ดาวน์โหลดและอัปเดตอัตโนมัติ'}
              </span>
            </Button>
          )}

          {platformDownloadUrl && !(runtime === 'electron' && nativeUpdateAvailable) && (
            <Button
              type="button"
              onClick={() => handleOpenDownloadUrl(platformDownloadUrl)}
              className="bg-[#8b0000] hover:bg-[#6b0000] text-white font-bold gap-2 shadow-lg shadow-[#8b0000]/25"
            >
              {runtime === 'android-apk' ? <Smartphone size={16} /> : <Monitor size={16} />}
              <span>
                {runtime === 'android-apk'
                  ? 'ดาวน์โหลดไฟล์ .apk เวอร์ชันใหม่'
                  : runtime === 'electron'
                    ? 'ดาวน์โหลดไฟล์ .exe เวอร์ชันใหม่'
                    : 'ดาวน์โหลดเวอร์ชันใหม่'}
              </span>
            </Button>
          )}

          {!platformDownloadUrl && !(runtime === 'electron' && nativeUpdateAvailable) && runtime === 'web' && (
            <Button
              type="button"
              onClick={() => window.location.reload()}
              className="bg-[#8b0000] hover:bg-[#6b0000] text-white font-bold gap-2 shadow-lg shadow-[#8b0000]/25"
            >
              <RefreshCw size={16} />
              <span>รีเฟรชเพื่อใช้เวอร์ชันล่าสุด</span>
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AppUpdateDialog;

